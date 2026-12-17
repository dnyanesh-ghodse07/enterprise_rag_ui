import { Link } from "react-router";
import { ExternalLink, FileText } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";
import { ScrollArea } from "../ui/scroll-area";
import type { SourceReference } from "../../types";
import { relevancePercent, sourceLocation, sourceTitle } from "./source-utils";

interface SourcesSheetProps {
    sources: SourceReference[];
    activeIndex: number | null;
    onClose: () => void;
}

export function SourcesSheet({ sources, activeIndex, onClose }: SourcesSheetProps) {
    return (
        <Sheet open={activeIndex !== null} onOpenChange={(open) => !open && onClose()}>
            <SheetContent side="right" className="w-full sm:max-w-md">
                <SheetHeader className="border-b pr-14">
                    <SheetTitle>Sources</SheetTitle>
                    <SheetDescription>
                        {sources.length} passage{sources.length === 1 ? "" : "s"} used to write this answer
                    </SheetDescription>
                </SheetHeader>
                <ScrollArea className="min-h-0 flex-1">
                    <div className="flex flex-col gap-3 p-4 sm:p-6">
                        {sources.map((source) => (
                            <SourceCard
                                key={source.index}
                                source={source}
                                active={source.index === activeIndex}
                                onNavigate={onClose}
                            />
                        ))}
                    </div>
                </ScrollArea>
            </SheetContent>
        </Sheet>
    );
}

interface SourceCardProps {
    source: SourceReference;
    active: boolean;
    onNavigate: () => void;
}

function SourceCard({ source, active, onNavigate }: SourceCardProps) {
    const location = sourceLocation(source);

    return (
        <article
            ref={active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
            className={`rounded-xl border p-4 transition-colors ${active ? "border-primary/50 bg-primary/5 ring-2 ring-primary/30" : "border-border bg-card"}`}
        >
            <header className="flex items-start gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {source.index}
                </span>
                <div className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                        <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">{sourceTitle(source)}</span>
                    </h3>
                    {location && <p className="mt-0.5 text-xs text-muted-foreground">{location}</p>}
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground" title="Relevance score">
                    {relevancePercent(source.relevance_score)}
                </span>
            </header>

            {source.content && (
                <blockquote className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap border-l-2 border-primary/40 pl-3 text-xs leading-relaxed text-foreground/80">
                    {source.content}
                </blockquote>
            )}

            <Link
                to={`/documents/${source.document_id}`}
                onClick={onNavigate}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
                Open document
                <ExternalLink className="size-3" />
            </Link>
        </article>
    );
}
