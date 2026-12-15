import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    HelpCircle,
    LayoutList,
    Lock,
    Star,
    User,
    Video,
    XCircle,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CancelSessionModal } from "../components/cancelSessionModal";
import {
    CoinSparkleIcon,
    EmptyNotebookIcon,
    HourglassRuleIcon,
    NavMarketplaceIcon,
    NavSessionsIcon,
    TicketStampIcon,
} from "../components/cuteIcons";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    getActiveBookingsForLearner,
    getAllBookingsForLearner,
    getBookingById,
    getMemberById,
    getMentorBookingsSorted,
    getOfferAverageRating,
    getOfferById,
    getRefundPreview,
    getSlotEndTime,
} from "../engine/engine";
import {
    MAX_ACTIVE_BOOKINGS,
    type Booking,
    type BookingStatus,
} from "../types";
import {
    formatCredits,
    formatDurationHuman,
    formatFriendlyDateTimeRange,
    formatShortDurationHuman,
} from "../utils/formatters";

type SessionFilter = "All" | BookingStatus;
type SessionsViewMode = "list" | "calendar";

interface CalendarSessionItem {
    booking: Booking;
    role: "learning" | "teaching";
    partnerId: string;
    partnerName: string;
}

interface CalendarDayGroup {
    dayKey: string;
    dayDate: Date;
    headingLabel: string;
    isToday: boolean;
    items: CalendarSessionItem[];
}

interface MiniCalendarCell {
    dayKey: string;
    date: Date;
    dayNumber: number;
    inCurrentMonth: boolean;
}

const WEEKDAY_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const FILTER_TABS: SessionFilter[] = [
    "All",
    "Booked",
    "Completed",
    "Cancelled",
];

const STATUS_BADGE_STYLES: Record<BookingStatus, string> = {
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

function getInitials(name: string): string {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("");
}

function getLocalDayKey(timestamp: number): string {
    const d = new Date(timestamp);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function parseDayKey(dayKey: string): Date {
    const [year, month, day] = dayKey.split("-").map(Number);
    return new Date(year, month, day, 0, 0, 0, 0);
}

function buildMonthGrid(year: number, month: number): MiniCalendarCell[] {
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells: MiniCalendarCell[] = [];
    for (let i = 0; i < totalCells; i += 1) {
        const cellDate = new Date(
            gridStart.getFullYear(),
            gridStart.getMonth(),
            gridStart.getDate() + i,
        );
        cells.push({
            dayKey: getLocalDayKey(cellDate.getTime()),
            date: cellDate,
            dayNumber: cellDate.getDate(),
            inCurrentMonth: cellDate.getMonth() === month,
        });
    }
    return cells;
}

function formatTimeRangeOnly(startTime: number, endTime: number): string {
    const timeFmt = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
    return `${timeFmt.format(startTime)} to ${timeFmt.format(endTime)}`;
}

function formatLiveClockDate(timestamp: number): string {
    return new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(timestamp);
}

function formatLiveClockTime(timestamp: number): string {
    return new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    }).format(timestamp);
}

function formatMonthTitle(year: number, month: number): string {
    return new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
    }).format(new Date(year, month, 1));
}

function formatSelectedDayLabel(dayDate: Date): string {
    return new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "short",
    }).format(dayDate);
}

function formatDayGroupHeading(
    dayDate: Date,
    todayKey: string,
): { label: string; isToday: boolean } {
    const ts = dayDate.getTime();
    if (getLocalDayKey(ts) === todayKey) {
        const shortDate = new Intl.DateTimeFormat("en-GB", {
            day: "numeric",
            month: "short",
        }).format(ts);
        return { label: `Today · ${shortDate}`, isToday: true };
    }
    return {
        label: new Intl.DateTimeFormat("en-GB", {
            weekday: "short",
            day: "numeric",
            month: "short",
        }).format(ts),
        isToday: false,
    };
}

export function SessionsView() {
    const navigate = useNavigate();
    const {
        state,
        now,
        activeMember,
        activeWalletSummary,
        isSubmitting,
        cancelBooking,
        rateBooking,
    } = useSkillSwap();
    const [viewMode, setViewMode] = useState<SessionsViewMode>("list");
    const [filter, setFilter] = useState<SessionFilter>("All");
    const [quotaTipOpen, setQuotaTipOpen] = useState(false);
    const [cancelTarget, setCancelTarget] = useState<{
        bookingId: string;
        memberId: string;
    } | null>(null);
    const [draftRatings, setDraftRatings] = useState<Record<string, number>>(
        {},
    );
    const [expandedCalendarRatingIds, setExpandedCalendarRatingIds] = useState<
        Record<string, boolean>
    >({});
    const [liveClock, setLiveClock] = useState<number>(() => Date.now());
    const [visibleMonth, setVisibleMonth] = useState<{
        year: number;
        month: number;
    }>(() => {
        const d = new Date(Date.now());
        return { year: d.getFullYear(), month: d.getMonth() };
    });
    const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

    // real-time 1-second ticker for live calendar clock
    useEffect(() => {
        const timer = window.setInterval(() => {
            setLiveClock(Date.now());
        }, 1_000);
        return () => window.clearInterval(timer);
    }, []);

    // automatically closes any open cancellation modal when switching demo members
    const cancelTargetBookingId =
        cancelTarget && cancelTarget.memberId === activeMember.id
            ? cancelTarget.bookingId
            : null;

    const allBookings = useMemo(
        () => getAllBookingsForLearner(state, activeMember.id),
        [state, activeMember.id],
    );

    const activeBookingsCount = useMemo(
        () => getActiveBookingsForLearner(state, activeMember.id).length,
        [state, activeMember.id],
    );

    const completedLearnerBookings = useMemo(
        () =>
            allBookings.filter((booking) => booking.status === "Completed"),
        [allBookings],
    );

    const completedLearningMinutes = useMemo(
        () =>
            completedLearnerBookings.reduce(
                (sum, booking) => sum + booking.durationMinutes,
                0,
            ),
        [completedLearnerBookings],
    );

    const statusCounts = useMemo(() => {
        const counts: Record<SessionFilter, number> = {
            All: allBookings.length,
            Booked: 0,
            Completed: 0,
            Cancelled: 0,
        };
        for (const booking of allBookings) {
            counts[booking.status] += 1;
        }
        return counts;
    }, [allBookings]);

    const filteredBookings = useMemo(() => {
        if (filter === "All") {
            return allBookings;
        }
        return allBookings.filter((booking) => booking.status === filter);
    }, [allBookings, filter]);

    // build calendar schedule across all booked and completed sessions for the active member
    const calendarScheduleItems = useMemo<CalendarSessionItem[]>(() => {
        const learningAll = getAllBookingsForLearner(state, activeMember.id);
        const teachingAll = getMentorBookingsSorted(state, activeMember.id);
        const items: CalendarSessionItem[] = [];

        for (const booking of learningAll) {
            if (booking.status === "Cancelled") {
                continue;
            }
            const mentor = getMemberById(state, booking.mentorId);
            items.push({
                booking,
                role: "learning",
                partnerId: booking.mentorId,
                partnerName: mentor?.name ?? "Peer Mentor",
            });
        }

        for (const booking of teachingAll) {
            if (booking.status === "Cancelled") {
                continue;
            }
            const learner = getMemberById(state, booking.learnerId);
            items.push({
                booking,
                role: "teaching",
                partnerId: booking.learnerId,
                partnerName: learner?.name ?? "Peer Learner",
            });
        }

        return items.sort(
            (a, b) => a.booking.startTime - b.booking.startTime,
        );
    }, [state, activeMember.id]);

    // per-day role dot presence for the monthly mini-calendar
    const dayActivityMap = useMemo(() => {
        const map = new Map<
            string,
            { hasLearning: boolean; hasTeaching: boolean }
        >();
        for (const item of calendarScheduleItems) {
            const key = getLocalDayKey(item.booking.startTime);
            const current = map.get(key) ?? {
                hasLearning: false,
                hasTeaching: false,
            };
            if (item.role === "learning") {
                current.hasLearning = true;
            } else {
                current.hasTeaching = true;
            }
            map.set(key, current);
        }
        return map;
    }, [calendarScheduleItems]);

    const todayKey = getLocalDayKey(liveClock);

    const visibleMonthCells = useMemo(
        () => buildMonthGrid(visibleMonth.year, visibleMonth.month),
        [visibleMonth.year, visibleMonth.month],
    );

    const calendarDayGroups = useMemo<CalendarDayGroup[]>(() => {
        const itemsToShow = selectedDayKey
            ? calendarScheduleItems.filter(
                  (item) => getLocalDayKey(item.booking.startTime) === selectedDayKey,
              )
            : calendarScheduleItems;

        const grouped = new Map<string, CalendarSessionItem[]>();
        for (const item of itemsToShow) {
            const key = getLocalDayKey(item.booking.startTime);
            const list = grouped.get(key) ?? [];
            list.push(item);
            grouped.set(key, list);
        }

        const groups: CalendarDayGroup[] = [];
        for (const [dayKey, items] of grouped.entries()) {
            const dayDate = parseDayKey(dayKey);
            const heading = formatDayGroupHeading(dayDate, todayKey);
            groups.push({
                dayKey,
                dayDate,
                headingLabel: heading.label,
                isToday: heading.isToday,
                items: items.sort(
                    (a, b) => a.booking.startTime - b.booking.startTime,
                ),
            });
        }

        return groups.sort(
            (a, b) => a.dayDate.getTime() - b.dayDate.getTime(),
        );
    }, [calendarScheduleItems, selectedDayKey, todayKey]);

    const selectedDayLabel = selectedDayKey
        ? formatSelectedDayLabel(parseDayKey(selectedDayKey))
        : "";

    const cancelModalBooking = cancelTargetBookingId
        ? getBookingById(state, cancelTargetBookingId)
        : undefined;
    const cancelModalMentor = cancelModalBooking
        ? getMemberById(state, cancelModalBooking.mentorId)
        : undefined;

    async function handleConfirmCancel(bookingId: string) {
        const result = await cancelBooking(bookingId);
        if (result.ok) {
            setCancelTarget(null);
        }
    }

    async function handleSubmitRating(bookingId: string) {
        const stars = draftRatings[bookingId] ?? 5;
        const result = await rateBooking(bookingId, stars);
        if (result.ok) {
            setExpandedCalendarRatingIds((prev) => {
                const next = { ...prev };
                delete next[bookingId];
                return next;
            });
        }
    }

    function handleJoinSessionClick(bookingId: string) {
        navigate(`/connect/${bookingId}`);
    }

    function handleShiftMonth(delta: number) {
        setVisibleMonth((prev) => {
            const d = new Date(prev.year, prev.month + delta, 1);
            return { year: d.getFullYear(), month: d.getMonth() };
        });
    }

    function handleJumpToToday() {
        const d = new Date(liveClock);
        setVisibleMonth({ year: d.getFullYear(), month: d.getMonth() });
        setSelectedDayKey(getLocalDayKey(liveClock));
    }

    function handleSelectCalendarCell(cell: MiniCalendarCell) {
        if (!cell.inCurrentMonth) {
            setVisibleMonth({
                year: cell.date.getFullYear(),
                month: cell.date.getMonth(),
            });
        }
        setSelectedDayKey((prev) =>
            prev === cell.dayKey ? null : cell.dayKey,
        );
    }

    return (
        <div className="space-y-8">
            {/* calm product-first header, right-aligned booking quota & view toggle */}
            <section className="paper-card p-6 sm:p-7">
                <div className="flex w-full flex-col gap-6 md:flex-row md:items-start md:justify-between">
                    <div className="group flex max-w-xl items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <NavSessionsIcon className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                                My{" "}
                                <span className="font-editorial italic font-normal text-[#A855F7]">
                                    Sessions
                                </span>
                            </h1>
                            <p className="mt-0.5 text-sm font-medium text-[var(--violet-ink)]">
                                Your learning and mentoring schedule
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                                Track your upcoming sessions, manage
                                cancellations, and review completed lessons.
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-3 md:ml-auto md:items-end">
                        {/* quota pill with accessible hover/focus/click info tooltip */}
                        <div className="relative inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                            <TicketStampIcon className="h-3.5 w-3.5 shrink-0" />
                            <span>
                                {activeBookingsCount} of {MAX_ACTIVE_BOOKINGS}{" "}
                                booking slots used
                            </span>

                            <div className="group/tip relative inline-flex">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setQuotaTipOpen((prev) => !prev)
                                    }
                                    onBlur={() => setQuotaTipOpen(false)}
                                    aria-label="Booking slot limit explanation"
                                    aria-expanded={quotaTipOpen}
                                    className="inline-flex cursor-pointer items-center justify-center rounded-full p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] focus:outline-none"
                                >
                                    <HelpCircle className="h-3.5 w-3.5" />
                                </button>
                                <div
                                    role="tooltip"
                                    className={`absolute top-full left-0 z-40 mt-2 w-64 rounded-xl border border-[var(--card-border)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed font-normal text-[var(--ink-muted)] shadow-xl transition-opacity md:left-auto md:right-0 ${
                                        quotaTipOpen
                                            ? "pointer-events-auto opacity-100"
                                            : "pointer-events-none opacity-0 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100"
                                    }`}
                                >
                                    You can hold up to 3 active bookings at once
                                    so time slots stay fair across all students.
                                </div>
                            </div>
                        </div>

                        {/* segmented view toggle: List View | Calendar View */}
                        <div
                            role="group"
                            aria-label="Sessions display mode"
                            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1"
                        >
                            <button
                                type="button"
                                onClick={() => setViewMode("list")}
                                aria-pressed={viewMode === "list"}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                                    viewMode === "list"
                                        ? "bg-[#A855F7] text-white"
                                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                                }`}
                            >
                                <LayoutList className="h-3.5 w-3.5" />
                                List View
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode("calendar")}
                                aria-pressed={viewMode === "calendar"}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                                    viewMode === "calendar"
                                        ? "bg-[#A855F7] text-white"
                                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                                }`}
                            >
                                <CalendarDays className="h-3.5 w-3.5" />
                                Calendar View
                            </button>
                        </div>
                    </div>
                </div>

                {viewMode === "list" && (
                    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
                        {FILTER_TABS.map((tab) => {
                            const isActive = filter === tab;
                            return (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setFilter(tab)}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                                        isActive
                                            ? "border-[#A855F7] bg-[#A855F7] text-white"
                                            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 text-[var(--ink-primary)] hover:border-[#A855F7]"
                                    }`}
                                >
                                    <span>{tab}</span>
                                    <span
                                        className={`rounded-full px-1.5 py-0.5 tabular-nums text-[10px] font-bold leading-none ${
                                            isActive
                                                ? "bg-white/25 text-white"
                                                : "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                                        }`}
                                    >
                                        {statusCounts[tab]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* main list or calendar display */}
            {viewMode === "calendar" ? (
                <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
                    {/* left column: sticky real-time interactive mini-calendar */}
                    <aside className="paper-card p-5 sm:p-6 lg:sticky lg:top-6">
                        {/* live ticking clock header */}
                        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                            <div>
                                <p className="text-xs font-semibold text-[var(--ink-muted)]">
                                    {formatLiveClockDate(liveClock)}
                                </p>
                                <div className="mt-1 flex items-center gap-2">
                                    <span className="h-2 w-2 rounded-full bg-[#A855F7] animate-pulse" />
                                    <span className="font-display text-lg font-bold tabular-nums text-[var(--ink-primary)]">
                                        {formatLiveClockTime(liveClock)}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleJumpToToday}
                                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-[#A855F7] hover:text-[var(--violet-ink)]"
                            >
                                Today
                            </button>
                        </div>

                        {/* month title & navigation */}
                        <div className="mt-4 flex items-center justify-between gap-2">
                            <h2 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                {formatMonthTitle(
                                    visibleMonth.year,
                                    visibleMonth.month,
                                )}
                            </h2>

                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => handleShiftMonth(-1)}
                                    aria-label="Previous month"
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 text-[var(--ink-primary)] transition-colors hover:border-[#A855F7]"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleShiftMonth(1)}
                                    aria-label="Next month"
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 text-[var(--ink-primary)] transition-colors hover:border-[#A855F7]"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        {/* 7-column weekday headers */}
                        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
                            {WEEKDAY_HEADERS.map((weekday) => (
                                <span
                                    key={weekday}
                                    className="py-1 text-[11px] font-semibold text-[var(--ink-muted)]"
                                >
                                    {weekday}
                                </span>
                            ))}
                        </div>

                        {/* monthly date grid with Learning / Teaching dots */}
                        <div className="mt-1 grid grid-cols-7 gap-1">
                            {visibleMonthCells.map((cell) => {
                                const isTodayCell = cell.dayKey === todayKey;
                                const isSelectedCell =
                                    cell.dayKey === selectedDayKey;
                                const activity = dayActivityMap.get(
                                    cell.dayKey,
                                );

                                return (
                                    <button
                                        key={cell.dayKey}
                                        type="button"
                                        onClick={() =>
                                            handleSelectCalendarCell(cell)
                                        }
                                        aria-pressed={isSelectedCell}
                                        aria-label={formatSelectedDayLabel(
                                            cell.date,
                                        )}
                                        className={`flex h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold tabular-nums transition-all ${
                                            isSelectedCell
                                                ? "bg-[#A855F7] text-white shadow-sm"
                                                : isTodayCell
                                                  ? "border border-[#A855F7] bg-[#A855F7]/12 text-[var(--violet-ink)]"
                                                  : cell.inCurrentMonth
                                                    ? "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                                                    : "text-[var(--ink-muted)] opacity-35 hover:bg-[var(--bg-elevated)]/60"
                                        }`}
                                    >
                                        <span className="leading-none">
                                            {cell.dayNumber}
                                        </span>
                                        <span className="flex h-1.5 items-center gap-0.5">
                                            {activity?.hasLearning && (
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${
                                                        isSelectedCell
                                                            ? "bg-white"
                                                            : "bg-[#A855F7]"
                                                    }`}
                                                />
                                            )}
                                            {activity?.hasTeaching && (
                                                <span className="h-1.5 w-1.5 rounded-full bg-[#F4A340]" />
                                            )}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* All upcoming reset pill */}
                        <div className="mt-4">
                            <button
                                type="button"
                                onClick={() => setSelectedDayKey(null)}
                                aria-pressed={selectedDayKey === null}
                                className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                                    selectedDayKey === null
                                        ? "border-[#A855F7] bg-[#A855F7]/14 text-[var(--violet-ink)]"
                                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 text-[var(--ink-muted)] hover:border-[#A855F7] hover:text-[var(--ink-primary)]"
                                }`}
                            >
                                All upcoming
                            </button>
                        </div>

                        {/* compact footer legend */}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs text-[var(--ink-muted)]">
                            <div className="flex items-center gap-3">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                    <span className="h-2 w-2 rounded-full bg-[#A855F7]" />
                                    Learning
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                    <span className="h-2 w-2 rounded-full bg-[#F4A340]" />
                                    Teaching
                                </span>
                            </div>
                            <span className="tabular-nums font-semibold text-[var(--ink-primary)]">
                                {calendarScheduleItems.length} scheduled
                            </span>
                        </div>
                    </aside>

                    {/* right column: spacious day-grouped session cards */}
                    <div className="space-y-5">
                        {/* schedule filter bar */}
                        <div className="paper-card flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
                            <div className="flex flex-wrap items-center gap-2.5">
                                {selectedDayKey ? (
                                    <>
                                        <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                                            {selectedDayLabel}
                                        </h2>
                                        {selectedDayKey === todayKey && (
                                            <span className="rounded-full bg-[#A855F7]/15 px-2.5 py-0.5 text-xs font-bold text-[var(--violet-ink)]">
                                                Today
                                            </span>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                                            Upcoming Schedule
                                        </h2>
                                        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 tabular-nums text-xs font-semibold text-[var(--ink-muted)]">
                                            {calendarScheduleItems.length}{" "}
                                            {calendarScheduleItems.length === 1
                                                ? "session"
                                                : "sessions"}
                                        </span>
                                    </>
                                )}
                            </div>

                            {selectedDayKey && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedDayKey(null)}
                                    className="cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3.5 py-1.5 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-[#A855F7] hover:text-[var(--violet-ink)]"
                                >
                                    Show all upcoming
                                </button>
                            )}
                        </div>

                        {calendarDayGroups.length === 0 ? (
                            <div className="group paper-card px-6 py-10 text-center">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                                    <EmptyNotebookIcon className="h-8 w-8" />
                                </div>
                                <h3 className="mt-3.5 font-display text-base font-bold text-[var(--ink-primary)]">
                                    {selectedDayKey
                                        ? `No sessions scheduled for ${selectedDayLabel}`
                                        : "No sessions scheduled yet"}
                                </h3>
                                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                                    {selectedDayKey
                                        ? "Pick another highlighted date on the mini-calendar or view your full schedule."
                                        : "Book a peer session in Marketplace or publish open slots on Mentor Desk."}
                                </p>
                                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                                    {selectedDayKey ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedDayKey(null)
                                            }
                                            className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110"
                                        >
                                            Show all upcoming
                                        </button>
                                    ) : (
                                        <Link
                                            to="/"
                                            className="group paper-btn inline-flex items-center gap-2 rounded-xl bg-[#A855F7] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110"
                                        >
                                            <NavMarketplaceIcon className="h-4 w-4" />
                                            Browse Marketplace
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {calendarDayGroups.map((group) => (
                                    <div
                                        key={group.dayKey}
                                        className="space-y-3.5"
                                    >
                                        {!selectedDayKey && (
                                            <div className="flex items-center gap-3 px-1">
                                                <h3
                                                    className={`font-display text-sm font-bold sm:text-base ${
                                                        group.isToday
                                                            ? "text-[var(--violet-ink)]"
                                                            : "text-[var(--ink-primary)]"
                                                    }`}
                                                >
                                                    {group.headingLabel}
                                                </h3>
                                                <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                                            </div>
                                        )}

                                        <div className="space-y-4">
                                            {group.items.map(
                                                ({
                                                    booking,
                                                    role,
                                                    partnerId,
                                                    partnerName,
                                                }) => {
                                                    const endTime =
                                                        getSlotEndTime(
                                                            booking.startTime,
                                                            booking.durationMinutes,
                                                        );
                                                    const isLearning =
                                                        role === "learning";
                                                    const avatarTone =
                                                        AVATAR_TONES[
                                                            partnerId
                                                        ] ??
                                                        "bg-[#A855F7] text-white";
                                                    const refundPreview =
                                                        getRefundPreview(
                                                            booking,
                                                            now,
                                                        );
                                                    const selectedStars =
                                                        draftRatings[
                                                            booking.id
                                                        ] ?? 5;
                                                    const isRatingOpen = Boolean(
                                                        expandedCalendarRatingIds[
                                                            booking.id
                                                        ],
                                                    );

                                                    return (
                                                        <article
                                                            key={`${role}-${booking.id}`}
                                                            className="paper-card p-5 sm:p-6"
                                                        >
                                                            {/* top metadata row */}
                                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span
                                                                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                                                                            isLearning
                                                                                ? "bg-[#A855F7] text-white"
                                                                                : "bg-[#F4A340] text-[#100D19]"
                                                                        }`}
                                                                    >
                                                                        {isLearning
                                                                            ? "Learning"
                                                                            : "Teaching"}
                                                                    </span>
                                                                    <span
                                                                        className={`stamp-badge rounded-full px-3 py-1 text-xs font-bold ${STATUS_BADGE_STYLES[booking.status]}`}
                                                                    >
                                                                        {
                                                                            booking.status
                                                                        }
                                                                    </span>
                                                                </div>

                                                                <span className="whitespace-nowrap tabular-nums text-xs font-semibold text-[var(--ink-muted)] sm:text-sm">
                                                                    {formatTimeRangeOnly(
                                                                        booking.startTime,
                                                                        endTime,
                                                                    )}{" "}
                                                                    &middot;{" "}
                                                                    {
                                                                        booking.durationMinutes
                                                                    }{" "}
                                                                    min
                                                                </span>
                                                            </div>

                                                            {/* main content row */}
                                                            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                                <div className="space-y-2">
                                                                    <h4 className="font-display text-base font-bold leading-snug text-[var(--ink-primary)] sm:text-lg">
                                                                        {
                                                                            booking.skillTitle
                                                                        }
                                                                    </h4>

                                                                    <div className="flex items-center gap-2.5">
                                                                        <span
                                                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold ${avatarTone}`}
                                                                        >
                                                                            {getInitials(
                                                                                partnerName,
                                                                            )}
                                                                        </span>
                                                                        <span className="text-sm font-medium text-[var(--ink-muted)]">
                                                                            with{" "}
                                                                            <span className="text-[var(--ink-primary)]">
                                                                                {
                                                                                    partnerName
                                                                                }
                                                                            </span>
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-[#F4A340]/40 bg-[#F4A340]/12 px-3.5 py-1.5 tabular-nums text-xs font-bold text-[var(--amber-ink)]">
                                                                    <CoinSparkleIcon className="h-3.5 w-3.5" />
                                                                    {formatCredits(
                                                                        booking.creditCost,
                                                                    )}
                                                                </span>
                                                            </div>

                                                            {/* clean action bar */}
                                                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                                                                <p className="text-xs tabular-nums text-[var(--ink-muted)]">
                                                                    Booking #
                                                                    {booking.id}
                                                                    {booking.status ===
                                                                        "Booked" &&
                                                                        isLearning && (
                                                                            <span>
                                                                                {" "}
                                                                                &middot;{" "}
                                                                                {refundPreview.isFullRefund
                                                                                    ? "Full refund if cancelled now"
                                                                                    : "Half refund if cancelled now"}
                                                                            </span>
                                                                        )}
                                                                </p>

                                                                <div className="flex flex-wrap items-center gap-3">
                                                                    {booking.status ===
                                                                        "Booked" && (
                                                                        <>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    handleJoinSessionClick(
                                                                                        booking.id,
                                                                                    )
                                                                                }
                                                                                className="paper-btn inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                                                                            >
                                                                                <Video className="h-3.5 w-3.5" />
                                                                                Join
                                                                                session
                                                                            </button>

                                                                            {isLearning ? (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        setCancelTarget(
                                                                                            {
                                                                                                bookingId:
                                                                                                    booking.id,
                                                                                                memberId:
                                                                                                    activeMember.id,
                                                                                            },
                                                                                        )
                                                                                    }
                                                                                    className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--status-err)]/12 px-4 py-2 text-xs font-bold text-[var(--status-err)] hover:bg-[var(--status-err)] hover:text-white"
                                                                                >
                                                                                    <XCircle className="h-3.5 w-3.5" />
                                                                                    Cancel
                                                                                    Session
                                                                                </button>
                                                                            ) : (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        navigate(
                                                                                            "/mentor-desk",
                                                                                        )
                                                                                    }
                                                                                    className="paper-btn cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-[#F4A340]"
                                                                                >
                                                                                    Open
                                                                                    Mentor
                                                                                    Desk
                                                                                </button>
                                                                            )}
                                                                        </>
                                                                    )}

                                                                    {booking.status ===
                                                                        "Completed" &&
                                                                        isLearning && (
                                                                            <>
                                                                                {booking.ratingGiven !==
                                                                                null ? (
                                                                                    <span className="stamp-badge inline-flex items-center gap-1.5 rounded-full border-[var(--status-success)]/50 bg-[var(--status-success)]/12 px-3 py-1 tabular-nums text-xs font-bold text-[var(--status-success)]">
                                                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                                                        Rated{" "}
                                                                                        {
                                                                                            booking.ratingGiven
                                                                                        }{" "}
                                                                                        /
                                                                                        5
                                                                                    </span>
                                                                                ) : isRatingOpen ? (
                                                                                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5">
                                                                                        <div
                                                                                            role="group"
                                                                                            aria-label={`Rate ${booking.skillTitle} from 1 to 5 stars`}
                                                                                            className="flex items-center gap-1"
                                                                                        >
                                                                                            {[
                                                                                                1,
                                                                                                2,
                                                                                                3,
                                                                                                4,
                                                                                                5,
                                                                                            ].map(
                                                                                                (
                                                                                                    star,
                                                                                                ) => {
                                                                                                    const filled =
                                                                                                        star <=
                                                                                                        selectedStars;
                                                                                                    return (
                                                                                                        <button
                                                                                                            key={
                                                                                                                star
                                                                                                            }
                                                                                                            type="button"
                                                                                                            onClick={() =>
                                                                                                                setDraftRatings(
                                                                                                                    (
                                                                                                                        prev,
                                                                                                                    ) => ({
                                                                                                                        ...prev,
                                                                                                                        [booking.id]:
                                                                                                                            star,
                                                                                                                    }),
                                                                                                                )
                                                                                                            }
                                                                                                            aria-label={`Rate ${star} out of 5 stars`}
                                                                                                            aria-pressed={
                                                                                                                selectedStars ===
                                                                                                                star
                                                                                                            }
                                                                                                            className="cursor-pointer rounded-md p-0.5 transition-transform hover:scale-115"
                                                                                                        >
                                                                                                            <Star
                                                                                                                className={`h-4 w-4 ${
                                                                                                                    filled
                                                                                                                        ? "fill-[#F4A340] text-[#F4A340]"
                                                                                                                        : "text-[var(--ink-muted)]/35"
                                                                                                                }`}
                                                                                                            />
                                                                                                        </button>
                                                                                                    );
                                                                                                },
                                                                                            )}
                                                                                        </div>
                                                                                        <button
                                                                                            type="button"
                                                                                            disabled={
                                                                                                isSubmitting
                                                                                            }
                                                                                            onClick={() =>
                                                                                                handleSubmitRating(
                                                                                                    booking.id,
                                                                                                )
                                                                                            }
                                                                                            className="paper-btn cursor-pointer rounded-lg bg-[#A855F7] px-3 py-1 text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                                                                                        >
                                                                                            {isSubmitting
                                                                                                ? "Saving..."
                                                                                                : "Submit"}
                                                                                        </button>
                                                                                    </div>
                                                                                ) : (
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() =>
                                                                                            setExpandedCalendarRatingIds(
                                                                                                (
                                                                                                    prev,
                                                                                                ) => ({
                                                                                                    ...prev,
                                                                                                    [booking.id]:
                                                                                                        true,
                                                                                                }),
                                                                                            )
                                                                                        }
                                                                                        className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F4A340]/50 bg-[#F4A340]/14 px-4 py-2 text-xs font-bold text-[var(--amber-ink)] hover:bg-[#F4A340]/22"
                                                                                    >
                                                                                        <Star className="h-3.5 w-3.5 fill-[#F4A340] text-[#F4A340]" />
                                                                                        Rate
                                                                                        session
                                                                                    </button>
                                                                                )}
                                                                            </>
                                                                        )}
                                                                </div>
                                                            </div>
                                                        </article>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            ) : filteredBookings.length === 0 ? (
                /* compact empty state (20-25% shorter) */
                <section className="group paper-card px-6 py-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        <EmptyNotebookIcon className="h-8 w-8" />
                    </div>
                    <h2 className="mt-3 font-display text-base font-bold text-[var(--ink-primary)]">
                        {allBookings.length === 0
                            ? "No booked sessions yet"
                            : `No ${filter.toLowerCase()} sessions`}
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-muted)]">
                        {allBookings.length === 0
                            ? "Explore the Marketplace to reserve your first peer skill session."
                            : "Try switching back to All to inspect every session in your history."}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                        {allBookings.length > 0 && filter !== "All" && (
                            <button
                                type="button"
                                onClick={() => setFilter("All")}
                                className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)]"
                            >
                                Show All Sessions
                            </button>
                        )}
                        <Link
                            to="/"
                            className="group paper-btn inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                        >
                            <NavMarketplaceIcon className="h-4 w-4" />
                            Browse Marketplace
                        </Link>
                        <Link
                            to="/leaderboard"
                            className="text-xs font-semibold text-[var(--violet-ink)] hover:underline"
                        >
                            Explore available mentors
                        </Link>
                    </div>
                </section>
            ) : (
                <section className="space-y-5">
                    {filteredBookings.map((booking) => {
                        const mentor = getMemberById(state, booking.mentorId);
                        const offer = getOfferById(state, booking.offerId);
                        const endTime = getSlotEndTime(
                            booking.startTime,
                            booking.durationMinutes,
                        );
                        const refundPreview = getRefundPreview(booking, now);
                        const selectedStars = draftRatings[booking.id] ?? 5;
                        const offerAverage = offer
                            ? getOfferAverageRating(offer)
                            : 0;

                        return (
                            <article
                                key={booking.id}
                                className="paper-card p-6 sm:p-7"
                            >
                                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span
                                                className={`stamp-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${STATUS_BADGE_STYLES[booking.status]}`}
                                            >
                                                {booking.status}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4A340]/40 bg-[#F4A340]/12 px-3 py-1 tabular-nums text-xs font-bold text-[var(--amber-ink)]">
                                                <CoinSparkleIcon className="h-3.5 w-3.5" />
                                                {formatCredits(
                                                    booking.creditCost,
                                                )}
                                            </span>
                                        </div>

                                        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                                            {booking.skillTitle}
                                        </h2>

                                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--ink-muted)] sm:text-sm">
                                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                                                <User className="h-3.5 w-3.5 text-[var(--violet-ink)]" />
                                                Mentor:{" "}
                                                {mentor?.name ?? "Peer Mentor"}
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

                                    {/* action area by booking status */}
                                    <div className="flex flex-col items-start gap-3.5 border-t border-[var(--border-subtle)] pt-4 lg:items-end lg:border-t-0 lg:pt-0">
                                        {booking.status === "Booked" && (
                                            <>
                                                <span
                                                    className={`stamp-badge inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                                                        refundPreview.isFullRefund
                                                            ? "border-[var(--status-success)]/50 bg-[var(--status-success)]/12 text-[var(--status-success)]"
                                                            : "border-[var(--status-warn)]/50 bg-[var(--status-warn)]/12 text-[var(--status-warn)]"
                                                    }`}
                                                >
                                                    {refundPreview.isFullRefund
                                                        ? `Full refund if cancelled now (${formatCredits(refundPreview.refundAmount)} back)`
                                                        : `Half refund if cancelled now (${formatCredits(refundPreview.refundAmount)} back)`}
                                                </span>

                                                <div className="flex flex-wrap items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleJoinSessionClick(
                                                                booking.id,
                                                            )
                                                        }
                                                        className="paper-btn inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#A855F7] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110"
                                                    >
                                                        <Video className="h-3.5 w-3.5" />
                                                        Join session
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setCancelTarget({
                                                                bookingId:
                                                                    booking.id,
                                                                memberId:
                                                                    activeMember.id,
                                                            })
                                                        }
                                                        className="paper-btn inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--status-err)]/12 px-4 py-2.5 text-xs font-bold text-[var(--status-err)] hover:bg-[var(--status-err)] hover:text-white"
                                                    >
                                                        <XCircle className="h-3.5 w-3.5" />
                                                        Cancel Session
                                                    </button>
                                                </div>
                                            </>
                                        )}

                                        {booking.status === "Completed" && (
                                            <div className="flex w-full flex-col gap-2 lg:items-end">
                                                {offer && (
                                                    <span className="tabular-nums text-xs text-[var(--ink-muted)]">
                                                        Offer avg:{" "}
                                                        <strong className="font-bold text-[var(--ink-primary)]">
                                                            {offer.ratings
                                                                .length > 0
                                                                ? `${offerAverage.toFixed(1)} (${offer.ratings.length})`
                                                                : "New"}
                                                        </strong>
                                                    </span>
                                                )}

                                                {booking.ratingGiven ===
                                                null ? (
                                                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-2.5">
                                                        <span className="text-xs font-bold text-[var(--ink-primary)]">
                                                            Rate 1 to 5
                                                        </span>
                                                        <div
                                                            role="group"
                                                            aria-label={`Rate ${booking.skillTitle} from 1 to 5 stars`}
                                                            className="flex items-center gap-1"
                                                        >
                                                            {[1, 2, 3, 4, 5].map(
                                                                (star) => {
                                                                    const filled =
                                                                        star <=
                                                                        selectedStars;
                                                                    return (
                                                                        <button
                                                                            key={
                                                                                star
                                                                            }
                                                                            type="button"
                                                                            onClick={() =>
                                                                                setDraftRatings(
                                                                                    (
                                                                                        prev,
                                                                                    ) => ({
                                                                                        ...prev,
                                                                                        [booking.id]:
                                                                                            star,
                                                                                    }),
                                                                                )
                                                                            }
                                                                            aria-label={`Rate ${star} out of 5 stars`}
                                                                            aria-pressed={
                                                                                selectedStars ===
                                                                                star
                                                                            }
                                                                            className="cursor-pointer rounded-md p-1 transition-transform hover:scale-115"
                                                                        >
                                                                            <Star
                                                                                className={`h-4 w-4 ${
                                                                                    filled
                                                                                        ? "fill-[#F4A340] text-[#F4A340]"
                                                                                        : "text-[var(--ink-muted)]/35"
                                                                                }`}
                                                                            />
                                                                        </button>
                                                                    );
                                                                },
                                                            )}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isSubmitting
                                                            }
                                                            onClick={() =>
                                                                handleSubmitRating(
                                                                    booking.id,
                                                                )
                                                            }
                                                            className="paper-btn cursor-pointer rounded-lg bg-[#A855F7] px-3 py-1.5 text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                                                        >
                                                            {isSubmitting
                                                                ? "Saving..."
                                                                : "Submit Rating"}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-start gap-1 lg:items-end">
                                                        <span className="stamp-badge inline-flex items-center gap-1.5 rounded-full border-[var(--status-success)]/50 bg-[var(--status-success)]/12 px-3 py-1 text-xs font-bold text-[var(--status-success)]">
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                            Rated{" "}
                                                            {
                                                                booking.ratingGiven
                                                            }{" "}
                                                            of 5 stars
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                                                            <Lock className="h-3 w-3" />
                                                            Already rated: one
                                                            rating per completed
                                                            session
                                                        </span>
                                                    </div>
                                                )}

                                                <span className="text-[11px] text-[var(--ink-muted)]">
                                                    Completed sessions cannot be
                                                    cancelled
                                                </span>
                                            </div>
                                        )}

                                        {booking.status === "Cancelled" && (
                                            <span className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                                                Slot released &bull; Refund
                                                recorded in Credit Wallet
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </section>
            )}

            {/* Your learning activity section: always visible and helpful when empty */}
            <section className="paper-card p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                        Your learning activity
                    </h2>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 tabular-nums text-[11px] font-medium text-[var(--ink-muted)]">
                        This month
                    </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#A855F7]/35 bg-[#A855F7]/10 p-5">
                        <p className="tabular-nums text-2xl font-bold text-[var(--violet-ink)]">
                            {completedLearnerBookings.length}
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-[var(--ink-muted)]">
                            Sessions completed
                        </p>
                    </div>

                    <div className="rounded-xl border border-[#38BDF8]/35 bg-[#38BDF8]/10 p-5">
                        <p className="tabular-nums text-2xl font-bold text-[var(--status-sky)]">
                            {formatShortDurationHuman(completedLearningMinutes)}
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-[var(--ink-muted)]">
                            Learning time
                        </p>
                    </div>

                    <div className="rounded-xl border border-[#F4A340]/40 bg-[#F4A340]/12 p-5">
                        <p className="tabular-nums text-2xl font-bold text-[var(--amber-ink)]">
                            {formatCredits(activeWalletSummary.currentBalance)}
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-[var(--ink-muted)]">
                            Credits left
                        </p>
                    </div>
                </div>

                {allBookings.length === 0 && (
                    <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-4 sm:flex-row sm:items-center sm:p-5">
                        <div>
                            <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                Start your first session
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                                Find someone who can teach you something new.
                                Your first 10 credits are ready to use.
                            </p>
                        </div>

                        <Link
                            to="/"
                            className="paper-btn shrink-0 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                        >
                            Discover skills and mentors
                        </Link>
                    </div>
                )}
            </section>

            {cancelModalBooking && (
                <CancelSessionModal
                    booking={cancelModalBooking}
                    mentorName={cancelModalMentor?.name ?? "Peer Mentor"}
                    now={now}
                    isSubmitting={isSubmitting}
                    onConfirm={handleConfirmCancel}
                    onClose={() => setCancelTarget(null)}
                />
            )}
        </div>
    );
}
