import { AlertTriangle, CheckCircle2, User, X } from "lucide-react";
import { getRefundPreview, getSlotEndTime } from "../engine/engine";
import type { Booking } from "../types";
import {
    formatCredits,
    formatFriendlyDateTimeRange,
} from "../utils/formatters";
import {
    CoinSparkleIcon,
    HourglassRuleIcon,
} from "./cuteIcons";
import { ModalPortal } from "./modalPortal";

interface CancelSessionModalProps {
    booking: Booking;
    mentorName: string;
    now: number;
    isSubmitting?: boolean;
    onConfirm: (bookingId: string) => void | Promise<void>;
    onClose: () => void;
}

function formatTimeRemaining(hoursUntilStart: number): string {
    if (hoursUntilStart <= 0) {
        return "Session start time has passed";
    }
    if (hoursUntilStart < 1) {
        const mins = Math.max(1, Math.round(hoursUntilStart * 60));
        return `${mins} ${mins === 1 ? "minute" : "minutes"} until start`;
    }
    return `${hoursUntilStart.toFixed(1)} hours until start`;
}

export function CancelSessionModal({
    booking,
    mentorName,
    now,
    isSubmitting = false,
    onConfirm,
    onClose,
}: CancelSessionModalProps) {
    const preview = getRefundPreview(booking, now);
    const endTime = getSlotEndTime(booking.startTime, booking.durationMinutes);

    return (
        <ModalPortal
            onClose={onClose}
            ariaLabelledBy="cancel-session-modal-title"
            maxWidthClass="max-w-md"
            maxWidthPx={448}
        >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-5">
                <div>
                    <p className="eyebrow-kicker text-[var(--ink-muted)]">
                        Confirm Cancellation
                    </p>
                    <h2
                        id="cancel-session-modal-title"
                        className="mt-1 font-display text-lg font-bold text-[var(--ink-primary)]"
                    >
                        Cancel this session?
                    </h2>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="cursor-pointer rounded-lg border border-transparent p-1.5 text-[var(--ink-muted)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6 sm:p-7">
                {/* session summary */}
                <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-4 text-xs">
                    <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                        {booking.skillTitle}
                    </p>
                    <div className="flex items-center gap-2 text-[var(--ink-muted)]">
                        <User className="h-3.5 w-3.5 text-[var(--violet-ink)]" />
                        <span>Mentor: {mentorName}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums text-[var(--ink-muted)]">
                        <HourglassRuleIcon className="h-3.5 w-3.5" />
                        <span>
                            {formatFriendlyDateTimeRange(
                                booking.startTime,
                                endTime,
                                now,
                            )}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums font-semibold text-[var(--ink-primary)]">
                        <CoinSparkleIcon className="h-3.5 w-3.5" />
                        <span>
                            Original cost: {formatCredits(booking.creditCost)}
                        </span>
                    </div>
                </div>

                {/* plain-english 2-hour policy breakdown */}
                {preview.isFullRefund ? (
                    <div className="rounded-xl border border-[var(--status-success)]/50 bg-[var(--status-success)]/12 p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--status-success)]">
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                Full refund: +
                                {formatCredits(preview.refundAmount)}
                            </span>
                            <span className="rounded-full border border-[var(--status-success)]/40 bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--status-success)]">
                                {formatTimeRemaining(preview.hoursUntilStart)}
                            </span>
                        </div>
                        <p className="mt-2 leading-relaxed text-[var(--ink-primary)]">
                            {preview.explanation}
                        </p>
                    </div>
                ) : (
                    <div className="rounded-xl border border-[var(--status-warn)]/50 bg-[var(--status-warn)]/12 p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--status-warn)]">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                Half refund if cancelled now: +
                                {formatCredits(preview.refundAmount)}
                            </span>
                            <span className="rounded-full border border-[var(--status-warn)]/40 bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--status-warn)]">
                                {formatTimeRemaining(preview.hoursUntilStart)}
                            </span>
                        </div>
                        <p className="mt-2 leading-relaxed text-[var(--ink-primary)]">
                            {preview.explanation}
                        </p>
                    </div>
                )}

                <div className="space-y-1.5">
                    <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                        The cancelled time slot will immediately reopen in the
                        Marketplace for other students if it is still in the
                        future.
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)] opacity-80">
                        Booking #{booking.id}
                    </p>
                </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-6 py-4">
                <button
                    type="button"
                    onClick={onClose}
                    className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
                >
                    Keep Session
                </button>
                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onConfirm(booking.id)}
                    className="paper-btn cursor-pointer rounded-xl bg-[var(--status-err)] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isSubmitting ? "Cancelling..." : "Confirm Cancellation"}
                </button>
            </div>
        </ModalPortal>
    );
}
