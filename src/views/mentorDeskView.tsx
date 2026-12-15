import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Star, User, Video } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { CreateOfferForm } from "../components/createOfferForm";
import {
    CoinSparkleIcon,
    EmptyNotebookIcon,
    HourglassRuleIcon,
    NavMentorIcon,
    NavSessionsIcon,
} from "../components/cuteIcons";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    canMentorCompleteBooking,
    getMemberById,
    getMentorBookingsSorted,
    getOfferAverageRating,
    getOpenFutureSlots,
    getSlotEndTime,
} from "../engine/engine";
import type { BookingStatus } from "../types";
import {
    formatCredits,
    formatDurationHuman,
    formatFriendlyDateTimeRange,
} from "../utils/formatters";

const STATUS_BADGE_STYLES: Record<BookingStatus, string> = {
    Booked: "border-[var(--accent-secondary)]/55 bg-[var(--accent-secondary)]/12 text-[var(--accent-secondary)]",
    Completed:
        "border-[var(--status-success)]/55 bg-[var(--status-success)]/12 text-[var(--status-success)]",
    Cancelled:
        "border-[var(--status-err)]/55 bg-[var(--status-err)]/12 text-[var(--status-err)]",
};

function formatStartsIn(startTime: number, now: number): string {
    const diffHours = (startTime - now) / 3_600_000;
    if (diffHours <= 0) {
        return "Ready to complete";
    }
    if (diffHours < 1) {
        const mins = Math.max(1, Math.round(diffHours * 60));
        return `Starts in ${mins} ${mins === 1 ? "minute" : "minutes"}`;
    }
    const rounded = Number(diffHours.toFixed(1));
    return `Starts in ${rounded} ${rounded === 1 ? "hour" : "hours"}`;
}

export function MentorDeskView() {
    const {
        state,
        now,
        activeMember,
        activeWalletSummary,
        isSubmitting,
        completeBooking,
    } = useSkillSwap();

    // keys include activeMember.id so inline card errors never leak across member switches
    const [completionErrors, setCompletionErrors] = useState<
        Record<string, string>
    >({});
    const [searchParams, setSearchParams] = useSearchParams();
    const createOfferSectionRef = useRef<HTMLDivElement | null>(null);
    const shouldFocusCreate = searchParams.get("create") === "1";

    useEffect(() => {
        if (!shouldFocusCreate) {
            return;
        }
        const timerId = window.setTimeout(() => {
            createOfferSectionRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
            const titleInput = document.getElementById("offer-title");
            if (titleInput instanceof HTMLInputElement) {
                titleInput.focus({ preventScroll: true });
            }
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete("create");
            setSearchParams(nextParams, { replace: true });
        }, 120);
        return () => window.clearTimeout(timerId);
    }, [shouldFocusCreate, searchParams, setSearchParams]);

    const mentorOffers = useMemo(
        () => state.offers.filter((offer) => offer.mentorId === activeMember.id),
        [state.offers, activeMember.id],
    );

    const mentorBookings = useMemo(
        () => getMentorBookingsSorted(state, activeMember.id),
        [state, activeMember.id],
    );

    const incomingBookedCount = useMemo(
        () =>
            mentorBookings.filter((booking) => booking.status === "Booked")
                .length,
        [mentorBookings],
    );

    const completedTaughtCount = useMemo(
        () =>
            mentorBookings.filter((booking) => booking.status === "Completed")
                .length,
        [mentorBookings],
    );

    async function handleCompleteClick(bookingId: string) {
        const errorKey = `${activeMember.id}:${bookingId}`;
        const result = await completeBooking(bookingId);

        if (!result.ok) {
            setCompletionErrors((prev) => ({
                ...prev,
                [errorKey]: result.error,
            }));
            return;
        }

        setCompletionErrors((prev) => {
            if (!(errorKey in prev)) {
                return prev;
            }
            const next = { ...prev };
            delete next[errorKey];
            return next;
        });
    }

    return (
        <div className="space-y-8">
            {/* header summary strip */}
            <section className="paper-card p-6 sm:p-7">
                <div className="group flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        <NavMentorIcon className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                            Teach &amp;{" "}
                            <span className="font-editorial italic font-normal text-[#A855F7]">
                                Mentor
                            </span>
                        </h1>
                        <p className="mt-1 text-sm text-[var(--ink-muted)]">
                            Share what you know, open time slots, and earn
                            credits when students complete sessions.
                        </p>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-4 py-4">
                        <span className="text-xs font-bold text-[var(--ink-muted)]">
                            Listed Offers
                        </span>
                        <p className="mt-1.5 tabular-nums text-xl font-bold text-[var(--ink-primary)]">
                            {mentorOffers.length}
                        </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-4 py-4">
                        <span className="text-xs font-bold text-[var(--ink-muted)]">
                            Incoming Booked
                        </span>
                        <p className="mt-1.5 tabular-nums text-xl font-bold text-[var(--violet-ink)]">
                            {incomingBookedCount}
                        </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-4 py-4">
                        <span className="text-xs font-bold text-[var(--ink-muted)]">
                            Completed Taught
                        </span>
                        <p className="mt-1.5 tabular-nums text-xl font-bold text-[var(--status-success)]">
                            {completedTaughtCount}
                        </p>
                    </div>
                    <div className="rounded-xl border border-[#FFB454]/45 bg-[#FFB454]/12 px-4 py-4">
                        <span className="text-xs font-bold text-[var(--ink-primary)]">
                            Credits Earned Teaching
                        </span>
                        <p className="mt-1.5 tabular-nums text-xl font-bold text-[var(--amber-ink)]">
                            +{formatCredits(activeWalletSummary.totalEarned)}
                        </p>
                    </div>
                </div>
            </section>

            {/* section A: incoming bookings sorted ascending by startTime */}
            <section className="space-y-4">
                <div>
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                        Incoming Bookings on Your Offers
                    </h2>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                        Sorted chronologically by session start time. Mark
                        sessions completed after they begin to receive credits.
                    </p>
                </div>

                {mentorBookings.length === 0 ? (
                    <div className="group paper-card p-8 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <EmptyNotebookIcon className="h-9 w-9" />
                        </div>
                        <h3 className="mt-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                            No incoming bookings yet
                        </h3>
                        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-muted)]">
                            When peers reserve one of your time slots in the
                            Marketplace, it will appear here for completion and
                            credit payout.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {mentorBookings.map((booking) => {
                            const learner = getMemberById(
                                state,
                                booking.learnerId,
                            );
                            const endTime = getSlotEndTime(
                                booking.startTime,
                                booking.durationMinutes,
                            );
                            const readiness = canMentorCompleteBooking(
                                booking,
                                now,
                            );
                            const errorKey = `${activeMember.id}:${booking.id}`;
                            const inlineError = completionErrors[errorKey];

                            return (
                                <article
                                    key={booking.id}
                                    className="paper-card p-6 sm:p-7"
                                >
                                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                                        <div className="space-y-3">
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                <span
                                                    className={`stamp-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${STATUS_BADGE_STYLES[booking.status]}`}
                                                >
                                                    {booking.status}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                                                    <CoinSparkleIcon className="h-3.5 w-3.5" />
                                                    Earns{" "}
                                                    {formatCredits(
                                                        booking.creditCost,
                                                    )}{" "}
                                                    on completion
                                                </span>
                                            </div>

                                            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                                                {booking.skillTitle}
                                            </h3>

                                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--ink-muted)] sm:text-sm">
                                                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                                                    <User className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                                                    Learner:{" "}
                                                    {learner?.name ??
                                                        "Peer Learner"}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5 tabular-nums">
                                                    <NavSessionsIcon className="h-3.5 w-3.5" />
                                                    {formatFriendlyDateTimeRange(
                                                        booking.startTime,
                                                        endTime,
                                                        now,
                                                    )}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5 tabular-nums">
                                                    <HourglassRuleIcon className="h-3.5 w-3.5" />
                                                    {formatDurationHuman(
                                                        booking.durationMinutes,
                                                    )}
                                                </span>
                                            </div>

                                            <p className="text-xs tabular-nums text-[var(--ink-muted)] opacity-75">
                                                Booking #{booking.id}
                                            </p>
                                        </div>

                                        <div className="flex flex-col items-start gap-3 border-t border-[var(--border-subtle)] pt-4 lg:items-end lg:border-t-0 lg:pt-0">
                                            {booking.status === "Booked" && (
                                                <div className="flex flex-wrap items-center gap-3">
                                                    <Link
                                                        to={`/connect/${booking.id}`}
                                                        className="paper-btn inline-flex items-center gap-2 rounded-xl bg-[#A855F7] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110"
                                                    >
                                                        <Video className="h-3.5 w-3.5" />
                                                        Open room
                                                    </Link>
                                                    {readiness.allowed ? (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isSubmitting
                                                            }
                                                            onClick={() =>
                                                                handleCompleteClick(
                                                                    booking.id,
                                                                )
                                                            }
                                                            className="paper-btn inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--status-success)] px-4 py-2.5 text-xs font-bold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                            Mark Completed (+
                                                            {formatCredits(
                                                                booking.creditCost,
                                                            )}
                                                            )
                                                        </button>
                                                    ) : (
                                                        <>
                                                            <span className="stamp-badge rounded-full border-[var(--status-warn)]/55 bg-[var(--status-warn)]/12 px-3 py-1 text-xs font-bold text-[var(--status-warn)]">
                                                                {formatStartsIn(
                                                                    booking.startTime,
                                                                    now,
                                                                )}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    isSubmitting
                                                                }
                                                                onClick={() =>
                                                                    handleCompleteClick(
                                                                        booking.id,
                                                                    )
                                                                }
                                                                className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--status-warn)]/15 disabled:cursor-not-allowed disabled:opacity-60"
                                                            >
                                                                Mark Completed
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            )}

                                            {booking.status === "Completed" && (
                                                <div className="flex flex-col items-start gap-1.5 lg:items-end">
                                                    <span className="stamp-badge inline-flex items-center gap-1.5 rounded-full border-[var(--status-success)]/50 bg-[var(--status-success)]/12 px-3 py-1 text-xs font-bold text-[var(--status-success)]">
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                        Completed &bull;{" "}
                                                        {formatCredits(
                                                            booking.creditCost,
                                                        )}{" "}
                                                        earned
                                                    </span>
                                                    <span className="text-xs text-[var(--ink-muted)]">
                                                        {booking.ratingGiven !==
                                                        null
                                                            ? `Learner rated ${booking.ratingGiven} of 5 stars`
                                                            : "Awaiting learner rating"}
                                                    </span>
                                                </div>
                                            )}

                                            {booking.status === "Cancelled" && (
                                                <span className="stamp-badge rounded-full border-[var(--status-err)]/55 bg-[var(--status-err)]/12 px-3 py-1 text-xs font-bold text-[var(--status-err)]">
                                                    Cancelled, cannot complete
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {inlineError && (
                                        <div
                                            role="alert"
                                            className="mt-3.5 flex items-start gap-2 rounded-xl border border-[var(--status-err)]/55 bg-[var(--status-err)]/10 px-3.5 py-2.5 text-xs text-[var(--status-err)]"
                                        >
                                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                            <span className="font-semibold">
                                                {inlineError}
                                            </span>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* section B: create new skill offer */}
            <div ref={createOfferSectionRef} id="create-offer-section">
                <CreateOfferForm />
            </div>

            {/* section C: your listed offers */}
            <section className="space-y-3.5">
                <div>
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                        Your Listed Offers ({mentorOffers.length})
                    </h2>
                    <p className="text-xs text-[var(--ink-muted)]">
                        Live summary of all offers you currently host on
                        SkillSwap.
                    </p>
                </div>

                {mentorOffers.length === 0 ? (
                    <div className="paper-card p-6 text-center text-xs text-[var(--ink-muted)]">
                        You have not published any skill offers yet. Use the
                        form above to publish your first session.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {mentorOffers.map((offer) => {
                            const avgRating = getOfferAverageRating(offer);
                            const openSlots = getOpenFutureSlots(offer, now);

                            return (
                                <article
                                    key={offer.id}
                                    className="group paper-card-interactive flex h-full flex-col justify-between p-5 sm:p-6"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                                                {offer.category} &bull;{" "}
                                                {offer.level}
                                            </span>
                                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 tabular-nums text-[11px] font-bold text-[var(--ink-primary)]">
                                                <CoinSparkleIcon className="h-3 w-3" />
                                                {formatCredits(
                                                    offer.creditCost,
                                                )}
                                            </span>
                                        </div>

                                        <h3 className="mt-3 min-h-[3rem] line-clamp-2 font-display text-base font-bold text-[var(--ink-primary)]">
                                            {offer.title}
                                        </h3>
                                    </div>

                                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                        <span>
                                            {formatDurationHuman(
                                                offer.durationMinutes,
                                            )}
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)]">
                                            <Star className="h-3.5 w-3.5 fill-[#FFB454] text-[#FFB454]" />
                                            {offer.ratings.length > 0
                                                ? `${avgRating.toFixed(1)} (${offer.ratings.length})`
                                                : "New"}
                                        </span>
                                        <span
                                            className={`font-bold ${
                                                openSlots.length > 0
                                                    ? "text-[var(--status-success)]"
                                                    : "text-[var(--status-err)]"
                                            }`}
                                        >
                                            {openSlots.length} open
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
