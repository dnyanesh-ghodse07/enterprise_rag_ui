import type { SourceReference } from "../../types";

export function sourceTitle(source: SourceReference): string {
    return source.document_title || "Untitled document";
}

export function sourceLocation(source: SourceReference): string {
    const parts = [
        source.page_number != null ? `Page ${source.page_number}` : null,
        source.section_heading || null,
    ];
    return parts.filter(Boolean).join(" · ");
}

export function relevancePercent(score: number): string {
    return `${Math.round(score * 100)}%`;
}
