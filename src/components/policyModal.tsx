import { useState } from "react";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ModalPortal } from "./modalPortal";

export type PolicyTopic = "refund" | "credits" | "booking" | "teaching";

interface PolicyModalProps {
    initialTopic: PolicyTopic;
    onClose: () => void;
}

const POLICY_TABS: { id: PolicyTopic; label: string }[] = [
    { id: "refund", label: "Refund Policy" },
    { id: "credits", label: "How Credits Work" },
    { id: "booking", label: "Booking Rules" },
    { id: "teaching", label: "Teaching Guide" },
];

export function PolicyModal({ initialTopic, onClose }: PolicyModalProps) {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<PolicyTopic>(initialTopic);

    function handleStartTeaching() {
        onClose();
        navigate("/mentor-desk?create=1");
    }

    return (
        <ModalPortal
            ariaLabelledBy="policy-modal-title"
            maxWidthClass="max-w-xl"
            maxWidthPx={576}
            onClose={onClose}
        >
            <div className="flex min-h-0 flex-1 flex-col text-[var(--ink-primary)]">
                {/* header */}
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] p-6">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            SkillSwap Guide
                        </p>
                        <h2
                            id="policy-modal-title"
                            className="mt-1 font-display text-xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
                        >
                            Platform{" "}
                            <span className="font-editorial italic font-normal text-[#A855F7]">
                                Rules
                            </span>
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close platform guide"
                        className="cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--ink-primary)] hover:border-[#A855F7]"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* topic tab strip */}
                <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 px-6 py-3">
                    <div
                        role="tablist"
                        aria-label="Platform policy topics"
                        className="flex flex-wrap gap-2"
                    >
                        {POLICY_TABS.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                                        isActive
                                            ? "border-[#A855F7] bg-[#A855F7] text-white"
                                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#A855F7]"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* scrollable body */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
                    {activeTab === "refund" && (
                        <div className="space-y-4">
                            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                                Cancelling early returns your credits and frees
                                the time slot immediately for other students.
                            </p>

                            <div className="space-y-3">
                                <div className="rounded-xl border border-[#34D399]/40 bg-[#34D399]/10 p-4">
                                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--status-success)]">
                                        2 hours or more before start
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                                        100% full refund returned right away
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                                        All credits spent on the session go
                                        straight back to your wallet, and the
                                        time slot reopens in the Marketplace.
                                    </p>
                                </div>

                                <div className="rounded-xl border border-[#F4A340]/45 bg-[#F4A340]/12 p-4">
                                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--amber-ink)]">
                                        Less than 2 hours before start
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                                        50% refund rounded down to whole credits
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                                        For example, a 3 credit booking returns
                                        1 credit, and a 4 credit booking returns
                                        2 credits. The slot still reopens for
                                        others.
                                    </p>
                                </div>

                                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
                                    <p className="text-xs font-bold text-[var(--ink-primary)]">
                                        Completed or already cancelled sessions
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                                        Cannot be cancelled or refunded again
                                        once settled.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "credits" && (
                        <div className="space-y-4">
                            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                                SkillSwap runs on pure time credits with zero
                                money involved. Every balance is computed
                                live from your ledger history.
                            </p>

                            <ul className="space-y-3 text-sm text-[var(--ink-primary)]">
                                <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A855F7]" />
                                    <div>
                                        <p className="font-bold">
                                            Start with 10 free credits
                                        </p>
                                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                            Every student starts with 10 credits
                                            so you can book sessions on day one.
                                        </p>
                                    </div>
                                </li>
                                <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A855F7]" />
                                    <div>
                                        <p className="font-bold">
                                            Spend 1 to 5 credits per session
                                        </p>
                                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                            Every booking deduction, refund, and
                                            payout stays recorded transparently
                                            in your Credit Wallet ledger.
                                        </p>
                                    </div>
                                </li>
                                <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F4A340]" />
                                    <div>
                                        <p className="font-bold">
                                            Earn credits back by teaching
                                        </p>
                                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                            When a peer completes a session you
                                            hosted and you mark it completed on
                                            Mentor Desk, those credits add
                                            directly to your wallet.
                                        </p>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    )}

                    {activeTab === "booking" && (
                        <div className="space-y-4">
                            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                                Simple safeguards keep slots fair and prevent
                                accidental double bookings across students.
                            </p>

                            <ul className="space-y-2.5 text-xs leading-relaxed text-[var(--ink-primary)] sm:text-sm">
                                <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-3">
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#A855F7]" />
                                    <span>
                                        Hold at most{" "}
                                        <strong>3 active bookings</strong> at
                                        one time.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-3">
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#A855F7]" />
                                    <span>
                                        Each time slot accepts{" "}
                                        <strong>1 student</strong> and locks
                                        while booked.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-3">
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#A855F7]" />
                                    <span>
                                        Overlapping time slots and past slots
                                        cannot be reserved.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-3">
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#A855F7]" />
                                    <span>
                                        You cannot book your own skill offer.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-3">
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#F4A340]" />
                                    <span>
                                        Leave{" "}
                                        <strong>
                                            one 1 to 5 star rating
                                        </strong>{" "}
                                        after a booked session is completed.
                                    </span>
                                </li>
                            </ul>
                        </div>
                    )}

                    {activeTab === "teaching" && (
                        <div className="space-y-4">
                            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                                Anyone on SkillSwap can host a 30 or 60 minute
                                peer lesson and earn credits directly.
                            </p>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                                    <span className="tabular-nums text-xs font-extrabold text-[#A855F7]">
                                        01
                                    </span>
                                    <p className="mt-1 text-sm font-bold">
                                        Open Mentor Desk
                                    </p>
                                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                        Head to Mentor Desk from the sidebar or
                                        Marketplace.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                                    <span className="tabular-nums text-xs font-extrabold text-[#A855F7]">
                                        02
                                    </span>
                                    <p className="mt-1 text-sm font-bold">
                                        List your skill and slots
                                    </p>
                                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                        Pick 30 or 60 minutes, set 1 to 5
                                        credits, and add upcoming times.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                                    <span className="tabular-nums text-xs font-extrabold text-[#F4A340]">
                                        03
                                    </span>
                                    <p className="mt-1 text-sm font-bold">
                                        Paste a Google Meet link
                                    </p>
                                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                        Open the booked Session Room to attach
                                        your classroom link.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                                    <span className="tabular-nums text-xs font-extrabold text-[#F4A340]">
                                        04
                                    </span>
                                    <p className="mt-1 text-sm font-bold">
                                        Mark completed to earn
                                    </p>
                                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                        Once the session start time passes, mark
                                        it completed for instant credit payout.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* pinned footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                    >
                        Close
                    </button>

                    {activeTab === "teaching" && (
                        <button
                            type="button"
                            onClick={handleStartTeaching}
                            className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F4A340] px-4 py-2 text-xs font-bold text-[#100D19] hover:brightness-105"
                        >
                            <span>Start Teaching</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            </div>
        </ModalPortal>
    );
}
