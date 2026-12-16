import { useRef, useEffect } from "react";
import { AlertCircle, ArrowUp, X, FileSearch } from "lucide-react";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import { useChat } from "../../context/ChatContext";

export function ChatComposer() {
    const { chatError, handleChat, loadingConversation, loadingSubmit, question, setQuestion } = useChat();
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Auto-grow textarea height to fit content up to 160px
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        textarea.style.height = "auto";
        const newHeight = Math.min(textarea.scrollHeight, 160);
        textarea.style.height = `${Math.max(newHeight, 44)}px`;
    }, [question]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (canSubmit) {
                handleChat();
            }
        }
    };

    const handleClear = () => {
        setQuestion("");
        if (textareaRef.current) {
            textareaRef.current.focus();
        }
    };

    const canSubmit = Boolean(question.trim()) && !loadingSubmit && !loadingConversation;

    return (
        <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pb-2 sm:pb-4 pt-1 shrink-0 bg-background">
            <div role="alert">
                {chatError && (
                    <div className="mb-2 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive sm:text-sm">
                        <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        <p className="min-w-0 whitespace-pre-wrap wrap-anywhere">{chatError}</p>
                    </div>
                )}
            </div>
            <div className="relative rounded-xl sm:rounded-2xl border border-border/80 bg-card shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20 overflow-hidden">
                {/* Input Textarea Area */}
                <div className="flex items-end gap-1.5 sm:gap-2 p-2 sm:p-3">
                    <textarea
                        ref={textareaRef}
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask Rio AI about your documents, summarize content..."
                        aria-label="Ask Rio AI"
                        enterKeyHint="send"
                        rows={1}
                        disabled={loadingSubmit}
                        className="min-w-0 flex-1 bg-transparent text-base md:text-sm text-foreground placeholder:text-muted-foreground/70 resize-none outline-none leading-relaxed min-h-11 max-h-40 py-2 px-1"
                    />

                    {/* Clear Button */}
                    {question && !loadingSubmit && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="size-11 md:size-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors shrink-0"
                            title="Clear input"
                            aria-label="Clear input"
                        >
                            <X className="size-4" />
                        </button>
                    )}

                    {/* Send Button */}
                    <Button
                        type="button"
                        onClick={() => handleChat()}
                        disabled={!canSubmit}
                        size="sm"
                        className={`size-11 md:size-9 rounded-xl p-0 shrink-0 transition-all shadow-xs active:scale-95 ${
                            canSubmit
                                ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:scale-105 active:scale-95"
                                : "opacity-40 cursor-not-allowed"
                        }`}
                        aria-label="Send message"
                    >
                        {loadingSubmit ? (
                            <Spinner className="size-3.5 sm:size-4" />
                        ) : (
                            <ArrowUp className="size-4 stroke-[2.5]" />
                        )}
                    </Button>
                </div>

                {/* Bottom Context & Hints Bar */}
                <div className="hidden md:flex items-center justify-between px-3.5 py-1.5 border-t border-border/40 bg-muted/30 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5 font-medium text-foreground/75 truncate">
                        <FileSearch className="size-3 text-primary shrink-0" />
                        <span className="truncate">Grounded in Knowledge Base</span>
                    </div>

                    <div className="hidden sm:flex items-center gap-1 text-[10px] text-muted-foreground/70 shrink-0">
                        <span>Enter ↵ to send</span>
                        <span>·</span>
                        <span>Shift + Enter for newline</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ChatComposer;
