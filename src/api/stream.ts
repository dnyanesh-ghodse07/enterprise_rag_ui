import { ApiError, apiFetch } from './client';
import type { ChatRequest, ChatResponse, SourceReference, StreamEvent } from '../types';

export async function streamChat(
    request: Omit<ChatRequest, 'stream'>,
    onProgress: (answer: string) => void,
    signal: AbortSignal,
): Promise<ChatResponse> {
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

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let answer = '';
    let sources: SourceReference[] = [];

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) {
                throw new ApiError(response.status, 'The response was interrupted. Please try again.');
            }

            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split(/\r?\n\r?\n/);
            buffer = frames.pop() ?? '';

            for (const frame of frames) {
                const data = frame
                    .split(/\r?\n/)
                    .filter((line) => line.startsWith('data:'))
                    .map((line) => line.slice(5).replace(/^ /, ''))
                    .join('\n');
                if (!data) continue;

                const event: StreamEvent = JSON.parse(data);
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
                        return {
                            answer,
                            sources,
                            conversation_id: event.conversation_id,
                            metadata: event.metadata,
                        };
                    case 'error':
                        throw new ApiError(response.status, event.error.message);
                }
            }
        }
    } finally {
        void reader.cancel().catch(() => {});
        reader.releaseLock();
    }
}
