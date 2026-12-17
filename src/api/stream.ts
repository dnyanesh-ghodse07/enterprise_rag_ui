import { ApiError, apiFetch } from './client';
import type { ChatRequest, ChatResponse, SourceReference, StreamEvent } from '../types';

const INTERRUPTED_MESSAGE = 'The response was interrupted. Please try again.';

function parseFrame(frame: string): StreamEvent | null {
    const data = frame
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).replace(/^ /, ''))
        .join('\n');
    return data ? (JSON.parse(data) as StreamEvent) : null;
}

function parseFrames(buffer: string): { events: StreamEvent[]; rest: string } {
    const frames = buffer.split(/\r?\n\r?\n/);
    const rest = frames.pop() ?? '';
    const events = frames.map(parseFrame).filter((event): event is StreamEvent => event !== null);
    return { events, rest };
}

async function openStream(request: Omit<ChatRequest, 'stream'>, signal: AbortSignal) {
    const response = await apiFetch('/chat/ask', {
        method: 'POST',
        headers: { Accept: 'text/event-stream' },
        body: JSON.stringify({ ...request, stream: true }),
        signal,
    });

    const contentType = response.headers.get('Content-Type')?.split(';')[0].trim();
    if (!response.body || contentType !== 'text/event-stream') {
        void response.body?.cancel().catch(() => {});
        throw new ApiError(response.status);
    }
    return { status: response.status, reader: response.body.getReader() };
}

export async function streamChat(
    request: Omit<ChatRequest, 'stream'>,
    onProgress: (answer: string) => void,
    signal: AbortSignal,
): Promise<ChatResponse> {
    const { status, reader } = await openStream(request, signal);
    const decoder = new TextDecoder();
    let buffer = '';
    let answer = '';
    let sources: SourceReference[] = [];
    let result: ChatResponse | null = null;
    let reachedEnd = false;

    const handleEvent = (event: StreamEvent) => {
        switch (event.type) {
            case 'sources':
                sources = event.sources;
                break;
            case 'token':
                if (event.content) {
                    answer += event.content;
                    onProgress(answer);
                }
                break;
            case 'done':
                // Keep reading to EOF so the request completes normally
                // and DevTools keeps the full response body.
                result = { answer, sources, conversation_id: event.conversation_id, metadata: event.metadata };
                break;
            case 'error':
                throw new ApiError(status, event.error.message);
        }
    };

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) {
                reachedEnd = true;
                if (result) return result;
                throw new ApiError(status, INTERRUPTED_MESSAGE);
            }

            buffer += decoder.decode(value, { stream: true });
            const parsed = parseFrames(buffer);
            buffer = parsed.rest;
            parsed.events.forEach(handleEvent);
        }
    } finally {
        if (!reachedEnd) void reader.cancel().catch(() => {});
        reader.releaseLock();
    }
}
