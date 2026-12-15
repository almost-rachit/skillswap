import { Star, X } from "lucide-react";
import { useSkillSwap } from "../context/skillSwapContext";
import { getCourseOverview } from "../data/courseOverviews";
import {
    getMemberById,
    getOfferAverageRating,
    getOfferById,
    getOpenFutureSlots,
    isOfferFullyBooked,
} from "../engine/engine";
import { formatCredits, formatDurationHuman } from "../utils/formatters";
import { CoursePictogram } from "./coursePictogram";
import { ModalPortal, type ModalClickOrigin } from "./modalPortal";

interface CourseOverviewModalProps {
    offerId: string;
    clickOrigin?: ModalClickOrigin | null;
    onClose: () => void;
    onBookNow: (offerId: string, origin?: ModalClickOrigin) => void;
}

function getInitials(name: string): string {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("");
}

function renderSplitTitle(title: string, accentWord: string) {
    const cleanAccent = accentWord.trim();
    if (!cleanAccent) {
        return title;
    }
    const lowerTitle = title.toLowerCase();
    const lowerAccent = cleanAccent.toLowerCase();
    const idx = lowerTitle.indexOf(lowerAccent);
    if (idx === -1) {
        return title;
    }

    const before = title.slice(0, idx);
    const matched = title.slice(idx, idx + cleanAccent.length);
    const after = title.slice(idx + cleanAccent.length);

    return (
        <>
            {before}
            <span className="font-editorial italic font-normal text-[#A855F7]">
                {matched}
            </span>
            {after}
        </>
    );
}

export function CourseOverviewModal({
    offerId,
    clickOrigin = null,
    onClose,
    onBookNow,
}: CourseOverviewModalProps) {
    const { state, now, activeMember } = useSkillSwap();
    const offer = getOfferById(state, offerId);

    if (!offer) {
        return null;
    }

    const mentor = getMemberById(state, offer.mentorId);
    const mentorName = mentor?.name ?? "Peer Mentor";
    const overview = getCourseOverview(offer);
    const isOwnOffer = offer.mentorId === activeMember.id;
    const openSlotsCount = getOpenFutureSlots(offer, now).length;
    const fullyBooked = isOfferFullyBooked(offer, now);
    const averageRating = getOfferAverageRating(offer);

    const ratingDisplay =
        offer.ratings.length > 0 ? averageRating.toFixed(1) : "New";
    const availabilityDisplay = fullyBooked
        ? "Fully booked"
        : `${openSlotsCount} open ${openSlotsCount === 1 ? "slot" : "slots"}`;

    return (
        <ModalPortal
            ariaLabelledBy="course-overview-title"
            clickOrigin={clickOrigin}
            maxWidthClass="max-w-2xl"
            maxWidthPx={672}
            onClose={onClose}
        >
            <div className="flex min-h-0 flex-1 flex-col text-[var(--ink-primary)]">
                {/* header & close */}
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] p-6 sm:p-7">
                    <div className="grid w-full grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_172px]">
                        <div className="space-y-2.5">
                            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                                {offer.category} &middot; {offer.level}
                            </p>
                            <h2
                                id="course-overview-title"
                                className="font-display text-2xl font-extrabold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-[1.75rem]"
                            >
                                {renderSplitTitle(
                                    offer.title,
                                    overview.accentWord,
                                )}
                            </h2>
                            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                                {overview.oneLiner}
                            </p>
                        </div>

                        <div className="flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-[var(--ink-primary)]">
                            <CoursePictogram
                                motif={overview.visualMotif}
                                className="h-24 w-36"
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close course overview"
                        className="shrink-0 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--ink-primary)] transition-colors hover:border-[#A855F7]"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* scrollable body */}
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 sm:p-7">
                    {/* 4-column typographic spec strip */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3.5">
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                                Duration
                            </p>
                            <p className="mt-1 tabular-nums text-base font-bold text-[var(--ink-primary)]">
                                {formatDurationHuman(offer.durationMinutes)}
                            </p>
                        </div>

                        <div className="rounded-xl border border-[#F4A340]/35 bg-[#F4A340]/10 p-3.5">
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                                Cost
                            </p>
                            <p className="mt-1 tabular-nums text-base font-bold text-[var(--amber-ink)]">
                                {formatCredits(offer.creditCost)}
                            </p>
                        </div>

                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3.5">
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                                Rating
                            </p>
                            <p className="mt-1 inline-flex items-center gap-1.5 tabular-nums text-base font-bold text-[var(--ink-primary)]">
                                <Star className="h-4 w-4 fill-[#F4A340] text-[#F4A340]" />
                                <span>{ratingDisplay}</span>
                            </p>
                        </div>

                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3.5">
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                                Availability
                            </p>
                            <p
                                className={`mt-1 tabular-nums text-sm font-bold ${
                                    fullyBooked
                                        ? "text-[var(--status-err)]"
                                        : "text-[var(--status-success)]"
                                }`}
                            >
                                {availabilityDisplay}
                            </p>
                        </div>
                    </div>

                    {/* 3 numbered takeaways */}
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            What you will cover
                        </p>
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                            {overview.takeaways.map((point, index) => (
                                <div
                                    key={point}
                                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
                                >
                                    <span className="tabular-nums text-xs font-extrabold text-[#A855F7]">
                                        0{index + 1}
                                    </span>
                                    <p className="mt-1.5 text-sm font-semibold leading-snug text-[var(--ink-primary)]">
                                        {point}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* visual 3-step session flow timeline */}
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            Session flow
                        </p>
                        <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                {overview.sessionFlow.map((stage, index) => (
                                    <div key={stage} className="relative">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`h-3 w-3 shrink-0 rounded-full ${
                                                    index === 0
                                                        ? "bg-[#A855F7]"
                                                        : index === 1
                                                          ? "bg-[#F4A340]"
                                                          : "bg-[#34D399]"
                                                }`}
                                            />
                                            {index < 2 && (
                                                <span className="hidden h-px flex-1 border-t border-dashed border-[var(--border-subtle)] sm:block" />
                                            )}
                                        </div>
                                        <p className="mt-2 tabular-nums text-xs font-semibold leading-snug text-[var(--ink-primary)]">
                                            {stage}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* concise best-for callout */}
                    <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/35 px-4 py-3 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                        <strong className="font-bold text-[var(--ink-primary)]">
                            Best for:
                        </strong>{" "}
                        {overview.bestFor}
                    </p>
                </div>

                {/* pinned footer bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-6 py-4 sm:px-7">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#A855F7] text-xs font-bold text-white">
                            {getInitials(mentorName)}
                        </span>
                        <div className="text-xs">
                            <p className="text-[var(--ink-muted)]">Mentor</p>
                            <p className="font-bold text-[var(--ink-primary)]">
                                {mentorName}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                        >
                            Close
                        </button>

                        {isOwnOffer ? (
                            <span className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-muted)]">
                                Your offer
                            </span>
                        ) : fullyBooked ? (
                            <span className="rounded-xl border border-[var(--status-err)]/40 bg-[var(--status-err)]/10 px-4 py-2 text-xs font-bold text-[var(--status-err)]">
                                Fully booked
                            </span>
                        ) : (
                            <button
                                type="button"
                                onClick={(event) =>
                                    onBookNow(offer.id, {
                                        x: event.clientX,
                                        y: event.clientY,
                                    })
                                }
                                className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-5 py-2 text-xs font-bold text-white hover:brightness-110"
                            >
                                View Slots &amp; Book
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
