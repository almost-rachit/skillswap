import { Star } from "lucide-react";
import {
    getOfferAverageRating,
    getOpenFutureSlots,
    isOfferFullyBooked,
} from "../engine/engine";
import type { SkillOffer } from "../types";
import { formatCredits, formatDurationHuman } from "../utils/formatters";
import type { ModalClickOrigin } from "./modalPortal";

interface OfferCardProps {
    offer: SkillOffer;
    mentorName: string;
    activeMemberId: string;
    now: number;
    isHighlighted?: boolean;
    onKnowMore: (offerId: string, origin?: ModalClickOrigin) => void;
    onSelectOffer: (offerId: string, origin?: ModalClickOrigin) => void;
    onOwnOfferAttempt: (offer: SkillOffer) => void;
}

const AVATAR_TONES: Record<string, string> = {
    "mem-aarav": "bg-[#A855F7] text-white",
    "mem-priya": "bg-[#F4A340] text-[#100D19]",
    "mem-rohan": "bg-[#10B981] text-[#100D19]",
    "mem-ananya": "bg-[#38BDF8] text-[#100D19]",
    "mem-kabir": "bg-[#FB7185] text-white",
};

function getInitials(name: string): string {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("");
}

export function OfferCard({
    offer,
    mentorName,
    activeMemberId,
    now,
    isHighlighted = false,
    onKnowMore,
    onSelectOffer,
    onOwnOfferAttempt,
}: OfferCardProps) {
    const isOwnOffer = offer.mentorId === activeMemberId;
    const openSlotCount = getOpenFutureSlots(offer, now).length;
    const fullyBooked = isOfferFullyBooked(offer, now);
    const averageRating = getOfferAverageRating(offer);

    const ratingLabel =
        offer.ratings.length > 0
            ? `${averageRating.toFixed(1)} (${offer.ratings.length})`
            : "New";
    const avatarTone =
        AVATAR_TONES[offer.mentorId] ?? "bg-[#A855F7] text-white";

    return (
        <article
            className={`group paper-card-interactive flex h-full flex-col p-6 ${
                isHighlighted
                    ? "border-[#A855F7] ring-2 ring-[#A855F7]"
                    : ""
            }`}
        >
            {/* 1. quiet top meta row */}
            <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-[var(--ink-muted)]">
                    {offer.category} &middot; {offer.level}
                </span>

                <span
                    className={`inline-flex shrink-0 items-center gap-1.5 tabular-nums font-semibold ${
                        fullyBooked
                            ? "text-[var(--status-err)]"
                            : "text-[var(--status-success)]"
                    }`}
                >
                    <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${
                            fullyBooked
                                ? "bg-[var(--status-err)]"
                                : "bg-[var(--status-success)]"
                        }`}
                    />
                    {fullyBooked ? "Fully booked" : `${openSlotCount} open`}
                </span>
            </div>

            {/* 2. fixed-height course title + mentor + rating */}
            <div className="mt-4">
                <h3 className="min-h-[3.25rem] line-clamp-2 font-display text-lg font-bold leading-[1.3] text-[var(--ink-primary)]">
                    {offer.title}
                </h3>

                <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                        <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold ${avatarTone}`}
                        >
                            {getInitials(mentorName)}
                        </span>
                        <span className="truncate font-medium text-[var(--ink-muted)]">
                            {mentorName}
                        </span>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 tabular-nums font-semibold text-[var(--ink-primary)]">
                        <Star className="h-3.5 w-3.5 fill-[#F4A340] text-[#F4A340]" />
                        {ratingLabel}
                    </span>
                </div>
            </div>

            {/* 3. bottom spec row */}
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 tabular-nums text-xs">
                <span className="font-medium text-[var(--ink-muted)]">
                    {formatDurationHuman(offer.durationMinutes)}
                </span>
                <span className="font-bold text-[var(--amber-ink)]">
                    {formatCredits(offer.creditCost)}
                </span>
            </div>

            {/* 4. clean 2-button action row */}
            <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={(event) =>
                        onKnowMore(offer.id, {
                            x: event.clientX,
                            y: event.clientY,
                        })
                    }
                    className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-elevated)]/70 px-3 py-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#A855F7] hover:text-[var(--violet-ink)]"
                >
                    Know more
                </button>

                {fullyBooked ? (
                    <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="cursor-not-allowed rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3 py-2.5 text-xs font-bold text-[var(--ink-muted)] opacity-60"
                    >
                        Fully booked
                    </button>
                ) : isOwnOffer ? (
                    <button
                        type="button"
                        onClick={() => onOwnOfferAttempt(offer)}
                        className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--status-err)]/10 hover:text-[var(--status-err)]"
                    >
                        Your offer
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={(event) =>
                            onSelectOffer(offer.id, {
                                x: event.clientX,
                                y: event.clientY,
                            })
                        }
                        className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-3 py-2.5 text-xs font-bold text-white hover:brightness-110"
                    >
                        Book slot
                    </button>
                )}
            </div>
        </article>
    );
}
