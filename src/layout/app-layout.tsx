import { useEffect, useRef } from "react";
import { Files, MessageSquare } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router";
import { SidebarProvider } from "../components/ui/sidebar";
import { AppSidebar } from "../components/app-sidebar";
import Header from "../components/header";

export default function AppLayout() {
    const location = useLocation();
    const isChat = location.pathname.startsWith("/chat");
    const shell = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = shell.current;
        const viewport = window.visualViewport;
        if (!element || !viewport) return;

        const updateViewport = () => {
            const keyboardOpen = viewport.scale === 1 && window.innerHeight - viewport.height > 100;
            element.dataset.keyboardOpen = String(keyboardOpen);
            if (keyboardOpen) {
                element.style.setProperty("--app-viewport-height", `${viewport.height}px`);
            } else {
                element.style.removeProperty("--app-viewport-height");
            }
        };

        updateViewport();
        viewport.addEventListener("resize", updateViewport);
        window.addEventListener("resize", updateViewport);
        return () => {
            viewport.removeEventListener("resize", updateViewport);
            window.removeEventListener("resize", updateViewport);
        };
    }, []);

    return (
        <SidebarProvider className="min-h-0">
            <div ref={shell} className="group/app flex h-[var(--app-viewport-height,100dvh)] w-full overflow-hidden bg-background pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
                {/* Persistent Sidebar */}
                <AppSidebar />

                {/* Main Content Area */}
                <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
                    <Header />
                    <main className={`flex flex-1 min-h-0 min-w-0 flex-col ${isChat ? "overflow-hidden" : "overflow-y-auto overscroll-y-contain"}`}>
                        <Outlet />
                    </main>
                    <nav aria-label="Main navigation" className="grid shrink-0 grid-cols-2 border-t border-border bg-background px-3 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] group-data-[keyboard-open=true]/app:hidden md:hidden">
                        <NavLink to="/chat/conversations" className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium text-muted-foreground active:bg-muted aria-[current=page]:bg-muted aria-[current=page]:text-foreground">
                            <MessageSquare className="size-5" aria-hidden="true" />
                            Chat
                        </NavLink>
                        <NavLink to="/documents" className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium text-muted-foreground active:bg-muted aria-[current=page]:bg-muted aria-[current=page]:text-foreground">
                            <Files className="size-5" aria-hidden="true" />
                            Library
                        </NavLink>
                    </nav>
                </div>
            </div>
        </SidebarProvider>
    );
}
