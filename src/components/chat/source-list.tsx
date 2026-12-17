import { FileText } from "lucide-react";
import type { SourceGroup } from "./source-utils";

interface SourceListProps {
    groups: SourceGroup[];
    hiddenCount: number;
    onSelect: (index: number) => void;
    onShowHidden: () => void;
}

export function SourceList({ groups, hiddenCount, onSelect, onShowHidden }: SourceListProps) {
    if (groups.length === 0) return null;

    return (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-muted-foreground">Sources</span>
            {groups.map((group) => (
                <SourceChip key={group.documentId} group={group} onSelect={onSelect} />
            ))}
            {hiddenCount > 0 && (
                <button
                    type="button"
                    onClick={onShowHidden}
                    className="rounded-full px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    +{hiddenCount} more retrieved
                </button>
            )}
        </div>
    );
}

function SourceChip({ group, onSelect }: { group: SourceGroup; onSelect: (index: number) => void }) {
    const [first] = group.sources;
    const passages = group.sources.length;

    return (
        <button
            type="button"
            onClick={() => onSelect(first.index)}
            title={group.title}
            className="inline-flex max-w-64 items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-foreground/80 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
            <span className="shrink-0 font-semibold text-primary">
                {group.sources.map((source) => source.index).join(", ")}
            </span>
            <FileText className="size-3 shrink-0" />
            <span className="truncate">{group.title}</span>
            <span className="shrink-0 text-muted-foreground">
                {passages > 1 ? `· ${passages} passages` : first.page_number != null ? `p.${first.page_number}` : null}
            </span>
        </button>
    );
}
