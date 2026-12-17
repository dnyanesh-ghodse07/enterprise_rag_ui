// Matches "[2]" but not "arr[2]" or the "[2](url)" of a markdown link.
const CITATION_PATTERN = /(?<!\w)\[(\d+)\](?!\()/g;

// Turns "[2]" into a "#cite-2" link so the markdown renderer can make it clickable.
export function linkCitations(content: string): string {
    return content.replace(CITATION_PATTERN, "[$1](#cite-$1)");
}

export function citedIndexes(content: string): Set<number> {
    return new Set(Array.from(content.matchAll(CITATION_PATTERN), (match) => Number(match[1])));
}
