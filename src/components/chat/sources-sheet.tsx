import { useState } from "react";
import { Link } from "react-router";
import { ExternalLink, FileText } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";
import type { SourceReference } from "../../types";
import {
    countPassages,
    relevancePercent,
    sourceLocation,
    type SourceGroup,
    type SourceView,
} from "./source-utils";

const PASSAGE_PREVIEW_CHARS = 320;

interface SourcesSheetProps {
    view: SourceView;
    activeIndex: number | null;
    onClose: () => void;
}

export function SourcesSheet({ view, activeIndex, onClose }: SourcesSheetProps) {
    return (
        <Sheet open={activeIndex !== null} onOpenChange={(open) => !open && onClose()}>
            <SheetContent side="right" className="w-full sm:max-w-md">
                <SheetHeader className="shrink-0 border-b pr-14">
                    <SheetTitle>Sources</SheetTitle>
                    <SheetDescription>{describeView(view)}</SheetDescription>
                </SheetHeader>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                    <div className="flex flex-col gap-6 p-4 sm:p-6">
                        <GroupList groups={view.cited} activeIndex={activeIndex} onNavigate={onClose} />
                        {view.uncited.length > 0 && (
                            <section className="flex flex-col gap-4 border-t pt-5">
                                <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                    Retrieved but not cited
                                </h3>
                                <div className="opacity-80">
                                    <GroupList groups={view.uncited} activeIndex={activeIndex} onNavigate={onClose} />
                                </div>
                            </section>
                        )}
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}

function describeView(view: SourceView): string {
    const cited = countPassages(view.cited);
    const uncited = countPassages(view.uncited);
    const summary = `${cited} cited passage${cited === 1 ? "" : "s"}`;
    return uncited > 0 ? `${summary} · ${uncited} more retrieved` : summary;
}

interface GroupListProps {
    groups: SourceGroup[];
    activeIndex: number | null;
    onNavigate: () => void;
}

function GroupList({ groups, activeIndex, onNavigate }: GroupListProps) {
    return (
        <div className="flex flex-col gap-6">
            {groups.map((group) => (
                <DocumentGroup key={group.documentId} group={group} activeIndex={activeIndex} onNavigate={onNavigate} />
            ))}
        </div>
    );
}

interface DocumentGroupProps {
    group: SourceGroup;
    activeIndex: number | null;
    onNavigate: () => void;
}

function DocumentGroup({ group, activeIndex, onNavigate }: DocumentGroupProps) {
    return (
        <section className="flex flex-col gap-2">
            <header className="flex items-center gap-2">
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <h3 className="min-w-0 flex-1 truncate text-sm font-medium text-foreground" title={group.title}>
                    {group.title}
                </h3>
                <Link
                    to={`/documents/${group.documentId}`}
                    onClick={onNavigate}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                    Open
                    <ExternalLink className="size-3" />
                </Link>
            </header>
            {group.sources.map((source) => (
                <PassageCard key={source.index} source={source} active={source.index === activeIndex} />
            ))}
        </section>
    );
}

function PassageCard({ source, active }: { source: SourceReference; active: boolean }) {
    const location = sourceLocation(source);

    return (
        <article
            ref={active ? scrollIntoViewOnMount : undefined}
            className={`scroll-m-4 rounded-xl border p-3 transition-colors ${active ? "border-primary/50 bg-primary/5 ring-2 ring-primary/30" : "border-border bg-card"}`}
        >
            <div className="flex items-center gap-2 text-xs">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                    {source.index}
                </span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{location || "Passage"}</span>
                <span className="shrink-0 text-[11px] text-muted-foreground" title="Relevance score">
                    {relevancePercent(source.relevance_score)}
                </span>
            </div>
            {source.content && <PassageText text={source.content} initiallyExpanded={active} />}
        </article>
    );
}

function PassageText({ text, initiallyExpanded }: { text: string; initiallyExpanded: boolean }) {
    const [expanded, setExpanded] = useState(initiallyExpanded);
    const long = text.length > PASSAGE_PREVIEW_CHARS;

    return (
        <>
            <p className={`mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/80 ${long && !expanded ? "line-clamp-5" : ""}`}>
                {text}
            </p>
            {long && (
                <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    className="mt-1 text-xs font-medium text-primary hover:underline"
                >
                    {expanded ? "Show less" : "Show more"}
                </button>
            )}
        </>
    );
}

// Waits a frame so the sheet has laid out before scrolling.
function scrollIntoViewOnMount(element: HTMLElement | null) {
    if (element) requestAnimationFrame(() => element.scrollIntoView({ block: "start" }));
}
