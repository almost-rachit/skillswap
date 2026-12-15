import { Component, type ErrorInfo, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
}

const APP_STORAGE_KEYS = [
    "skillswap_state_v1",
    "skillswap_blogs_v1",
    "skillswap_meet_links_v1",
    "skillswap_room_notes_v1",
    "skillswap_welcomed_v1",
];

export class ErrorBoundary extends Component<
    ErrorBoundaryProps,
    ErrorBoundaryState
> {
    state: ErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(_error: Error, _info: ErrorInfo): void {
        // intentional no-op to keep production console clean while rendering recovery UI
    }

    handleReload = () => {
        window.location.reload();
    };

    handleResetDemo = () => {
        try {
            for (const key of APP_STORAGE_KEYS) {
                window.localStorage.removeItem(key);
            }
        } catch {
            // ignore storage errors in restricted privacy environments
        }
        window.location.assign("/welcome");
    };

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--ink-primary)]">
                <div className="paper-card max-w-md space-y-5 p-7 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A855F7]/15 text-[#A855F7]">
                        <RotateCcw className="h-6 w-6" />
                    </div>

                    <div className="space-y-2">
                        <h1 className="font-display text-2xl font-extrabold tracking-tight">
                            Something went{" "}
                            <span className="font-editorial italic font-normal text-[#A855F7]">
                                wrong
                            </span>
                        </h1>
                        <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                            SkillSwap ran into an unexpected display error. You
                            can reload the page or reset the demo data cleanly.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <button
                            type="button"
                            onClick={this.handleReload}
                            className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-5 py-2.5 text-xs font-bold text-white hover:brightness-110"
                        >
                            Reload Page
                        </button>
                        <button
                            type="button"
                            onClick={this.handleResetDemo}
                            className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                        >
                            Reset Demo Data
                        </button>
                    </div>
                </div>
            </div>
        );
    }
}
