import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ComponentType,
    type FormEvent,
    type ReactNode,
} from "react";
import {
    Check,
    ChevronRight,
    ChevronsUpDown,
    HelpCircle,
    PanelLeftClose,
    PanelLeftOpen,
    Search,
    X,
} from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    getActiveBookingsForLearner,
    getMemberBalance,
    getMemberById,
    getMentorBookingsSorted,
} from "../engine/engine";
import { markWelcomed } from "../engine/onboarding";
import { useMagnetic } from "../hooks/useMagnetic";
import { MAX_ACTIVE_BOOKINGS, type SkillOffer } from "../types";
import { formatCredits } from "../utils/formatters";
import {
    NavBlogsIcon,
    NavHistoryIcon,
    NavLeaderboardIcon,
    NavMarketplaceIcon,
    NavMentorIcon,
    NavSessionsIcon,
    NavWalletIcon,
    ResetLoopIcon,
    SkillSwapLogo,
} from "./cuteIcons";

interface SidebarProps {
    mobileOpen: boolean;
    onCloseMobile: () => void;
    collapsed: boolean;
    onToggleCollapse: () => void;
    onExpandSidebar: () => void;
    onOpenTutorial: () => void;
}

interface NavGroupItem {
    to: string;
    label: string;
    end?: boolean;
    badge?: string | null;
    Icon: ComponentType<{ className?: string }>;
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

function MagneticNavLink({
    to,
    end,
    title,
    onClick,
    className,
    children,
}: {
    to: string;
    end?: boolean;
    title?: string;
    onClick?: () => void;
    className: (props: { isActive: boolean }) => string;
    children:
        | ReactNode
        | ((props: { isActive: boolean }) => ReactNode);
}) {
    const ref = useMagnetic<HTMLAnchorElement>(0.18);
    return (
        <NavLink
            ref={ref}
            to={to}
            end={end}
            title={title}
            onClick={onClick}
            className={className}
        >
            {children}
        </NavLink>
    );
}

export function Sidebar({
    mobileOpen,
    onCloseMobile,
    collapsed,
    onToggleCollapse,
    onExpandSidebar,
    onOpenTutorial,
}: SidebarProps) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const {
        state,
        activeMember,
        activeBalance,
        isSubmitting,
        switchMember,
        resetDemo,
    } = useSkillSwap();

    const [searchText, setSearchText] = useState("");
    const [searchFocused, setSearchFocused] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [dockContext, setDockContext] = useState<{
        pathname: string;
        memberId: string;
    } | null>(null);
    const [confirmingReset, setConfirmingReset] = useState(false);

    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchBoxRef = useRef<HTMLDivElement>(null);
    const dockRef = useRef<HTMLDivElement>(null);
    const brandRef = useMagnetic<HTMLAnchorElement>(0.16);

    const isDockOpen =
        dockContext !== null &&
        dockContext.pathname === pathname &&
        dockContext.memberId === activeMember.id;

    const activeBookingsCount = useMemo(
        () => getActiveBookingsForLearner(state, activeMember.id).length,
        [state, activeMember.id],
    );

    const incomingMentorBookedCount = useMemo(
        () =>
            getMentorBookingsSorted(state, activeMember.id).filter(
                (booking) => booking.status === "Booked",
            ).length,
        [state, activeMember.id],
    );

    const searchSuggestions = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        if (!q) {
            return [];
        }
        return state.offers
            .filter((offer) => {
                const mentor = getMemberById(state, offer.mentorId);
                return (
                    offer.title.toLowerCase().includes(q) ||
                    offer.category.toLowerCase().includes(q) ||
                    (mentor?.name.toLowerCase().includes(q) ?? false)
                );
            })
            .slice(0, 5);
    }, [state, searchText]);

    // keyboard Cmd+K / Ctrl+K shortcut focuses sidebar search
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                if (collapsed) {
                    onExpandSidebar();
                }
                window.setTimeout(() => {
                    searchInputRef.current?.focus();
                    setSearchFocused(true);
                }, 40);
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [collapsed, onExpandSidebar]);

    // close search dropdown on outside mousedown so clicks inside never get cancelled by blur
    useEffect(() => {
        function handleMouseDown(event: MouseEvent) {
            const target = event.target as Node;
            if (
                searchBoxRef.current &&
                !searchBoxRef.current.contains(target)
            ) {
                setSearchFocused(false);
                setHighlightedIndex(-1);
            }
            if (dockRef.current && !dockRef.current.contains(target)) {
                setDockContext(null);
                setConfirmingReset(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setSearchFocused(false);
                setHighlightedIndex(-1);
                setDockContext(null);
                setConfirmingReset(false);
            }
        }

        document.addEventListener("mousedown", handleMouseDown);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleMouseDown);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        markWelcomed();
        const q = searchText.trim();
        setSearchText("");
        setSearchFocused(false);
        setHighlightedIndex(-1);
        onCloseMobile();
        navigate(q ? `/?q=${encodeURIComponent(q)}` : "/");
    }

    function handleSelectSuggestion(offer: SkillOffer) {
        markWelcomed();
        setSearchText("");
        setSearchFocused(false);
        setHighlightedIndex(-1);
        onCloseMobile();
        navigate(`/?overview=${encodeURIComponent(offer.id)}`);
    }

    function handleSearchInputKeyDown(
        event: React.KeyboardEvent<HTMLInputElement>,
    ) {
        if (searchSuggestions.length === 0) {
            return;
        }
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setSearchFocused(true);
            setHighlightedIndex((prev) =>
                prev < searchSuggestions.length - 1 ? prev + 1 : 0,
            );
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setSearchFocused(true);
            setHighlightedIndex((prev) =>
                prev > 0 ? prev - 1 : searchSuggestions.length - 1,
            );
        } else if (
            event.key === "Enter" &&
            searchFocused &&
            highlightedIndex >= 0 &&
            highlightedIndex < searchSuggestions.length
        ) {
            event.preventDefault();
            handleSelectSuggestion(searchSuggestions[highlightedIndex]);
        }
    }

    async function handleConfirmReset() {
        await resetDemo();
        setConfirmingReset(false);
        setDockContext(null);
    }

    const navGroups: { heading: string; items: NavGroupItem[] }[] = [
        {
            heading: "Explore",
            items: [
                {
                    to: "/",
                    label: "Marketplace",
                    end: true,
                    Icon: NavMarketplaceIcon,
                },
                {
                    to: "/leaderboard",
                    label: "Leaderboard",
                    Icon: NavLeaderboardIcon,
                },
            ],
        },
        {
            heading: "Studio",
            items: [
                {
                    to: "/sessions",
                    label: "My Sessions",
                    badge:
                        activeBookingsCount > 0
                            ? `${activeBookingsCount}/${MAX_ACTIVE_BOOKINGS}`
                            : null,
                    Icon: NavSessionsIcon,
                },
                {
                    to: "/mentor-desk",
                    label: "Teach (Mentor Desk)",
                    badge:
                        incomingMentorBookedCount > 0
                            ? String(incomingMentorBookedCount)
                            : null,
                    Icon: NavMentorIcon,
                },
                {
                    to: "/wallet",
                    label: "Credit Wallet",
                    badge: formatCredits(activeBalance),
                    Icon: NavWalletIcon,
                },
            ],
        },
        {
            heading: "Insights",
            items: [
                {
                    to: "/blogs",
                    label: "Course Blogs",
                    Icon: NavBlogsIcon,
                },
                {
                    to: "/history",
                    label: "Study History",
                    Icon: NavHistoryIcon,
                },
            ],
        },
    ];

    const quotaPercent = Math.min(
        100,
        Math.round((activeBookingsCount / MAX_ACTIVE_BOOKINGS) * 100),
    );

    const activeAvatarTone =
        AVATAR_TONES[activeMember.id] ?? "bg-[#A855F7] text-white";

    const sidebarInner = (
        <div className="flex h-full flex-col bg-[var(--bg-surface)] text-[var(--ink-primary)]">
            {/* top brand + collapse row */}
            <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3.5">
                <Link
                    ref={brandRef}
                    to="/welcome"
                    onClick={onCloseMobile}
                    className={`group flex items-center gap-2.5 overflow-hidden ${
                        collapsed ? "lg:mx-auto" : ""
                    }`}
                    title="SkillSwap Welcome"
                >
                    <SkillSwapLogo className="h-7 w-7 shrink-0" />
                    <span
                        className={`font-display text-base font-extrabold tracking-tight text-[var(--ink-primary)] ${
                            collapsed ? "lg:hidden" : ""
                        }`}
                    >
                        SkillSwap
                    </span>
                </Link>

                {!collapsed && (
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        aria-label="Collapse sidebar"
                        title="Collapse sidebar"
                        className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--ink-muted)] transition-colors hover:border-[#A855F7] hover:text-[var(--ink-primary)] lg:inline-flex"
                    >
                        <PanelLeftClose className="h-3.5 w-3.5" />
                    </button>
                )}

                <button
                    type="button"
                    onClick={onCloseMobile}
                    aria-label="Close navigation drawer"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--ink-primary)] lg:hidden"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            {/* quick search bar (or single search icon when collapsed) */}
            {collapsed ? (
                <div className="hidden justify-center border-b border-[var(--border-subtle)] py-2.5 lg:flex">
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        aria-label="Expand sidebar"
                        title="Expand sidebar"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--ink-primary)] hover:border-[#A855F7]"
                    >
                        <PanelLeftOpen className="h-4 w-4" />
                    </button>
                </div>
            ) : (
                <div
                    ref={searchBoxRef}
                    className="relative border-b border-[var(--border-subtle)] px-3 py-3"
                >
                    <form onSubmit={handleSearchSubmit} className="relative">
                        <label
                            htmlFor="sidebar-quick-search"
                            className="sr-only"
                        >
                            Quick topic search
                        </label>
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                        <input
                            ref={searchInputRef}
                            id="sidebar-quick-search"
                            type="text"
                            value={searchText}
                            onFocus={() => setSearchFocused(true)}
                            onKeyDown={handleSearchInputKeyDown}
                            onChange={(event) => {
                                setSearchText(event.target.value);
                                setSearchFocused(true);
                                setHighlightedIndex(-1);
                            }}
                            placeholder="Search skills..."
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 py-1.5 pr-10 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                        />
                        <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans tabular-nums text-[10px] font-medium text-[var(--ink-muted)]">
                            ⌘K
                        </span>
                    </form>

                    {searchFocused && searchSuggestions.length > 0 && (
                        <div
                            role="listbox"
                            aria-label="Course search suggestions"
                            className="modal-blur-pop absolute right-3 left-3 z-40 mt-1.5 overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--bg-surface)] shadow-xl"
                        >
                            {searchSuggestions.map((offer, index) => {
                                const isHighlighted = index === highlightedIndex;
                                return (
                                    <button
                                        key={offer.id}
                                        type="button"
                                        role="option"
                                        aria-selected={isHighlighted}
                                        onMouseDown={(event) =>
                                            event.preventDefault()
                                        }
                                        onMouseEnter={() =>
                                            setHighlightedIndex(index)
                                        }
                                        onClick={() =>
                                            handleSelectSuggestion(offer)
                                        }
                                        className={`flex w-full cursor-pointer items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-2 text-left text-xs last:border-b-0 ${
                                            isHighlighted
                                                ? "bg-[#A855F7]/14"
                                                : "hover:bg-[var(--bg-elevated)]"
                                        }`}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-[var(--ink-primary)]">
                                                {offer.title}
                                            </p>
                                            <p className="font-sans tabular-nums text-[10px] text-[var(--ink-muted)]">
                                                {offer.category}
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 font-sans tabular-nums text-[10px] font-semibold text-[var(--amber-ink)]">
                                            {formatCredits(offer.creditCost)}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* single clean vertical navigation column */}
            <nav
                aria-label="Main navigation"
                className="flex-1 space-y-6 overflow-y-auto px-2.5 py-5"
            >
                {navGroups.map((group) => (
                    <div key={group.heading}>
                        {!collapsed && (
                            <p className="px-2.5 text-[11px] font-semibold tracking-wide text-[var(--ink-muted)]">
                                {group.heading}
                            </p>
                        )}
                        <div className="mt-1.5 space-y-1">
                            {group.items.map(
                                ({ to, label, end, badge, Icon }) => (
                                    <MagneticNavLink
                                        key={to}
                                        to={to}
                                        end={end}
                                        title={label}
                                        onClick={onCloseMobile}
                                        className={({ isActive }) =>
                                            `group flex items-center justify-between gap-2 rounded-r-xl rounded-l-md py-2 text-xs transition-colors ${
                                                collapsed
                                                    ? "justify-center px-2"
                                                    : "px-2.5"
                                            } ${
                                                isActive
                                                    ? "border-l-[3px] border-[#A855F7] bg-[#A855F7]/12 font-semibold text-[#A855F7]"
                                                    : "border-l-[3px] border-transparent font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]/75"
                                            }`
                                        }
                                    >
                                        <span
                                            className={`flex items-center gap-2.5 ${
                                                collapsed ? "" : "min-w-0"
                                            }`}
                                        >
                                            <Icon className="h-4.5 w-4.5 shrink-0" />
                                            {!collapsed && (
                                                <span className="truncate">
                                                    {label}
                                                </span>
                                            )}
                                        </span>
                                        {!collapsed && badge && (
                                            <span className="shrink-0 rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 tabular-nums text-[10px] font-semibold text-[var(--ink-muted)]">
                                                {badge}
                                            </span>
                                        )}
                                    </MagneticNavLink>
                                ),
                            )}
                        </div>
                    </div>
                ))}

                {/* quick tour replay trigger */}
                <div>
                    <button
                        type="button"
                        title="Quick 30s Tour"
                        onClick={() => {
                            onCloseMobile();
                            onOpenTutorial();
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border-l-[3px] border-transparent py-2 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)]/75 hover:text-[var(--ink-primary)] ${
                            collapsed ? "justify-center px-2" : "px-2.5"
                        }`}
                    >
                        <HelpCircle className="h-4.5 w-4.5 shrink-0 text-[#F4A340]" />
                        {!collapsed && (
                            <span className="truncate">Quick 30s Tour</span>
                        )}
                    </button>
                </div>
            </nav>

            {/* compact bottom booking slots card */}
            {!collapsed && (
                <div className="border-t border-[var(--border-subtle)] px-3 pt-3 pb-2">
                    <Link
                        to="/wallet"
                        onClick={onCloseMobile}
                        className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-2.5 transition-colors hover:border-[#A855F7]/50"
                    >
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[var(--ink-primary)]">
                                {activeBookingsCount} of {MAX_ACTIVE_BOOKINGS}{" "}
                                slots
                            </span>
                            <span className="tabular-nums font-semibold text-[var(--amber-ink)]">
                                {formatCredits(activeBalance)}
                            </span>
                        </div>
                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#F4A340] transition-all duration-300"
                                style={{ width: `${quotaPercent}%` }}
                            />
                        </div>
                    </Link>
                </div>
            )}

            {/* pinned bottom user profile dock + solid switcher popover */}
            <div
                ref={dockRef}
                className="relative border-t border-[var(--border-subtle)] p-2.5"
            >
                {isDockOpen && (
                    <div
                        role="dialog"
                        aria-label="Demo member switcher and profile"
                        className={`modal-blur-pop absolute bottom-full z-50 mb-2 rounded-xl border border-[var(--card-border)] bg-[var(--bg-surface)] p-4 shadow-2xl ${
                            collapsed ? "left-2 w-72" : "left-2.5 w-64"
                        }`}
                    >
                        <div className="border-b border-[var(--border-subtle)] pb-3">
                            <div className="flex items-center gap-2.5">
                                <span
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${activeAvatarTone}`}
                                >
                                    {getInitials(activeMember.name)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-display text-sm font-bold text-[var(--ink-primary)]">
                                        {activeMember.name}
                                    </p>
                                    <p className="truncate tabular-nums text-[11px] text-[var(--ink-muted)]">
                                        {activeMember.major} &middot;{" "}
                                        {activeMember.year}
                                    </p>
                                </div>
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                                {activeMember.bio}
                            </p>
                        </div>

                        <div className="mt-3">
                            <p className="tabular-nums text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                                Switch Student Profile
                            </p>
                            <div className="mt-1.5 space-y-1">
                                {state.members.map((member) => {
                                    const bal = getMemberBalance(
                                        state,
                                        member.id,
                                    );
                                    const isCurrent =
                                        member.id === activeMember.id;
                                    const tone =
                                        AVATAR_TONES[member.id] ??
                                        "bg-[#A855F7] text-white";

                                    return (
                                        <button
                                            key={member.id}
                                            type="button"
                                            onClick={() => {
                                                switchMember(member.id);
                                                setDockContext(null);
                                                setConfirmingReset(false);
                                            }}
                                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                                                isCurrent
                                                    ? "bg-[#A855F7]/14 font-bold text-[var(--ink-primary)]"
                                                    : "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                                            }`}
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <span
                                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold ${tone}`}
                                                >
                                                    {getInitials(member.name)}
                                                </span>
                                                <span className="truncate">
                                                    {member.name} &middot;{" "}
                                                    {formatCredits(bal)}
                                                </span>
                                            </span>
                                            {isCurrent && (
                                                <Check className="h-3.5 w-3.5 shrink-0 text-[#A855F7]" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                            <Link
                                to="/history"
                                onClick={() => {
                                    setDockContext(null);
                                    onCloseMobile();
                                }}
                                className="inline-flex items-center gap-1 tabular-nums text-[11px] font-semibold text-[var(--violet-ink)] hover:underline"
                            >
                                <span>Study History</span>
                                <ChevronRight className="h-3 w-3" />
                            </Link>

                            {confirmingReset ? (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={isSubmitting}
                                        onClick={handleConfirmReset}
                                        className="cursor-pointer rounded-lg bg-[var(--status-err)] px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-60"
                                    >
                                        {isSubmitting
                                            ? "Resetting..."
                                            : "Confirm?"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setConfirmingReset(false)
                                        }
                                        className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--ink-muted)]"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmingReset(true)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[var(--status-err)]"
                                >
                                    <ResetLoopIcon className="h-3 w-3" />
                                    Reset Demo
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => {
                        setConfirmingReset(false);
                        setDockContext(
                            isDockOpen
                                ? null
                                : { pathname, memberId: activeMember.id },
                        );
                    }}
                    aria-expanded={isDockOpen}
                    aria-label="Open active member profile and switcher"
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2 text-left transition-colors hover:border-[#A855F7] ${
                        collapsed ? "lg:justify-center lg:p-1.5" : ""
                    }`}
                >
                    <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${activeAvatarTone}`}
                    >
                        {getInitials(activeMember.name)}
                    </span>

                    {!collapsed && (
                        <>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-display text-xs font-bold text-[var(--ink-primary)]">
                                    {activeMember.name}
                                </p>
                                <p className="truncate tabular-nums text-[11px] text-[var(--amber-ink)]">
                                    {formatCredits(activeBalance)}
                                </p>
                            </div>
                            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                        </>
                    )}
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* sleek collapsible desktop sidebar */}
            <div
                className={`hidden shrink-0 border-r border-[var(--border-subtle)] lg:sticky lg:top-0 lg:block lg:h-screen transition-[width] duration-200 ${
                    collapsed ? "lg:w-[68px]" : "lg:w-[232px]"
                }`}
            >
                {sidebarInner}
            </div>

            {/* mobile slide-over drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div
                        aria-hidden="true"
                        onClick={onCloseMobile}
                        className="fixed inset-0 bg-[#100D19]/60 backdrop-blur-[2px]"
                    />
                    <div className="relative z-10 h-full w-[min(264px,88vw)] border-r border-[var(--card-border)] shadow-2xl">
                        {sidebarInner}
                    </div>
                </div>
            )}
        </>
    );
}
