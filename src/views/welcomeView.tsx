import { useMemo, useState } from "react";
import { ArrowRight, Play, Plus, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BookingModal } from "../components/bookingModal";
import { CourseOverviewModal } from "../components/courseOverviewModal";
import { JumpingBallsExplainer } from "../components/jumpingBallsExplainer";
import type { ModalClickOrigin } from "../components/modalPortal";
import { STUDENT_ROLL_NUMBER } from "../config";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    getMemberById,
    getOfferAverageRating,
    getOpenFutureSlots,
    getTopMentorsLeaderboard,
} from "../engine/engine";
import { isTutorialDone, markWelcomed } from "../engine/onboarding";
import { useMagnetic } from "../hooks/useMagnetic";
import type { SkillCategory, SkillOffer } from "../types";
import { formatCredits, formatShortDurationHuman } from "../utils/formatters";

interface WelcomeViewProps {
    onStartTutorial: () => void;
}

const CATEGORY_BADGE: Record<SkillCategory, string> = {
    Programming:
        "border-[#A855F7]/40 bg-[#A855F7]/12 text-[var(--violet-ink)]",
    Design: "border-[#FB7185]/45 bg-[#FB7185]/12 text-[#BE123C] dark:text-[#FB7185]",
    Music: "border-[#F4A340]/45 bg-[#F4A340]/14 text-[var(--amber-ink)]",
    Academics:
        "border-[#38BDF8]/45 bg-[#38BDF8]/12 text-[var(--status-sky)]",
    Languages:
        "border-[#34D399]/45 bg-[#34D399]/12 text-[var(--status-success)]",
    Productivity:
        "border-[#818CF8]/45 bg-[#818CF8]/12 text-[#4F46E5] dark:text-[#A5B4FC]",
};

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

export function WelcomeView({ onStartTutorial }: WelcomeViewProps) {
    const navigate = useNavigate();
    const { state, now, activeMember, activeWalletSummary } = useSkillSwap();
    const exploreBtnRef = useMagnetic<HTMLButtonElement>(0.2);
    const [overviewTarget, setOverviewTarget] = useState<{
        offerId: string;
        origin: ModalClickOrigin | null;
    } | null>(null);
    const [bookingTarget, setBookingTarget] = useState<{
        offerId: string;
        origin: ModalClickOrigin | null;
    } | null>(null);

    // pick 3 live open offers preferring distinct categories (Programming, Design, Music/Academics)
    const featuredOffers = useMemo<SkillOffer[]>(() => {
        const openOffers = state.offers.filter(
            (offer) => getOpenFutureSlots(offer, now).length > 0,
        );
        const preferredOrder: SkillCategory[] = [
            "Programming",
            "Design",
            "Music",
            "Academics",
            "Languages",
            "Productivity",
        ];
        const picked: SkillOffer[] = [];
        const pickedIds = new Set<string>();

        for (const category of preferredOrder) {
            if (picked.length >= 3) {
                break;
            }
            const match = openOffers.find(
                (offer) =>
                    offer.category === category && !pickedIds.has(offer.id),
            );
            if (match) {
                picked.push(match);
                pickedIds.add(match.id);
            }
        }

        for (const offer of openOffers) {
            if (picked.length >= 3) {
                break;
            }
            if (!pickedIds.has(offer.id)) {
                picked.push(offer);
                pickedIds.add(offer.id);
            }
        }

        return picked;
    }, [state.offers, now]);

    const availableMentors = useMemo(
        () => getTopMentorsLeaderboard(state).slice(0, 4),
        [state],
    );

    function enterMarketplace(targetUrl = "/") {
        markWelcomed();
        navigate(targetUrl);
        if (targetUrl === "/" && !isTutorialDone()) {
            onStartTutorial();
        }
    }

    function handleQuickTour() {
        markWelcomed();
        navigate("/");
        onStartTutorial();
    }

    return (
        <div className="space-y-10 pb-6">
            {/* balanced 2-column hero */}
            <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                {/* left column: activity pill, editorial hero, CTAs */}
                <div className="paper-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
                    <div className="space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 rounded-full border border-[#A855F7]/35 bg-[#A855F7]/10 px-3 py-1 tabular-nums text-[11px] font-semibold text-[var(--violet-ink)]">
                                <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full bg-[#34D399]"
                                />
                                {state.offers.length} live skills &middot;{" "}
                                {state.members.length} peer mentors &middot; 10
                                starting credits
                            </span>

                            <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                                Roll No {STUDENT_ROLL_NUMBER}
                            </span>
                        </div>

                        <h1 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-[var(--ink-primary)] sm:text-5xl">
                            What would you{" "}
                            <span className="font-editorial italic font-normal text-[#A855F7] underline decoration-[#F4A340]/80 decoration-2 underline-offset-4">
                                love
                            </span>{" "}
                            to learn today?
                        </h1>

                        <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                            Book 1 on 1 peer skill sessions using time credits
                            instead of money. Spend Violet credits to learn new
                            skills, then teach classmates to earn Amber credits
                            back.
                        </p>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <button
                            ref={exploreBtnRef}
                            type="button"
                            onClick={() => enterMarketplace("/")}
                            className="paper-btn inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#A855F7] px-5 py-3 text-sm font-bold text-white hover:brightness-110"
                        >
                            <span>Explore Marketplace</span>
                            <ArrowRight className="h-4 w-4" />
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                enterMarketplace("/mentor-desk?create=1")
                            }
                            className="paper-btn inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#F4A340] px-4 py-3 text-sm font-bold text-[#100D19] hover:brightness-105"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Teach a skill &amp; earn</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleQuickTour}
                            className="paper-btn inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold text-[var(--ink-primary)] hover:border-[#F4A340]"
                        >
                            <Play className="h-3.5 w-3.5 fill-[#F4A340] text-[#F4A340]" />
                            <span>Quick 30s Tour</span>
                        </button>
                    </div>
                </div>

                {/* right column: live Time-Credit Economy + compact jumping balls */}
                <div className="paper-card space-y-5 p-6 sm:p-7 lg:col-span-5">
                    <div>
                        <p className="tabular-nums text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            Time-Credit Economy
                        </p>
                        <div className="mt-3 grid grid-cols-3 gap-3">
                            <div className="rounded-xl border border-[#F4A340]/40 bg-[#F4A340]/10 p-3">
                                <p className="tabular-nums text-2xl font-bold text-[var(--amber-ink)]">
                                    {activeWalletSummary.currentBalance}
                                </p>
                                <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                                    Available credits
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#34D399]/35 bg-[#34D399]/10 p-3">
                                <p className="tabular-nums text-2xl font-bold text-[var(--status-success)]">
                                    {activeWalletSummary.totalEarned}
                                </p>
                                <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                                    Credits earned
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#A855F7]/35 bg-[#A855F7]/10 p-3">
                                <p className="tabular-nums text-2xl font-bold text-[var(--violet-ink)]">
                                    {activeWalletSummary.totalSpent}
                                </p>
                                <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                                    Credits spent
                                </p>
                            </div>
                        </div>
                    </div>

                    <JumpingBallsExplainer />
                </div>
            </section>

            {/* discover skills: 3 live featured offers */}
            <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h2 className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                            Discover skills
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            Live open peer sessions ready to book right now
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => enterMarketplace("/")}
                        className="inline-flex cursor-pointer items-center gap-1 tabular-nums text-xs font-semibold text-[var(--violet-ink)] hover:underline"
                    >
                        <span>View all</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                </div>

                <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
                    {featuredOffers.map((offer) => {
                        const mentor = getMemberById(state, offer.mentorId);
                        const avgRating = getOfferAverageRating(offer);
                        const openSlots = getOpenFutureSlots(offer, now).length;
                        const mentorName = mentor?.name ?? "Peer Mentor";
                        const avatarTone =
                            AVATAR_TONES[offer.mentorId] ??
                            "bg-[#A855F7] text-white";

                        return (
                            <article
                                key={offer.id}
                                className="paper-card-interactive flex h-full flex-col justify-between p-6"
                            >
                                <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <span
                                            className={`rounded-full border px-2.5 py-0.5 tabular-nums text-[11px] font-semibold ${CATEGORY_BADGE[offer.category]}`}
                                        >
                                            {offer.category}
                                        </span>
                                        <span className="tabular-nums font-bold text-[var(--amber-ink)]">
                                            {formatCredits(offer.creditCost)} /{" "}
                                            {formatShortDurationHuman(
                                                offer.durationMinutes,
                                            )}
                                        </span>
                                    </div>

                                    <h3 className="mt-3.5 min-h-[3.25rem] line-clamp-2 font-display text-base font-bold leading-snug text-[var(--ink-primary)]">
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
                                            {offer.ratings.length > 0
                                                ? avgRating.toFixed(1)
                                                : "New"}
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-auto space-y-3.5 pt-5">
                                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 tabular-nums text-xs">
                                        <span className="font-semibold text-[var(--status-success)]">
                                            {openSlots} open{" "}
                                            {openSlots === 1 ? "slot" : "slots"}
                                        </span>
                                        <span className="text-[var(--ink-muted)]">
                                            {offer.level}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <button
                                            type="button"
                                            onClick={(event) =>
                                                setOverviewTarget({
                                                    offerId: offer.id,
                                                    origin: {
                                                        x: event.clientX,
                                                        y: event.clientY,
                                                    },
                                                })
                                            }
                                            className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-elevated)]/70 px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#A855F7] hover:text-[var(--violet-ink)]"
                                        >
                                            Know more
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                enterMarketplace(
                                                    `/?overview=${encodeURIComponent(offer.id)}`,
                                                )
                                            }
                                            className="paper-btn inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#A855F7] px-3 py-2 text-xs font-bold text-white hover:brightness-110"
                                        >
                                            <span>View</span>
                                            <ArrowRight className="h-3 w-3" />
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>

            {/* compact available mentors strip */}
            <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                        Available mentors
                    </h2>
                    <button
                        type="button"
                        onClick={() => enterMarketplace("/leaderboard")}
                        className="inline-flex cursor-pointer items-center gap-1 tabular-nums text-xs font-semibold text-[var(--amber-ink)] hover:underline"
                    >
                        <span>See leaderboard</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                </div>

                <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {availableMentors.map((entry) => {
                        const avatarTone =
                            AVATAR_TONES[entry.mentor.id] ??
                            "bg-[#A855F7] text-white";
                        return (
                            <button
                                key={entry.mentor.id}
                                type="button"
                                onClick={() =>
                                    enterMarketplace(
                                        `/?mentor=${encodeURIComponent(entry.mentor.name)}`,
                                    )
                                }
                                className="paper-card-interactive flex h-full cursor-pointer items-center gap-3 p-4 text-left"
                            >
                                <span
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${avatarTone}`}
                                >
                                    {getInitials(entry.mentor.name)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-display text-sm font-bold text-[var(--ink-primary)]">
                                        {entry.mentor.name}
                                    </p>
                                    <p className="truncate text-xs text-[var(--ink-muted)]">
                                        {entry.mentor.major}
                                    </p>
                                    <p className="mt-1 inline-flex items-center gap-1 tabular-nums text-[11px] font-semibold text-[var(--ink-primary)]">
                                        <Star className="h-3 w-3 fill-[#F4A340] text-[#F4A340]" />
                                        {entry.averageRating > 0
                                            ? entry.averageRating.toFixed(1)
                                            : "New"}{" "}
                                        <span className="text-[var(--ink-muted)] font-normal">
                                            &middot; {entry.activeOffersCount}{" "}
                                            offers
                                        </span>
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* clean 3-step How SkillSwap works strip */}
            <section className="paper-card p-6 sm:p-7">
                <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                    How SkillSwap works
                </h2>

                <div className="mt-4 grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
                    <div className="h-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-5">
                        <span className="inline-block rounded-full bg-[#A855F7]/15 px-2.5 py-0.5 tabular-nums text-[11px] font-bold text-[var(--violet-ink)]">
                            01. Learn
                        </span>
                        <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                            Spend 1 to 5 violet credits to book a 1 on 1 slot
                            from peer mentors across 6 skill categories.
                        </p>
                    </div>

                    <div className="h-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-5">
                        <span className="inline-block rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 tabular-nums text-[11px] font-bold text-[var(--status-sky)]">
                            02. Exchange Time
                        </span>
                        <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                            No money involved. Every booking, refund, and payout
                            is reconciled automatically on your credit ledger.
                        </p>
                    </div>

                    <div className="h-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-5">
                        <span className="inline-block rounded-full bg-[#F4A340]/18 px-2.5 py-0.5 tabular-nums text-[11px] font-bold text-[var(--amber-ink)]">
                            03. Teach
                        </span>
                        <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                            Publish your own 30 or 60 minute offers and mark
                            sessions complete to earn amber credits back.
                        </p>
                    </div>
                </div>
            </section>

            {overviewTarget && (
                <CourseOverviewModal
                    key={`welcome-overview-${overviewTarget.offerId}-${activeMember.id}`}
                    offerId={overviewTarget.offerId}
                    clickOrigin={overviewTarget.origin}
                    onClose={() => setOverviewTarget(null)}
                    onBookNow={(offerId, origin) => {
                        setOverviewTarget(null);
                        setBookingTarget({
                            offerId,
                            origin: origin ?? null,
                        });
                    }}
                />
            )}

            {bookingTarget && (
                <BookingModal
                    key={`welcome-booking-${bookingTarget.offerId}-${activeMember.id}`}
                    offerId={bookingTarget.offerId}
                    clickOrigin={bookingTarget.origin}
                    onClose={() => setBookingTarget(null)}
                />
            )}
        </div>
    );
}
