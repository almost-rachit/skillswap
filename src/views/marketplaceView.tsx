import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { BookingModal } from "../components/bookingModal";
import { CourseOverviewModal } from "../components/courseOverviewModal";
import {
    CoinSparkleIcon,
    CompassPickIcon,
    EmptyNotebookIcon,
} from "../components/cuteIcons";
import { LandingBanner } from "../components/landingBanner";
import type { ModalClickOrigin } from "../components/modalPortal";
import { OfferCard } from "../components/offerCard";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    getMemberById,
    getRecommendedOffers,
    queryMarketplaceOffers,
} from "../engine/engine";
import type {
    MarketplaceFilters,
    MarketplaceSort,
    SkillCategory,
    SkillLevel,
    SkillOffer,
} from "../types";
import { formatCredits } from "../utils/formatters";

const CATEGORIES: (SkillCategory | "All")[] = [
    "All",
    "Programming",
    "Design",
    "Music",
    "Academics",
    "Languages",
    "Productivity",
];

const LEVELS: (SkillLevel | "All")[] = [
    "All",
    "Beginner",
    "Intermediate",
    "Advanced",
];

const SORT_OPTIONS: { value: MarketplaceSort; label: string }[] = [
    { value: "rating-desc", label: "Highest Rated" },
    { value: "cost-asc", label: "Cost: Low to High" },
    { value: "cost-desc", label: "Cost: High to Low" },
    { value: "slots-desc", label: "Most Open Slots" },
];

const DEFAULT_FILTERS: MarketplaceFilters = {
    search: "",
    category: "All",
    level: "All",
    sortBy: "rating-desc",
};

export function MarketplaceView() {
    const { state, now, activeMember, activeBalance, pushToast } =
        useSkillSwap();
    const [searchParams, setSearchParams] = useSearchParams();
    const urlQuery = searchParams.get("q") ?? searchParams.get("mentor") ?? "";
    const deepLinkOverviewId = searchParams.get("overview") ?? "";
    const deepLinkOfferId = searchParams.get("offer") ?? "";
    const deepLinkTargetId = deepLinkOverviewId || deepLinkOfferId;

    const [filters, setFilters] = useState<MarketplaceFilters>(() => ({
        ...DEFAULT_FILTERS,
        search: urlQuery,
    }));
    const [filtersPanelOpen, setFiltersPanelOpen] = useState(false);
    const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);
    const [handledDeepLink, setHandledDeepLink] = useState("");
    const [highlightedOfferId, setHighlightedOfferId] = useState<string | null>(
        null,
    );
    const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

    if (urlQuery !== syncedUrlQuery) {
        setSyncedUrlQuery(urlQuery);
        setFilters((prev) => ({
            ...prev,
            search: urlQuery,
        }));
    }

    const [overviewSelection, setOverviewSelection] = useState<{
        offerId: string;
        memberId: string;
        clickOrigin: ModalClickOrigin | null;
    } | null>(null);

    const [bookingSelection, setBookingSelection] = useState<{
        offerId: string;
        memberId: string;
        clickOrigin: ModalClickOrigin | null;
    } | null>(null);

    // deep-link from sidebar search (?overview=...) opens the course overview modal without locking filters
    if (deepLinkTargetId && deepLinkTargetId !== handledDeepLink) {
        setHandledDeepLink(deepLinkTargetId);
        const targetOffer = state.offers.find(
            (item) => item.id === deepLinkTargetId,
        );
        setFilters(DEFAULT_FILTERS);
        setSyncedUrlQuery("");
        if (targetOffer) {
            setHighlightedOfferId(targetOffer.id);
            setBookingSelection(null);
            setOverviewSelection({
                offerId: targetOffer.id,
                memberId: activeMember.id,
                clickOrigin: null,
            });
        }
    }

    // scroll target card into view and remove query params once processed
    useEffect(() => {
        if (!deepLinkTargetId) {
            return;
        }

        const frameId = window.requestAnimationFrame(() => {
            const cardEl = cardRefs.current[deepLinkTargetId];
            if (cardEl) {
                cardEl.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                });
            }
        });

        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("overview");
        nextParams.delete("offer");
        setSearchParams(nextParams, { replace: true });

        return () => window.cancelAnimationFrame(frameId);
    }, [deepLinkTargetId, searchParams, setSearchParams]);

    // clear temporary focus ring highlight cleanly after 2.6 seconds
    useEffect(() => {
        if (!highlightedOfferId) {
            return;
        }
        const timerId = window.setTimeout(() => {
            setHighlightedOfferId(null);
        }, 2_600);
        return () => window.clearTimeout(timerId);
    }, [highlightedOfferId]);

    const activeOverviewOfferId =
        overviewSelection && overviewSelection.memberId === activeMember.id
            ? overviewSelection.offerId
            : null;
    const activeOverviewClickOrigin =
        overviewSelection && overviewSelection.memberId === activeMember.id
            ? overviewSelection.clickOrigin
            : null;

    const selectedOfferId =
        bookingSelection && bookingSelection.memberId === activeMember.id
            ? bookingSelection.offerId
            : null;
    const selectedClickOrigin =
        bookingSelection && bookingSelection.memberId === activeMember.id
            ? bookingSelection.clickOrigin
            : null;

    function openOverviewModal(
        offerId: string | null,
        origin?: ModalClickOrigin,
    ) {
        if (offerId === null) {
            setOverviewSelection(null);
            return;
        }
        setBookingSelection(null);
        setOverviewSelection({
            offerId,
            memberId: activeMember.id,
            clickOrigin: origin ?? null,
        });
    }

    function openBookingModal(
        offerId: string | null,
        origin?: ModalClickOrigin,
    ) {
        if (offerId === null) {
            setBookingSelection(null);
            return;
        }
        setOverviewSelection(null);
        setBookingSelection({
            offerId,
            memberId: activeMember.id,
            clickOrigin: origin ?? null,
        });
    }

    const recommendedOffers = useMemo(
        () => getRecommendedOffers(state, activeMember.id, now, 3),
        [state, activeMember.id, now],
    );

    const filteredOffers = useMemo(
        () => queryMarketplaceOffers(state, filters, now),
        [state, filters, now],
    );

    const hasSecondaryFilters =
        filters.level !== "All" || filters.sortBy !== "rating-desc";

    const hasAnyFilters =
        filters.search !== "" ||
        filters.category !== "All" ||
        hasSecondaryFilters;

    function handleOwnOfferAttempt(offer: SkillOffer) {
        pushToast({
            variant: "error",
            title: offer.title,
            message: "You cannot book your own skill offer.",
        });
    }

    function clearQueryParamsIfPresent() {
        if (urlQuery) {
            setSyncedUrlQuery("");
            setSearchParams({}, { replace: true });
        }
    }

    function handleSearchChange(nextSearch: string) {
        clearQueryParamsIfPresent();
        setFilters((prev) => ({
            ...prev,
            search: nextSearch,
        }));
    }

    function handleResetFilters() {
        clearQueryParamsIfPresent();
        setFilters(DEFAULT_FILTERS);
    }

    return (
        <div className="space-y-8">
            <LandingBanner />

            {activeBalance <= 0 && (
                <div className="paper-card flex flex-col items-start justify-between gap-3 border-[#F4A340]/45 bg-[#F4A340]/12 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                    <div className="flex items-center gap-3 text-xs sm:text-sm">
                        <CoinSparkleIcon className="h-5 w-5 shrink-0" />
                        <p className="font-medium text-[var(--ink-primary)]">
                            Out of credits? Share a skill on Mentor Desk to earn
                            more.
                        </p>
                    </div>
                    <Link
                        to="/mentor-desk?create=1"
                        className="paper-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F4A340] px-4 py-2 text-xs font-bold text-[#100D19] hover:brightness-105"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Teach a Skill
                    </Link>
                </div>
            )}

            {/* recommended for you strip */}
            {recommendedOffers.length > 0 && (
                <section className="paper-card p-6 sm:p-7">
                    <div className="group flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A855F7]/35 bg-[#A855F7]/12">
                            <CompassPickIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                                Recommended for {activeMember.name}
                            </h2>
                            <p className="text-xs text-[var(--ink-muted)]">
                                Curated open sessions based on your peer
                                activity
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
                        {recommendedOffers.map((rec) => {
                            const mentor = getMemberById(
                                state,
                                rec.offer.mentorId,
                            );
                            const ratingLabel =
                                rec.offer.ratings.length > 0
                                    ? `${rec.averageRating.toFixed(1)} (${rec.offer.ratings.length})`
                                    : "New";

                            return (
                                <div
                                    key={rec.offer.id}
                                    className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-5 transition-colors hover:border-[#A855F7] hover:bg-[var(--bg-elevated)] sm:p-6"
                                >
                                    <div>
                                        <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-primary)]">
                                            {rec.reason}
                                        </span>
                                        <h3 className="mt-3 min-h-[2.75rem] line-clamp-2 font-display text-sm font-bold leading-snug text-[var(--ink-primary)] sm:text-base">
                                            {rec.offer.title}
                                        </h3>
                                        <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
                                            by {mentor?.name ?? "Peer Mentor"}
                                        </p>
                                    </div>

                                    <div className="mt-auto space-y-3.5 pt-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 tabular-nums text-xs">
                                            <span className="inline-flex items-center gap-1 font-bold text-[var(--amber-ink)]">
                                                <CoinSparkleIcon className="h-3.5 w-3.5" />
                                                {formatCredits(
                                                    rec.offer.creditCost,
                                                )}
                                            </span>
                                            <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)]">
                                                <Star className="h-3.5 w-3.5 fill-[#FFB454] text-[#FFB454]" />
                                                {ratingLabel}
                                            </span>
                                            <span className="text-[var(--ink-muted)]">
                                                {rec.openSlotsCount} open
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5">
                                            <button
                                                type="button"
                                                onClick={(event) =>
                                                    openOverviewModal(
                                                        rec.offer.id,
                                                        {
                                                            x: event.clientX,
                                                            y: event.clientY,
                                                        },
                                                    )
                                                }
                                                className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#A855F7] hover:text-[var(--violet-ink)]"
                                            >
                                                Know more
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(event) =>
                                                    openBookingModal(
                                                        rec.offer.id,
                                                        {
                                                            x: event.clientX,
                                                            y: event.clientY,
                                                        },
                                                    )
                                                }
                                                className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-3 py-2 text-xs font-bold text-white hover:brightness-110"
                                            >
                                                View Slots
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* simplified marketplace search, category chips, on-demand filters & + Teach CTA */}
            <section className="space-y-6">
                <div className="paper-card p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 font-display text-base font-bold text-[var(--ink-primary)]">
                            <SlidersHorizontal className="h-4 w-4 text-[#A855F7]" />
                            <span>Browse Peer Skill Offers</span>
                        </div>

                        <Link
                            to="/mentor-desk?create=1"
                            className="paper-btn inline-flex items-center gap-1.5 rounded-xl bg-[#F4A340] px-4 py-2 text-xs font-bold text-[#100D19] hover:brightness-105"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Teach a Skill</span>
                        </Link>
                    </div>

                    {/* search row + compact Filters & Sort toggle */}
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative min-w-0 flex-1">
                            <label
                                htmlFor="marketplace-search"
                                className="sr-only"
                            >
                                Search offers by title or mentor name
                            </label>
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                            <input
                                id="marketplace-search"
                                type="text"
                                value={filters.search}
                                onChange={(event) =>
                                    handleSearchChange(event.target.value)
                                }
                                placeholder="Search skill title or mentor name..."
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 py-2.5 pr-9 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                            />
                            {filters.search !== "" && (
                                <button
                                    type="button"
                                    onClick={() => handleSearchChange("")}
                                    aria-label="Clear search"
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setFiltersPanelOpen((prev) => !prev)
                            }
                            aria-expanded={filtersPanelOpen}
                            className={`paper-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                                filtersPanelOpen || hasSecondaryFilters
                                    ? "border-[#A855F7] bg-[#A855F7]/12 text-[var(--violet-ink)]"
                                    : "bg-[var(--bg-elevated)]/65 text-[var(--ink-primary)]"
                            }`}
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            <span>Filters &amp; Sort</span>
                            {hasSecondaryFilters && (
                                <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full bg-[#A855F7]"
                                />
                            )}
                        </button>
                    </div>

                    {/* one-tap category chips */}
                    <div
                        role="group"
                        aria-label="Filter by category"
                        className="mt-4 flex flex-wrap items-center gap-2"
                    >
                        {CATEGORIES.map((category) => {
                            const isActive = filters.category === category;
                            return (
                                <button
                                    key={category}
                                    type="button"
                                    onClick={() =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            category,
                                        }))
                                    }
                                    aria-pressed={isActive}
                                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                        isActive
                                            ? "border-[#A855F7] bg-[#A855F7] text-white"
                                            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--ink-primary)] hover:border-[#A855F7]"
                                    }`}
                                >
                                    {category === "All"
                                        ? "All Skills"
                                        : category}
                                </button>
                            );
                        })}
                    </div>

                    {/* collapsible Level & Sort panel */}
                    {filtersPanelOpen && (
                        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="marketplace-level"
                                    className="block text-xs font-semibold text-[var(--ink-muted)]"
                                >
                                    Experience level
                                </label>
                                <select
                                    id="marketplace-level"
                                    value={filters.level}
                                    onChange={(event) =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            level: event.target.value as
                                                | SkillLevel
                                                | "All",
                                        }))
                                    }
                                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--ink-primary)] focus:border-[#A855F7] focus:outline-none"
                                >
                                    {LEVELS.map((level) => (
                                        <option key={level} value={level}>
                                            {level === "All"
                                                ? "All Levels"
                                                : level}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="marketplace-sort"
                                    className="block text-xs font-semibold text-[var(--ink-muted)]"
                                >
                                    Sort results by
                                </label>
                                <select
                                    id="marketplace-sort"
                                    value={filters.sortBy}
                                    onChange={(event) =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            sortBy: event.target
                                                .value as MarketplaceSort,
                                        }))
                                    }
                                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--ink-primary)] focus:border-[#A855F7] focus:outline-none"
                                >
                                    {SORT_OPTIONS.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {/* results meta row */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs text-[var(--ink-muted)]">
                        <span className="tabular-nums">
                            Showing{" "}
                            <strong className="font-bold text-[var(--ink-primary)]">
                                {filteredOffers.length}
                            </strong>{" "}
                            of{" "}
                            <strong className="font-bold text-[var(--ink-primary)]">
                                {state.offers.length}
                            </strong>{" "}
                            skill offers
                        </span>

                        {hasAnyFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="cursor-pointer font-bold text-[var(--violet-ink)] underline-offset-2 hover:text-[var(--ink-primary)] hover:underline"
                            >
                                Clear all
                            </button>
                        )}
                    </div>
                </div>

                {filteredOffers.length === 0 ? (
                    <div className="group paper-card p-10 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <EmptyNotebookIcon className="h-9 w-9" />
                        </div>
                        <h3 className="mt-3 font-display text-base font-bold text-[var(--ink-primary)]">
                            No skill offers matched your filters
                        </h3>
                        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-muted)]">
                            No offers matched the current search term, category,
                            and level combination. Try clearing filters to
                            explore all peer sessions.
                        </p>
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="paper-btn mt-4 cursor-pointer rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-105"
                        >
                            Clear all
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {filteredOffers.map((offer) => {
                            const mentor = getMemberById(state, offer.mentorId);
                            return (
                                <div
                                    key={offer.id}
                                    ref={(el) => {
                                        cardRefs.current[offer.id] = el;
                                    }}
                                    className="h-full"
                                >
                                    <OfferCard
                                        offer={offer}
                                        mentorName={
                                            mentor?.name ?? "Peer Mentor"
                                        }
                                        activeMemberId={activeMember.id}
                                        now={now}
                                        isHighlighted={
                                            highlightedOfferId === offer.id
                                        }
                                        onKnowMore={openOverviewModal}
                                        onSelectOffer={openBookingModal}
                                        onOwnOfferAttempt={
                                            handleOwnOfferAttempt
                                        }
                                    />
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* pictorial & typographic Know More overview modal */}
            {activeOverviewOfferId && (
                <CourseOverviewModal
                    key={`overview-${activeOverviewOfferId}-${activeMember.id}`}
                    offerId={activeOverviewOfferId}
                    clickOrigin={activeOverviewClickOrigin}
                    onClose={() => openOverviewModal(null)}
                    onBookNow={(offerId, origin) =>
                        openBookingModal(offerId, origin)
                    }
                />
            )}

            {/* interactive session booking modal */}
            {selectedOfferId && (
                <BookingModal
                    key={`booking-${selectedOfferId}-${activeMember.id}`}
                    offerId={selectedOfferId}
                    clickOrigin={selectedClickOrigin}
                    onClose={() => openBookingModal(null)}
                />
            )}
        </div>
    );
}
