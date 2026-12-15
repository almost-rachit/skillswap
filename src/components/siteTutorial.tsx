import { useEffect, useState } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { markTutorialDone } from "../engine/onboarding";
import { ModalPortal } from "./modalPortal";

interface TutorialStep {
    title: string;
    subtitle: string;
    description: string;
    path: string;
    pathLabel: string;
    accent: "violet" | "amber";
}

const TUTORIAL_STEPS: TutorialStep[] = [
    {
        title: "Marketplace & Search (Cmd+K)",
        subtitle: "Step 01 · Explore 14 Peer Offers",
        description:
            "Use the sidebar quick search (Cmd+K / Ctrl+K) or filter by category, level, and sort order. Personalized picks adjust automatically to your member profile.",
        path: "/",
        pathLabel: "Jump to Marketplace",
        accent: "violet",
    },
    {
        title: "Violet Credits & Booking Guards",
        subtitle: "Step 02 · Spend 1 to 5 Credits",
        description:
            "Every member starts with 10 credits. Spend Electric Violet credits to book open slots while the engine guards against self-booking, overlaps, past slots, and the 3-booking cap.",
        path: "/wallet",
        pathLabel: "Jump to Credit Wallet",
        accent: "violet",
    },
    {
        title: "My Sessions & 2-Hour Refund",
        subtitle: "Step 03 · List & Interactive Calendar",
        description:
            "Cancel more than 2 hours before start for a full refund, or under 2 hours for a half refund. Completed sessions allow a one-time 1 to 5 star rating.",
        path: "/sessions",
        pathLabel: "Jump to My Sessions",
        accent: "amber",
    },
    {
        title: "Mentor Desk & Amber Earnings",
        subtitle: "Step 04 · Teach & Mint Credits",
        description:
            "Publish your own 30 or 60 minute offers and mark incoming bookings completed after their start time to earn Warm Amber credits into your ledger.",
        path: "/mentor-desk",
        pathLabel: "Jump to Mentor Desk",
        accent: "amber",
    },
    {
        title: "Course Blogs & User Switcher",
        subtitle: "Step 05 · Insights & Demo Accounts",
        description:
            "Read or publish peer study blogs under Insights, and use the bottom-left User Switcher Dock anytime to test all 5 demo student accounts or Reset Demo.",
        path: "/blogs",
        pathLabel: "Jump to Course Blogs",
        accent: "violet",
    },
];

interface SiteTutorialProps {
    isOpen: boolean;
    onClose: () => void;
}

export function SiteTutorial({ isOpen, onClose }: SiteTutorialProps) {
    const navigate = useNavigate();
    const [stepIndex, setStepIndex] = useState(0);

    // reset step index when tutorial opens fresh
    const [wasOpen, setWasOpen] = useState(isOpen);
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        if (isOpen) {
            setStepIndex(0);
        }
    }

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                markTutorialDone();
                onClose();
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const currentStep = TUTORIAL_STEPS[stepIndex] ?? TUTORIAL_STEPS[0];
    const isFirst = stepIndex === 0;
    const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

    function handleSkipOrFinish() {
        markTutorialDone();
        onClose();
    }

    function handleJumpToPage() {
        navigate(currentStep.path);
    }

    return (
        <ModalPortal
            onClose={handleSkipOrFinish}
            ariaLabelledBy="site-tutorial-title"
            maxWidthClass="max-w-lg"
            maxWidthPx={512}
        >
                {/* header + jumping ball progress indicator */}
                <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 tabular-nums text-[11px] font-semibold uppercase tracking-wider text-[var(--violet-ink)]">
                            <Sparkles className="h-3.5 w-3.5 text-[#FFB454]" />
                            {currentStep.subtitle}
                        </span>
                        <button
                            type="button"
                            onClick={handleSkipOrFinish}
                            aria-label="Skip tutorial"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 tabular-nums text-[11px] font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                        >
                            <span>Skip</span>
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>

                    {/* cute jumping ball progress indicator */}
                    <div
                        className="mt-3.5 flex items-center gap-2"
                        aria-label={`Step ${stepIndex + 1} of ${TUTORIAL_STEPS.length}`}
                    >
                        {TUTORIAL_STEPS.map((step, idx) => {
                            const isCurrent = idx === stepIndex;
                            const isPast = idx < stepIndex;
                            return (
                                <button
                                    key={step.title}
                                    type="button"
                                    onClick={() => setStepIndex(idx)}
                                    aria-label={`Go to step ${idx + 1}: ${step.title}`}
                                    className="relative flex flex-1 cursor-pointer items-center"
                                >
                                    <span
                                        className={`h-1.5 w-full rounded-full transition-colors ${
                                            isCurrent
                                                ? "bg-[#A855F7]"
                                                : isPast
                                                  ? "bg-[#FFB454]"
                                                  : "bg-[var(--border-subtle)]"
                                        }`}
                                    />
                                    {isCurrent && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute left-1/2 -top-1.5 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-[var(--bg-surface)] bg-[#FFB454] shadow-[0_0_10px_rgba(255,180,84,0.8)] transition-transform duration-300"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* step content */}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-6">
                    <h2
                        id="site-tutorial-title"
                        className="font-display text-lg font-bold text-[var(--ink-primary)]"
                    >
                        {currentStep.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                        {currentStep.description}
                    </p>

                    <div className="pt-1">
                        <button
                            type="button"
                            onClick={handleJumpToPage}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 tabular-nums text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[#A855F7]"
                        >
                            <span>{currentStep.pathLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#FFB454]" />
                        </button>
                    </div>
                </div>

                {/* navigation footer */}
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-5 py-3.5">
                    <button
                        type="button"
                        disabled={isFirst}
                        onClick={() =>
                            setStepIndex((prev) => Math.max(0, prev - 1))
                        }
                        className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        Back
                    </button>

                    <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                        {stepIndex + 1} / {TUTORIAL_STEPS.length}
                    </span>

                    {isLast ? (
                        <button
                            type="button"
                            onClick={handleSkipOrFinish}
                            className="paper-btn cursor-pointer rounded-xl bg-[#FFB454] px-4 py-2 text-xs font-bold text-[#100D19] hover:brightness-105"
                        >
                            Finish Tour
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() =>
                                setStepIndex((prev) =>
                                    Math.min(
                                        TUTORIAL_STEPS.length - 1,
                                        prev + 1,
                                    ),
                                )
                            }
                            className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                        >
                            Next
                        </button>
                    )}
                </div>
        </ModalPortal>
    );
}
