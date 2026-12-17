import { FileText } from "lucide-react";
import type { SourceReference } from "../../types";
import { sourceTitle } from "./source-utils";

interface SourceListProps {
    sources: SourceReference[];
    onSelect: (index: number) => void;
}

export function SourceList({ sources, onSelect }: SourceListProps) {
    if (sources.length === 0) return null;

    return (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-muted-foreground">Sources</span>
            {sources.map((source) => (
                <button
                    key={source.index}
                    type="button"
                    onClick={() => onSelect(source.index)}
                    title={sourceTitle(source)}
                    className="inline-flex max-w-56 items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-foreground/80 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                    <span className="font-semibold text-primary">{source.index}</span>
                    <FileText className="size-3 shrink-0" />
                    <span className="truncate">{sourceTitle(source)}</span>
                    {source.page_number != null && (
                        <span className="shrink-0 text-muted-foreground">p.{source.page_number}</span>
                    )}
                </button>
            ))}
        </div>
    );
}
