import { useMemo, useState } from "react";
import { ArrowRight, Star, Users } from "lucide-react";
import { Link } from "react-router-dom";
import {
    CoinSparkleIcon,
    EmptyNotebookIcon,
    HourglassRuleIcon,
    NavHistoryIcon,
    NavMarketplaceIcon,
} from "../components/cuteIcons";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    getMemberBalance,
    getMemberById,
    getOfferById,
    getSlotEndTime,
    getWalletSummary,
} from "../engine/engine";
import type {
    Booking,
    BookingStatus,
    SkillCategory,
    SkillSwapState,
} from "../types";
import {
    formatCredits,
    formatDurationHuman,
    formatFriendlyDateTimeRange,
    formatShortDurationHuman,
} from "../utils/formatters";

type HistoryMode = "my" | "all";
type LogFilter = "All" | "Studied" | "Taught" | "Upcoming" | "Cancelled";

const LOG_FILTERS: LogFilter[] = [
    "All",
    "Studied",
    "Taught",
    "Upcoming",
    "Cancelled",
];

const ALL_CATEGORIES: SkillCategory[] = [
    "Programming",
    "Design",
    "Music",
    "Academics",
    "Languages",
    "Productivity",
];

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

const STATUS_BADGE: Record<BookingStatus, string> = {
    Booked: "border-[#38BDF8]/45 bg-[#38BDF8]/12 text-[var(--status-sky)]",
    Completed:
        "border-[#34D399]/45 bg-[#34D399]/12 text-[var(--status-success)]",
    Cancelled:
        "border-[#FB7185]/45 bg-[#FB7185]/12 text-[var(--status-err)]",
};

const AVATAR_TONES: Record<string, string> = {
    "mem-aarav": "bg-[#A855F7] text-white",
    "mem-priya": "bg-[#F4A340] text-[#100D19]",
    "mem-rohan": "bg-[#10B981] text-[#100D19]",
    "mem-ananya": "bg-[#38BDF8] text-[#100D19]",
    "mem-kabir": "bg-[#FB7185] text-white",
};

interface CategoryActivity {
    category: SkillCategory;
    studiedMinutes: number;
    taughtMinutes: number;
}

interface MemberStudyAnalytics {
    memberId: string;
    completedStudyMinutes: number;
    scheduledStudyMinutes: number;
    completedTeachMinutes: number;
    completedStudiedCount: number;
    completedTaughtCount: number;
    topicsStudied: string[];
    categoriesStudied: SkillCategory[];
    categoryBreakdown: CategoryActivity[];
}

interface HistoryLogEntry {
    booking: Booking;
    role: "Studied" | "Taught";
    category: SkillCategory | null;
    partnerName: string;
}

function getInitials(name: string): string {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("");
}

// pure aggregator computing live study and teaching metrics for one student
function computeMemberStudyAnalytics(
    state: SkillSwapState,
    memberId: string,
): MemberStudyAnalytics {
    let completedStudyMinutes = 0;
    let scheduledStudyMinutes = 0;
    let completedTeachMinutes = 0;
    let completedStudiedCount = 0;
    let completedTaughtCount = 0;

    const topicSet = new Set<string>();
    const categorySet = new Set<SkillCategory>();
    const categoryMap = new Map<
        SkillCategory,
        { studiedMinutes: number; taughtMinutes: number }
    >();

    for (const cat of ALL_CATEGORIES) {
        categoryMap.set(cat, { studiedMinutes: 0, taughtMinutes: 0 });
    }

    for (const booking of state.bookings) {
        const offer = getOfferById(state, booking.offerId);
        const category = offer?.category ?? null;

        if (booking.learnerId === memberId && booking.status !== "Cancelled") {
            topicSet.add(booking.skillTitle);
            if (category) {
                categorySet.add(category);
            }
            if (booking.status === "Completed") {
                completedStudyMinutes += booking.durationMinutes;
                completedStudiedCount += 1;
                if (category) {
                    const row = categoryMap.get(category);
                    if (row) {
                        row.studiedMinutes += booking.durationMinutes;
                    }
                }
            } else if (booking.status === "Booked") {
                scheduledStudyMinutes += booking.durationMinutes;
            }
        }

        if (
            booking.mentorId === memberId &&
            booking.status === "Completed"
        ) {
            completedTeachMinutes += booking.durationMinutes;
            completedTaughtCount += 1;
            if (category) {
                const row = categoryMap.get(category);
                if (row) {
                    row.taughtMinutes += booking.durationMinutes;
                }
            }
        }
    }

    const categoryBreakdown: CategoryActivity[] = [];
    for (const category of ALL_CATEGORIES) {
        const counts = categoryMap.get(category);
        if (counts && (counts.studiedMinutes > 0 || counts.taughtMinutes > 0)) {
            categoryBreakdown.push({
                category,
                studiedMinutes: counts.studiedMinutes,
                taughtMinutes: counts.taughtMinutes,
            });
        }
    }

    categoryBreakdown.sort(
        (a, b) =>
            b.studiedMinutes +
            b.taughtMinutes -
            (a.studiedMinutes + a.taughtMinutes),
    );

    return {
        memberId,
        completedStudyMinutes,
        scheduledStudyMinutes,
        completedTeachMinutes,
        completedStudiedCount,
        completedTaughtCount,
        topicsStudied: Array.from(topicSet),
        categoriesStudied: Array.from(categorySet),
        categoryBreakdown,
    };
}

export function HistoryView() {
    const { state, now, activeMember, activeWalletSummary, switchMember } =
        useSkillSwap();
    const [mode, setMode] = useState<HistoryMode>("my");
    const [logFilter, setLogFilter] = useState<LogFilter>("All");

    const myAnalytics = useMemo(
        () => computeMemberStudyAnalytics(state, activeMember.id),
        [state, activeMember.id],
    );

    const logEntries = useMemo<HistoryLogEntry[]>(() => {
        const entries: HistoryLogEntry[] = [];
        for (const booking of state.bookings) {
            if (
                booking.learnerId !== activeMember.id &&
                booking.mentorId !== activeMember.id
            ) {
                continue;
            }
            const role: "Studied" | "Taught" =
                booking.learnerId === activeMember.id ? "Studied" : "Taught";
            const partnerId =
                role === "Studied" ? booking.mentorId : booking.learnerId;
            const partner = getMemberById(state, partnerId);
            const offer = getOfferById(state, booking.offerId);

            entries.push({
                booking,
                role,
                category: offer?.category ?? null,
                partnerName: partner?.name ?? "Peer Student",
            });
        }

        return entries.sort(
            (a, b) => b.booking.startTime - a.booking.startTime,
        );
    }, [state, activeMember.id]);

    const logCounts = useMemo(() => {
        const counts: Record<LogFilter, number> = {
            All: logEntries.length,
            Studied: 0,
            Taught: 0,
            Upcoming: 0,
            Cancelled: 0,
        };
        for (const entry of logEntries) {
            if (entry.booking.status === "Booked") {
                counts.Upcoming += 1;
            } else if (entry.booking.status === "Cancelled") {
                counts.Cancelled += 1;
            } else if (entry.booking.status === "Completed") {
                if (entry.role === "Studied") {
                    counts.Studied += 1;
                } else {
                    counts.Taught += 1;
                }
            }
        }
        return counts;
    }, [logEntries]);

    const filteredLogEntries = useMemo(() => {
        switch (logFilter) {
            case "Studied":
                return logEntries.filter(
                    (entry) =>
                        entry.role === "Studied" &&
                        entry.booking.status === "Completed",
                );
            case "Taught":
                return logEntries.filter(
                    (entry) =>
                        entry.role === "Taught" &&
                        entry.booking.status === "Completed",
                );
            case "Upcoming":
                return logEntries.filter(
                    (entry) => entry.booking.status === "Booked",
                );
            case "Cancelled":
                return logEntries.filter(
                    (entry) => entry.booking.status === "Cancelled",
                );
            default:
                return logEntries;
        }
    }, [logEntries, logFilter]);

    const maxCategoryMinutes = useMemo(() => {
        let max = 0;
        for (const item of myAnalytics.categoryBreakdown) {
            max = Math.max(max, item.studiedMinutes, item.taughtMinutes);
        }
        return Math.max(max, 60);
    }, [myAnalytics.categoryBreakdown]);

    const allStudentRows = useMemo(() => {
        return state.members
            .map((member) => {
                const analytics = computeMemberStudyAnalytics(state, member.id);
                const balance = getMemberBalance(state, member.id);
                const wallet = getWalletSummary(state, member.id);
                const totalStudyMinutes =
                    analytics.completedStudyMinutes +
                    analytics.scheduledStudyMinutes;
                const totalActivityMinutes =
                    totalStudyMinutes + analytics.completedTeachMinutes;

                return {
                    member,
                    analytics,
                    balance,
                    wallet,
                    totalStudyMinutes,
                    totalActivityMinutes,
                    completedSessionsTotal:
                        analytics.completedStudiedCount +
                        analytics.completedTaughtCount,
                };
            })
            .sort((a, b) => {
                if (b.totalActivityMinutes !== a.totalActivityMinutes) {
                    return b.totalActivityMinutes - a.totalActivityMinutes;
                }
                return b.completedSessionsTotal - a.completedSessionsTotal;
            });
    }, [state]);

    function handleSwitchAndInspect(memberId: string) {
        switchMember(memberId);
        setMode("my");
        setLogFilter("All");
    }

    return (
        <div className="space-y-8">
            {/* editorial header + segmented My History | All Students switcher */}
            <section className="paper-card p-6 sm:p-7">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="group flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <NavHistoryIcon className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                                Study{" "}
                                <span className="font-editorial italic font-normal text-[#A855F7]">
                                    History
                                </span>
                            </h1>
                            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                                Track learning hours, topics covered, and
                                teaching contributions
                            </p>
                        </div>
                    </div>

                    <div
                        role="group"
                        aria-label="Study history scope"
                        className="inline-flex w-fit rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1"
                    >
                        <button
                            type="button"
                            onClick={() => setMode("my")}
                            aria-pressed={mode === "my"}
                            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                mode === "my"
                                    ? "bg-[#A855F7] text-white"
                                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                            }`}
                        >
                            My History
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("all")}
                            aria-pressed={mode === "all"}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                mode === "all"
                                    ? "bg-[#A855F7] text-white"
                                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                            }`}
                        >
                            <Users className="h-3.5 w-3.5" />
                            All Students
                        </button>
                    </div>
                </div>
            </section>

            {mode === "my" ? (
                <>
                    {/* 4 clean KPI tiles */}
                    <section className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                        <div className="paper-card p-6">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                                    Time Studied
                                </span>
                                <HourglassRuleIcon className="h-4.5 w-4.5" />
                            </div>
                            <p className="mt-2.5 tabular-nums text-2xl font-bold text-[var(--violet-ink)] sm:text-3xl">
                                {formatShortDurationHuman(
                                    myAnalytics.completedStudyMinutes,
                                )}
                            </p>
                            <p className="mt-1.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                {formatShortDurationHuman(
                                    myAnalytics.scheduledStudyMinutes,
                                )}{" "}
                                upcoming
                            </p>
                        </div>

                        <div className="paper-card p-6">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                                    Time Taught
                                </span>
                                <Star className="h-4 w-4 fill-[#F4A340] text-[#F4A340]" />
                            </div>
                            <p className="mt-2.5 tabular-nums text-2xl font-bold text-[var(--amber-ink)] sm:text-3xl">
                                {formatShortDurationHuman(
                                    myAnalytics.completedTeachMinutes,
                                )}
                            </p>
                            <p className="mt-1.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                {myAnalytics.completedTaughtCount}{" "}
                                {myAnalytics.completedTaughtCount === 1
                                    ? "session"
                                    : "sessions"}
                            </p>
                        </div>

                        <div className="paper-card p-6">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                                    Topics Covered
                                </span>
                                <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
                            </div>
                            <p className="mt-2.5 tabular-nums text-2xl font-bold text-[var(--status-sky)] sm:text-3xl">
                                {myAnalytics.topicsStudied.length}
                            </p>
                            <p className="mt-1.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                {myAnalytics.categoriesStudied.length}{" "}
                                {myAnalytics.categoriesStudied.length === 1
                                    ? "category"
                                    : "categories"}
                            </p>
                        </div>

                        <div className="paper-card border-[#F4A340]/35 bg-[#F4A340]/8 p-6">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                                    Credit Balance
                                </span>
                                <CoinSparkleIcon className="h-4.5 w-4.5" />
                            </div>
                            <p className="mt-2.5 tabular-nums text-2xl font-bold text-[var(--amber-ink)] sm:text-3xl">
                                {formatCredits(
                                    activeWalletSummary.currentBalance,
                                )}
                            </p>
                            <p className="mt-1.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                +{activeWalletSummary.totalEarned} earned
                                &middot; -{activeWalletSummary.totalSpent} spent
                            </p>
                        </div>
                    </section>

                    {/* category breakdown bars */}
                    <section className="paper-card p-6 sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                                    Learning &amp; Teaching by Topic
                                </h2>
                                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                    Completed study and teaching minutes across
                                    skill categories
                                </p>
                            </div>

                            <div className="flex items-center gap-4 tabular-nums text-[11px]">
                                <span className="inline-flex items-center gap-1.5 text-[var(--violet-ink)]">
                                    <span className="h-2.5 w-2.5 rounded-full bg-[#A855F7]" />
                                    Studied
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-[var(--amber-ink)]">
                                    <span className="h-2.5 w-2.5 rounded-full bg-[#F4A340]" />
                                    Taught
                                </span>
                            </div>
                        </div>

                        {myAnalytics.categoryBreakdown.length === 0 ? (
                            <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-5 sm:flex-row sm:items-center">
                                <div>
                                    <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                        No completed topic hours yet for{" "}
                                        {activeMember.name}
                                    </p>
                                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                                        Complete a learning or teaching session
                                        to visualize your category hours here.
                                    </p>
                                </div>
                                <Link
                                    to="/"
                                    className="group paper-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                                >
                                    <NavMarketplaceIcon className="h-4 w-4" />
                                    Browse Marketplace
                                </Link>
                            </div>
                        ) : (
                            <div className="mt-5 space-y-4">
                                {myAnalytics.categoryBreakdown.map((item) => {
                                    const studiedPct = Math.round(
                                        (item.studiedMinutes /
                                            maxCategoryMinutes) *
                                            100,
                                    );
                                    const taughtPct = Math.round(
                                        (item.taughtMinutes /
                                            maxCategoryMinutes) *
                                            100,
                                    );

                                    return (
                                        <div
                                            key={item.category}
                                            className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span
                                                    className={`rounded-full border px-2.5 py-0.5 tabular-nums text-[11px] font-semibold ${CATEGORY_BADGE[item.category]}`}
                                                >
                                                    {item.category}
                                                </span>
                                                <span className="tabular-nums text-xs text-[var(--ink-muted)]">
                                                    Studied{" "}
                                                    <strong className="text-[var(--violet-ink)]">
                                                        {formatShortDurationHuman(
                                                            item.studiedMinutes,
                                                        )}
                                                    </strong>{" "}
                                                    &middot; Taught{" "}
                                                    <strong className="text-[var(--amber-ink)]">
                                                        {formatShortDurationHuman(
                                                            item.taughtMinutes,
                                                        )}
                                                    </strong>
                                                </span>
                                            </div>

                                            <div className="space-y-1.5">
                                                {item.studiedMinutes > 0 && (
                                                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                                                        <div
                                                            className="h-full rounded-full bg-[#A855F7]"
                                                            style={{
                                                                width: `${Math.max(8, studiedPct)}%`,
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                                {item.taughtMinutes > 0 && (
                                                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                                                        <div
                                                            className="h-full rounded-full bg-[#F4A340]"
                                                            style={{
                                                                width: `${Math.max(8, taughtPct)}%`,
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* chronological study & teaching log */}
                    <section className="paper-card overflow-hidden">
                        <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-6 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                                    Chronological Study &amp; Teaching Log
                                </h2>
                                <p className="mt-0.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                    {filteredLogEntries.length} of{" "}
                                    {logEntries.length} recorded sessions
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                                {LOG_FILTERS.map((tab) => {
                                    const isActive = logFilter === tab;
                                    return (
                                        <button
                                            key={tab}
                                            type="button"
                                            onClick={() => setLogFilter(tab)}
                                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                                isActive
                                                    ? "border-[#A855F7] bg-[#A855F7] text-white"
                                                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#A855F7]"
                                            }`}
                                        >
                                            <span>{tab}</span>
                                            <span
                                                className={`rounded-full px-1.5 py-0.5 tabular-nums text-[10px] font-bold leading-none ${
                                                    isActive
                                                        ? "bg-white/25 text-white"
                                                        : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]"
                                                }`}
                                            >
                                                {logCounts[tab]}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {filteredLogEntries.length === 0 ? (
                            <div className="group px-6 py-8 text-center">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                                    <EmptyNotebookIcon className="h-8 w-8" />
                                </div>
                                <p className="mt-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                                    No sessions match this filter
                                </p>
                                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                                    Try switching back to All or explore open
                                    peer sessions in Marketplace.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-[var(--border-subtle)]">
                                {filteredLogEntries.map(
                                    ({
                                        booking,
                                        role,
                                        category,
                                        partnerName,
                                    }) => {
                                        const endTime = getSlotEndTime(
                                            booking.startTime,
                                            booking.durationMinutes,
                                        );

                                        let creditImpactLabel = `-${formatCredits(booking.creditCost)}`;
                                        let creditImpactClass =
                                            "text-[var(--violet-ink)]";
                                        if (role === "Taught") {
                                            if (booking.status === "Completed") {
                                                creditImpactLabel = `+${formatCredits(booking.creditCost)}`;
                                                creditImpactClass =
                                                    "text-[var(--amber-ink)]";
                                            } else if (
                                                booking.status === "Booked"
                                            ) {
                                                creditImpactLabel = `+${formatCredits(booking.creditCost)} on completion`;
                                                creditImpactClass =
                                                    "text-[var(--ink-muted)]";
                                            } else {
                                                creditImpactLabel = "0 credits";
                                                creditImpactClass =
                                                    "text-[var(--ink-muted)]";
                                            }
                                        } else if (
                                            booking.status === "Cancelled"
                                        ) {
                                            creditImpactLabel = "Refunded";
                                            creditImpactClass =
                                                "text-[var(--status-warn)]";
                                        }

                                        return (
                                            <div
                                                key={`${role}-${booking.id}`}
                                                className="flex flex-col gap-4 p-6 transition-colors hover:bg-[var(--bg-elevated)]/35 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="space-y-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span
                                                            className={`rounded-full px-2.5 py-0.5 tabular-nums text-[10px] font-bold ${
                                                                role ===
                                                                "Studied"
                                                                    ? "bg-[#A855F7] text-white"
                                                                    : "bg-[#F4A340] text-[#100D19]"
                                                            }`}
                                                        >
                                                            {role}
                                                        </span>
                                                        {category && (
                                                            <span
                                                                className={`rounded-full border px-2 py-0.5 tabular-nums text-[10px] font-semibold ${CATEGORY_BADGE[category]}`}
                                                            >
                                                                {category}
                                                            </span>
                                                        )}
                                                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 tabular-nums text-[10px] font-bold text-[var(--ink-muted)]">
                                                            {formatDurationHuman(
                                                                booking.durationMinutes,
                                                            )}
                                                        </span>
                                                        <span
                                                            className={`stamp-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE[booking.status]}`}
                                                        >
                                                            {booking.status}
                                                        </span>
                                                    </div>

                                                    <h3 className="font-display text-sm font-bold text-[var(--ink-primary)] sm:text-base">
                                                        {booking.skillTitle}
                                                    </h3>

                                                    <p className="tabular-nums text-xs text-[var(--ink-muted)]">
                                                        with {partnerName}{" "}
                                                        &middot;{" "}
                                                        {formatFriendlyDateTimeRange(
                                                            booking.startTime,
                                                            endTime,
                                                            now,
                                                        )}
                                                    </p>
                                                </div>

                                                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                                                    <span
                                                        className={`font-sans text-sm font-bold tabular-nums ${creditImpactClass}`}
                                                    >
                                                        {creditImpactLabel}
                                                    </span>

                                                    {booking.status ===
                                                        "Booked" && (
                                                        <Link
                                                            to={`/connect/${booking.id}`}
                                                            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--violet-ink)] hover:underline"
                                                        >
                                                            <span>
                                                                Open room
                                                            </span>
                                                            <ArrowRight className="h-3 w-3" />
                                                        </Link>
                                                    )}

                                                    {booking.ratingGiven !==
                                                        null && (
                                                        <span className="inline-flex items-center gap-1 tabular-nums text-xs font-semibold text-[var(--ink-primary)]">
                                                            <Star className="h-3.5 w-3.5 fill-[#F4A340] text-[#F4A340]" />
                                                            {
                                                                booking.ratingGiven
                                                            }
                                                            /5
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    },
                                )}
                            </div>
                        )}
                    </section>
                </>
            ) : (
                /* View B: All Students comparison table (desktop) + stacked cards (mobile) */
                <section className="paper-card overflow-hidden">
                    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-6">
                        <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                            All Students Study &amp; Teaching Breakdown
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            Compare study minutes, teaching contributions, and
                            topics covered across all peer members.
                        </p>
                    </div>

                    {/* desktop table */}
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/35 tabular-nums text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                                    <th className="px-6 py-4">Student</th>
                                    <th className="px-6 py-4">
                                        Time Studied
                                    </th>
                                    <th className="px-6 py-4">Time Taught</th>
                                    <th className="px-6 py-4 text-center">
                                        Completed
                                    </th>
                                    <th className="px-6 py-4">
                                        Topics Studied
                                    </th>
                                    <th className="px-6 py-4 text-right">
                                        Credits
                                    </th>
                                    <th className="px-6 py-4 text-right">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-subtle)]">
                                {allStudentRows.map(
                                    ({
                                        member,
                                        analytics,
                                        balance,
                                        totalStudyMinutes,
                                        completedSessionsTotal,
                                    }) => {
                                        const isActive =
                                            member.id === activeMember.id;
                                        const tone =
                                            AVATAR_TONES[member.id] ??
                                            "bg-[#A855F7] text-white";

                                        return (
                                            <tr
                                                key={member.id}
                                                className={`transition-colors hover:bg-[var(--bg-elevated)]/35 ${
                                                    isActive
                                                        ? "bg-[#A855F7]/8"
                                                        : ""
                                                }`}
                                            >
                                                <td className="px-6 py-5">
                                                    <div className="flex items-center gap-3">
                                                        <span
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${tone}`}
                                                        >
                                                            {getInitials(
                                                                member.name,
                                                            )}
                                                        </span>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                                                    {
                                                                        member.name
                                                                    }
                                                                </span>
                                                                {isActive && (
                                                                    <span className="rounded-full bg-[#A855F7] px-2 py-0.5 tabular-nums text-[10px] font-bold text-white">
                                                                        Active
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-[var(--ink-muted)]">
                                                                {member.major}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-5 tabular-nums text-xs">
                                                    <span className="font-bold text-[var(--violet-ink)]">
                                                        {formatShortDurationHuman(
                                                            totalStudyMinutes,
                                                        )}
                                                    </span>
                                                    {analytics.scheduledStudyMinutes >
                                                        0 && (
                                                        <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                                                            {formatShortDurationHuman(
                                                                analytics.scheduledStudyMinutes,
                                                            )}{" "}
                                                            upcoming
                                                        </p>
                                                    )}
                                                </td>

                                                <td className="px-6 py-5 tabular-nums text-xs font-bold text-[var(--amber-ink)]">
                                                    {formatShortDurationHuman(
                                                        analytics.completedTeachMinutes,
                                                    )}
                                                </td>

                                                <td className="px-6 py-5 text-center tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                                                    {completedSessionsTotal}
                                                </td>

                                                <td className="max-w-xs px-6 py-5">
                                                    {analytics.topicsStudied
                                                        .length === 0 ? (
                                                        <span className="tabular-nums text-xs text-[var(--ink-muted)]">
                                                            No sessions yet
                                                        </span>
                                                    ) : (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {analytics.topicsStudied.map(
                                                                (topic) => (
                                                                    <span
                                                                        key={
                                                                            topic
                                                                        }
                                                                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]"
                                                                    >
                                                                        {topic}
                                                                    </span>
                                                                ),
                                                            )}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="px-6 py-5 text-right tabular-nums text-xs font-bold text-[var(--amber-ink)]">
                                                    {formatCredits(balance)}
                                                </td>

                                                <td className="px-6 py-5 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleSwitchAndInspect(
                                                                member.id,
                                                            )
                                                        }
                                                        className="paper-btn inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#A855F7] hover:text-[var(--violet-ink)]"
                                                    >
                                                        <span>
                                                            {isActive
                                                                ? "Inspect"
                                                                : "Switch"}
                                                        </span>
                                                        <ArrowRight className="h-3 w-3" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    },
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* mobile stacked student cards */}
                    <div className="divide-y divide-[var(--border-subtle)] md:hidden">
                        {allStudentRows.map(
                            ({
                                member,
                                analytics,
                                balance,
                                totalStudyMinutes,
                                completedSessionsTotal,
                            }) => {
                                const isActive = member.id === activeMember.id;
                                const tone =
                                    AVATAR_TONES[member.id] ??
                                    "bg-[#A855F7] text-white";

                                return (
                                    <div
                                        key={member.id}
                                        className={`space-y-3 p-5 ${
                                            isActive ? "bg-[#A855F7]/8" : ""
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${tone}`}
                                                >
                                                    {getInitials(member.name)}
                                                </span>
                                                <div>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                                            {member.name}
                                                        </span>
                                                        {isActive && (
                                                            <span className="rounded-full bg-[#A855F7] px-2 py-0.5 tabular-nums text-[10px] font-bold text-white">
                                                                Active
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-[var(--ink-muted)]">
                                                        {member.major}
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleSwitchAndInspect(
                                                        member.id,
                                                    )
                                                }
                                                className="paper-btn shrink-0 cursor-pointer rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
                                            >
                                                {isActive
                                                    ? "Inspect"
                                                    : "Switch"}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5 tabular-nums text-xs">
                                            <span className="text-[var(--violet-ink)] font-bold">
                                                Studied:{" "}
                                                {formatShortDurationHuman(
                                                    totalStudyMinutes,
                                                )}
                                            </span>
                                            <span className="text-right font-bold text-[var(--amber-ink)]">
                                                Taught:{" "}
                                                {formatShortDurationHuman(
                                                    analytics.completedTeachMinutes,
                                                )}
                                            </span>
                                            <span className="text-[var(--ink-muted)]">
                                                Completed:{" "}
                                                {completedSessionsTotal}
                                            </span>
                                            <span className="text-right font-bold text-[var(--amber-ink)]">
                                                {formatCredits(balance)}
                                            </span>
                                        </div>

                                        {analytics.topicsStudied.length ===
                                        0 ? (
                                            <p className="tabular-nums text-xs text-[var(--ink-muted)]">
                                                Topics: No sessions yet
                                            </p>
                                        ) : (
                                            <div className="flex flex-wrap gap-1.5">
                                                {analytics.topicsStudied.map(
                                                    (topic) => (
                                                        <span
                                                            key={topic}
                                                            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]"
                                                        >
                                                            {topic}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            },
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}
