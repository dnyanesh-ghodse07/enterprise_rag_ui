import { citedIndexes } from "../../lib/citations";
import type { SourceReference } from "../../types";

export interface SourceGroup {
    documentId: string;
    title: string;
    sources: SourceReference[];
}

export interface SourceView {
    cited: SourceGroup[];
    uncited: SourceGroup[];
}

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

export function countPassages(groups: SourceGroup[]): number {
    return groups.reduce((total, group) => total + group.sources.length, 0);
}

// Splits sources into those the answer cites and the rest, each grouped by document.
// If the answer has no [n] markers, every source counts as cited.
export function buildSourceView(sources: SourceReference[], answer: string): SourceView {
    const cited = citedIndexes(answer);
    const used = sources.filter((source) => cited.has(source.index));
    if (used.length === 0) return { cited: groupByDocument(sources), uncited: [] };

    const unused = sources.filter((source) => !cited.has(source.index));
    return { cited: groupByDocument(used), uncited: groupByDocument(unused) };
}

function groupByDocument(sources: SourceReference[]): SourceGroup[] {
    const groups = new Map<string, SourceGroup>();
    for (const source of sources) {
        const group = groups.get(source.document_id);
        if (group) {
            group.sources.push(source);
        } else {
            groups.set(source.document_id, {
                documentId: source.document_id,
                title: sourceTitle(source),
                sources: [source],
            });
        }
    }
    return [...groups.values()];
}
