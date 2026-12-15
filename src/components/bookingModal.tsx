import { useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    Check,
    CheckCircle2,
    Copy,
    Star,
    User,
    X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    getActiveBookingsForLearner,
    getMemberById,
    getOfferAverageRating,
    getOfferById,
    getOfferSlotStatuses,
    getSlotEndTime,
} from "../engine/engine";
import {
    MAX_ACTIVE_BOOKINGS,
    type BookSessionResultData,
    type BookingEligibility,
    type TimeSlot,
} from "../types";
import {
    formatCredits,
    formatDurationHuman,
    formatFriendlyDateTimeRange,
} from "../utils/formatters";
import {
    CoinSparkleIcon,
    HourglassRuleIcon,
    NavSessionsIcon,
    NavWalletIcon,
    TicketStampIcon,
} from "./cuteIcons";
import { ModalPortal, type ModalClickOrigin } from "./modalPortal";

interface BookingModalProps {
    offerId: string;
    clickOrigin?: ModalClickOrigin | null;
    onClose: () => void;
}

interface DayGroup {
    dayKey: string;
    dayLabel: string;
    items: { slot: TimeSlot; eligibility: BookingEligibility }[];
}

function getLocalDayKey(timestamp: number): string {
    const d = new Date(timestamp);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function formatDayHeading(timestamp: number, now: number): string {
    const targetKey = getLocalDayKey(timestamp);
    const todayKey = getLocalDayKey(now);
    const tomorrowKey = getLocalDayKey(now + 24 * 3_600_000);

    const datePart = new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
    }).format(timestamp);

    if (targetKey === todayKey) {
        return `Today • ${datePart}`;
    }
    if (targetKey === tomorrowKey) {
        return `Tomorrow • ${datePart}`;
    }
    const weekday = new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
    }).format(timestamp);
    return `${weekday} • ${datePart}`;
}

function formatTimeRange(startTime: number, endTime: number): string {
    const fmt = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
    return `${fmt.format(startTime)} to ${fmt.format(endTime)}`;
}

function getSlotStatusBadge(
    eligibility: BookingEligibility,
    creditCost: number,
): { label: string; className: string } {
    if (eligibility.eligible) {
        return {
            label: "Available",
            className:
                "border-[var(--status-success)]/50 bg-[var(--status-success)]/12 text-[var(--status-success)]",
        };
    }

    switch (eligibility.code) {
        case "SLOT_UNAVAILABLE":
            return {
                label: "Taken",
                className:
                    "border-[var(--status-err)]/55 bg-[var(--status-err)]/12 text-[var(--status-err)]",
            };
        case "SLOT_IN_PAST":
            return {
                label: "Past Slot",
                className:
                    "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
            };
        case "TIME_OVERLAP":
            return {
                label: "Overlaps Session",
                className:
                    "border-[var(--status-warn)]/55 bg-[var(--status-warn)]/12 text-[var(--status-warn)]",
            };
        case "BOOKING_LIMIT_REACHED":
            return {
                label: "3/3 Limit Reached",
                className:
                    "border-[var(--status-warn)]/55 bg-[var(--status-warn)]/12 text-[var(--status-warn)]",
            };
        case "INSUFFICIENT_CREDITS":
            return {
                label: `Need ${formatCredits(creditCost)}`,
                className:
                    "border-[var(--status-warn)]/55 bg-[var(--status-warn)]/12 text-[var(--status-warn)]",
            };
        case "OWN_OFFER":
            return {
                label: "Your Offer",
                className:
                    "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
            };
        default:
            return {
                label: "Unavailable",
                className:
                    "border-[var(--status-err)]/55 bg-[var(--status-err)]/12 text-[var(--status-err)]",
            };
    }
}

export function BookingModal({
    offerId,
    clickOrigin = null,
    onClose,
}: BookingModalProps) {
    const navigate = useNavigate();
    const {
        state,
        now,
        activeMember,
        activeBalance,
        isSubmitting,
        bookSession,
    } = useSkillSwap();

    const offer = getOfferById(state, offerId);
    const mentor = offer ? getMemberById(state, offer.mentorId) : undefined;

    const slotStatuses = useMemo(
        () =>
            offer
                ? getOfferSlotStatuses(state, activeMember.id, offer.id, now)
                : [],
        [state, activeMember.id, offer, now],
    );

    const activeBookingsCount = useMemo(
        () => getActiveBookingsForLearner(state, activeMember.id).length,
        [state, activeMember.id],
    );

    const [selectedSlotId, setSelectedSlotId] = useState<string | null>(() => {
        const firstEligible = slotStatuses.find(
            (item) => item.eligibility.eligible,
        );
        return firstEligible?.slot.id ?? slotStatuses[0]?.slot.id ?? null;
    });
    const [attemptError, setAttemptError] = useState<string | null>(null);
    const [confirmedData, setConfirmedData] =
        useState<BookSessionResultData | null>(null);
    const [copiedId, setCopiedId] = useState(false);

    const copyTimerRef = useRef<number | null>(null);

    // close modal on Escape key
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    // clean up copy confirmation timer on unmount
    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    const groupedSlots = useMemo<DayGroup[]>(() => {
        const groups: DayGroup[] = [];
        const groupMap = new Map<string, DayGroup>();

        for (const item of slotStatuses) {
            const dayKey = getLocalDayKey(item.slot.startTime);
            let group = groupMap.get(dayKey);
            if (!group) {
                group = {
                    dayKey,
                    dayLabel: formatDayHeading(item.slot.startTime, now),
                    items: [],
                };
                groupMap.set(dayKey, group);
                groups.push(group);
            }
            group.items.push(item);
        }

        return groups;
    }, [slotStatuses, now]);

    if (!offer) {
        return null;
    }

    const averageRating = getOfferAverageRating(offer);
    const ratingLabel =
        offer.ratings.length > 0
            ? `${averageRating.toFixed(1)} (${offer.ratings.length})`
            : "New";

    const activeSlotId =
        selectedSlotId &&
        slotStatuses.some((item) => item.slot.id === selectedSlotId)
            ? selectedSlotId
            : (slotStatuses[0]?.slot.id ?? null);

    const selectedSlotStatus = slotStatuses.find(
        (item) => item.slot.id === activeSlotId,
    );

    const hasLowBalance = activeBalance < offer.creditCost;
    const isAtBookingCap = activeBookingsCount >= MAX_ACTIVE_BOOKINGS;

    function navigateAndClose(path: string) {
        onClose();
        navigate(path);
    }

    function handleSelectSlot(slotId: string) {
        setSelectedSlotId(slotId);
        setAttemptError(null);
    }

    async function handleConfirmBooking() {
        if (!offer || !activeSlotId || isSubmitting) {
            return;
        }
        const result = await bookSession(offer.id, activeSlotId);
        if (!result.ok) {
            setAttemptError(result.error);
            return;
        }
        setAttemptError(null);
        setConfirmedData(result.data ?? null);
    }

    async function handleCopyBookingId(bookingId: string) {
        try {
            await navigator.clipboard.writeText(bookingId);
        } catch {
            // clipboard access may be blocked in restricted contexts; still confirm visual cue
        }
        setCopiedId(true);
        if (copyTimerRef.current !== null) {
            window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
            setCopiedId(false);
        }, 2_000);
    }

    return (
        <ModalPortal
            onClose={onClose}
            ariaLabelledBy="booking-modal-title"
            clickOrigin={clickOrigin}
            maxWidthClass="max-w-lg"
            maxWidthPx={512}
        >
                {confirmedData ? (
                    <>
                        {/* booking confirmation ticket screen */}
                        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 px-6 py-5 sm:px-7">
                            <div className="group flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--status-success)]/45 bg-[var(--status-success)]/15 text-[var(--status-success)]">
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                                <div>
                                    <h2
                                        id="booking-modal-title"
                                        className="font-display text-lg font-bold text-[var(--ink-primary)]"
                                    >
                                        Booking Confirmed!
                                    </h2>
                                    <p className="text-xs text-[var(--ink-muted)]">
                                        Your seat is reserved and credits are
                                        updated.
                                    </p>
                                </div>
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
                            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-4 text-xs">
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-[var(--ink-muted)]">
                                        Course
                                    </span>
                                    <span className="text-right font-display font-bold text-[var(--ink-primary)]">
                                        {confirmedData.booking.skillTitle}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-[var(--ink-muted)]">
                                        Mentor
                                    </span>
                                    <span className="font-semibold text-[var(--ink-primary)]">
                                        {mentor?.name ?? "Peer Mentor"}
                                    </span>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-[var(--ink-muted)]">
                                        Schedule
                                    </span>
                                    <span className="text-right tabular-nums font-semibold text-[var(--ink-primary)]">
                                        {formatFriendlyDateTimeRange(
                                            confirmedData.booking.startTime,
                                            getSlotEndTime(
                                                confirmedData.booking.startTime,
                                                confirmedData.booking
                                                    .durationMinutes,
                                            ),
                                            now,
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-[var(--ink-muted)]">
                                        Duration
                                    </span>
                                    <span className="tabular-nums font-semibold text-[var(--ink-primary)]">
                                        {formatDurationHuman(
                                            confirmedData.booking
                                                .durationMinutes,
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                                    <span className="text-[var(--ink-muted)]">
                                        Credits Used
                                    </span>
                                    <span className="tabular-nums font-bold text-[var(--violet-ink)]">
                                        {formatCredits(
                                            confirmedData.booking.creditCost,
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-[var(--ink-muted)]">
                                        Updated Wallet Balance
                                    </span>
                                    <span className="tabular-nums font-bold text-[var(--amber-ink)]">
                                        {formatCredits(confirmedData.newBalance)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
                                <div className="flex items-center gap-2 text-[var(--ink-muted)]">
                                    <TicketStampIcon className="h-4 w-4 shrink-0" />
                                    <span>
                                        Booking reference{" "}
                                        <strong className="tabular-nums text-[var(--ink-primary)]">
                                            #{confirmedData.booking.id}
                                        </strong>
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleCopyBookingId(
                                            confirmedData.booking.id,
                                        )
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                                >
                                    {copiedId ? (
                                        <>
                                            <Check className="h-3 w-3 text-[var(--status-success)]" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3 w-3" />
                                            Copy reference
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-6 py-4 pt-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                            <button
                                type="button"
                                onClick={onClose}
                                className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)]"
                            >
                                Done
                            </button>

                            <div className="flex flex-col gap-2 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => navigateAndClose("/wallet")}
                                    className="group paper-btn inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
                                >
                                    <NavWalletIcon className="h-4 w-4" />
                                    View Credit Wallet
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigateAndClose("/sessions")
                                    }
                                    className="group paper-btn inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white hover:brightness-105"
                                >
                                    <NavSessionsIcon className="h-4 w-4" />
                                    View My Sessions
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        {/* modal header & learner readiness bar */}
                        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-5 sm:px-7">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                                            {offer.category}
                                        </span>
                                        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                                            {offer.level}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/12 px-2.5 py-0.5 tabular-nums text-[11px] font-bold text-[var(--accent-primary)]">
                                            <CoinSparkleIcon className="h-3.5 w-3.5" />
                                            {offer.creditCost}{" "}
                                            {offer.creditCost === 1
                                                ? "Credit"
                                                : "Credits"}
                                        </span>
                                    </div>

                                    <h2
                                        id="booking-modal-title"
                                        className="mt-2 font-display text-lg font-bold leading-snug text-[var(--ink-primary)]"
                                    >
                                        {offer.title}
                                    </h2>

                                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
                                        <span className="inline-flex items-center gap-1 font-medium">
                                            <User className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                                            {mentor?.name ?? "Peer Mentor"}
                                        </span>
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                            <HourglassRuleIcon className="h-3.5 w-3.5" />
                                            {offer.durationMinutes} min
                                        </span>
                                        <span className="inline-flex items-center gap-1 tabular-nums font-semibold text-[var(--ink-primary)]">
                                            <Star className="h-3.5 w-3.5 fill-[#FFB454] text-[#FFB454]" />
                                            {ratingLabel}
                                        </span>
                                    </div>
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

                            {/* learner readiness bar */}
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 tabular-nums text-xs">
                                <span
                                    className={`font-bold ${
                                        hasLowBalance
                                            ? "text-[var(--status-err)]"
                                            : "text-[var(--status-success)]"
                                    }`}
                                >
                                    Your balance: {formatCredits(activeBalance)}
                                </span>
                                <span
                                    className={`font-bold ${
                                        isAtBookingCap
                                            ? "text-[var(--status-warn)]"
                                            : "text-[var(--ink-primary)]"
                                    }`}
                                >
                                    {activeBookingsCount} of{" "}
                                    {MAX_ACTIVE_BOOKINGS} sessions booked
                                </span>
                            </div>
                        </div>

                        {/* scrollable slot picker */}
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6 sm:p-7">
                            <div>
                                <h3 className="tabular-nums text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                                    Select a Time Slot
                                </h3>
                                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                    Click any slot to inspect availability or
                                    confirm your booking.
                                </p>
                            </div>

                            {slotStatuses.length === 0 ? (
                                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-6 text-center">
                                    <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                        No time slots published
                                    </p>
                                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                                        This offer currently has no scheduled
                                        slots to select.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {groupedSlots.map((group) => (
                                        <div
                                            key={group.dayKey}
                                            className="space-y-2"
                                        >
                                            <p className="tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                                                {group.dayLabel}
                                            </p>
                                            <div className="space-y-2">
                                                {group.items.map(
                                                    ({ slot, eligibility }) => {
                                                        const isSelected =
                                                            slot.id ===
                                                            activeSlotId;
                                                        const endTime =
                                                            getSlotEndTime(
                                                                slot.startTime,
                                                                offer.durationMinutes,
                                                            );
                                                        const badge =
                                                            getSlotStatusBadge(
                                                                eligibility,
                                                                offer.creditCost,
                                                            );

                                                        return (
                                                            <button
                                                                key={slot.id}
                                                                type="button"
                                                                onClick={() =>
                                                                    handleSelectSlot(
                                                                        slot.id,
                                                                    )
                                                                }
                                                                aria-pressed={
                                                                    isSelected
                                                                }
                                                                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                                                                    isSelected
                                                                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 shadow-[2px_2px_0px_var(--accent-primary)]"
                                                                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-elevated)]/65"
                                                                }`}
                                                            >
                                                                <span className="tabular-nums text-xs font-bold text-[var(--ink-primary)] sm:text-sm">
                                                                    {formatTimeRange(
                                                                        slot.startTime,
                                                                        endTime,
                                                                    )}
                                                                </span>

                                                                <span
                                                                    className={`stamp-badge inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                                                                >
                                                                    {
                                                                        badge.label
                                                                    }
                                                                </span>
                                                            </button>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* pre-booking summary when selected slot is eligible */}
                            {selectedSlotStatus?.eligibility.eligible && (
                                <div className="rounded-xl border border-[var(--status-success)]/50 bg-[var(--status-success)]/12 px-4 py-3 tabular-nums text-xs font-bold text-[var(--status-success)]">
                                    Uses {formatCredits(offer.creditCost)}{" "}
                                    &middot; Balance after booking:{" "}
                                    {formatCredits(
                                        activeBalance - offer.creditCost,
                                    )}
                                </div>
                            )}

                            {/* inline error alert whenever booking attempt is blocked */}
                            {attemptError && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2.5 rounded-xl border border-[var(--status-err)]/55 bg-[var(--status-err)]/10 px-4 py-3 text-xs text-[var(--status-err)]"
                                >
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <span className="font-semibold leading-relaxed">
                                        {attemptError}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* modal footer action bar */}
                        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-6 py-4 pt-5 sm:px-7">
                            <button
                                type="button"
                                onClick={onClose}
                                className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={!activeSlotId || isSubmitting}
                                onClick={handleConfirmBooking}
                                className="paper-btn cursor-pointer rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSubmitting ? "Booking..." : "Confirm Booking"}
                            </button>
                        </div>
                    </>
                )}
        </ModalPortal>
    );
}
