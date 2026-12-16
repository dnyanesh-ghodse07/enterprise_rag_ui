import {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import {
  ApiError,
  apiPost,
  apiRequest,
  GENERIC_API_ERROR_MESSAGE,
} from "../api/client";
import { streamChat } from "../api/stream";
import type { ChatMessage, ChatResponse, Conversation } from "../types";

interface ChatContextType {
  messages: ChatMessage[];
  question: string;
  setQuestion: (q: string) => void;
  loadingSubmit: boolean;
  loadingConversation: boolean;
  chatError: string | null;
  handleChat: (customQuestion?: string) => void;
  conversationId?: string;
  currentConversation: string;
  handleConversationTitle: (conversation: Conversation | undefined) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);
const CHAT_STREAMING = import.meta.env.VITE_CHAT_STREAMING !== "false";

export function ChatProvider({ children }: { children: ReactNode }) {
  const { id: conversationId } = useParams();
  const { key: locationKey } = useLocation();
  const navigate = useNavigate();

  const [loadingConversation, setLoadingConversation] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [chatError, setChatError] = useState<{
    locationKey: string;
    message: string;
  } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const activeAskRef = useRef<AbortController | null>(null);
  const completedConversationRef = useRef<string | undefined>(undefined);
  const messageSequence = useRef(0);
  const [currentConversation, setCurrentConversation] =
    useState<string>("New Chat");

  const handleConversationTitle = (conversation: Conversation | undefined) => {
    if (conversation && conversation.title) {
      setCurrentConversation(conversation.title);
    } else {
      setCurrentConversation("New Chat");
    }
  };

  useEffect(() => {
    if (!conversationId) {
      setCurrentConversation("New Chat");
    }
  }, [conversationId, locationKey]);

  useLayoutEffect(() => {
    const history = new AbortController();
    const preserveMessages = conversationId && completedConversationRef.current === conversationId;
    completedConversationRef.current = undefined;
    setLoadingSubmit(false);

    if (!preserveMessages) {
      setMessages([]);
      setLoadingConversation(Boolean(conversationId));
      if (conversationId) {
        apiRequest<ChatMessage[]>(`/chat/conversations/${conversationId}`, { signal: history.signal })
          .then((res) => {
            if (!history.signal.aborted) setMessages(res || []);
          })
          .catch(() => {})
          .finally(() => {
            if (!history.signal.aborted) setLoadingConversation(false);
          });
      }
    }

    return () => {
      history.abort();
      activeAskRef.current?.abort();
      activeAskRef.current = null;
    };
  }, [conversationId, locationKey]);

  async function handleChat(customQuestion?: string) {
    const textToSend =
      typeof customQuestion === "string" ? customQuestion : question;
    const trimmed = textToSend.trim();
    if (!trimmed || loadingConversation || activeAskRef.current) return;

    const controller = new AbortController();
    const { signal } = controller;
    activeAskRef.current = controller;
    const sequence = ++messageSequence.current;

    const userMsg: ChatMessage = {
      id: `local-user-${sequence}`,
      role: "user",
      content: trimmed,
    };
    const assistantMsg: ChatMessage = {
      id: `local-assistant-${sequence}`,
      role: "assistant",
      content: "",
    };

    function updateAssistant(message: ChatMessage) {
      setMessages((prev) => {
        if (prev.at(-1)?.id === assistantMsg.id) {
          return [...prev.slice(0, -1), message];
        }
        return [...prev, message];
      });
    }

    // If starting a fresh chat, optimistically update current conversation title
    if (!conversationId) {
      setCurrentConversation(
        trimmed.length > 35 ? `${trimmed.slice(0, 35)}...` : trimmed,
      );
    }

    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setChatError(null);
    setLoadingSubmit(true);

    const request = { question: trimmed, conversation_id: conversationId };
    try {
      const res = CHAT_STREAMING
        ? await streamChat(
            request,
            (content) => {
              if (!signal.aborted) updateAssistant({ ...assistantMsg, content, isStreaming: true });
            },
            signal,
          )
        : await apiPost<ChatResponse>("/chat/ask", { ...request, stream: false }, signal);
      if (signal.aborted) return;

      updateAssistant({
        ...assistantMsg,
        content: res.answer,
        sources: res.sources,
        metadata: res.metadata,
      });
      if (res.conversation_id && res.conversation_id !== conversationId) {
        completedConversationRef.current = res.conversation_id;
        void navigate(`/chat/conversations/${res.conversation_id}`);
      }
    } catch (err: unknown) {
      if (signal.aborted) return;
      setMessages((prev) => prev.filter((message) => message.id !== assistantMsg.id));
      setChatError({
        locationKey,
        message: err instanceof ApiError ? err.message : GENERIC_API_ERROR_MESSAGE,
      });
    } finally {
      if (activeAskRef.current === controller) {
        activeAskRef.current = null;
        setLoadingSubmit(false);
      }
    }
  }

  return (
    <ChatContext.Provider
      value={{
        messages,
        question,
        setQuestion,
        loadingSubmit,
        loadingConversation,
        chatError:
          chatError?.locationKey === locationKey ? chatError.message : null,
        handleChat,
        conversationId,
        currentConversation,
        handleConversationTitle,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
