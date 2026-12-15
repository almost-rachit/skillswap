import { useMemo } from "react";
import { ArrowRight, Star } from "lucide-react";
import { Link } from "react-router-dom";
import {
    CoinSparkleIcon,
    NavLeaderboardIcon,
    NavMentorIcon,
    TicketStampIcon,
} from "../components/cuteIcons";
import { useSkillSwap } from "../context/skillSwapContext";
import { getTopMentorsLeaderboard } from "../engine/engine";
import { formatCredits } from "../utils/formatters";

const PODIUM_STYLES = [
    {
        rankLabel: "#1 GOLD",
        badgeClass:
            "border-[var(--status-warn)]/55 bg-[var(--status-warn)]/20 text-[var(--status-warn)]",
        cardAccent: "bg-[var(--status-warn)]/8",
    },
    {
        rankLabel: "#2 SILVER",
        badgeClass:
            "border-[var(--accent-secondary)]/50 bg-[var(--accent-secondary)]/12 text-[var(--accent-secondary)]",
        cardAccent: "bg-[var(--accent-secondary)]/6",
    },
    {
        rankLabel: "#3 BRONZE",
        badgeClass:
            "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]",
        cardAccent: "bg-[var(--accent-primary)]/8",
    },
];

export function LeaderboardView() {
    const { state, activeMember } = useSkillSwap();

    const entries = useMemo(() => getTopMentorsLeaderboard(state), [state]);
    const podiumEntries = entries.slice(0, 3);

    return (
        <div className="space-y-8">
            {/* header */}
            <section className="paper-card p-6 sm:p-7">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="group flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <NavLeaderboardIcon className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                                Top{" "}
                                <span className="font-editorial italic font-normal text-[#A855F7]">
                                    Mentors
                                </span>
                            </h1>
                            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                                Ranked by completed sessions taught, then
                                average rating, then credits earned.
                            </p>
                        </div>
                    </div>

                    <span className="stamp-badge inline-flex w-fit items-center gap-1.5 rounded-full border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-bold text-[var(--ink-primary)]">
                        {entries.length} Peer Mentors
                    </span>
                </div>
            </section>

            {/* top 3 podium highlight cards */}
            <section className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
                {podiumEntries.map((entry, index) => {
                    const podium = PODIUM_STYLES[index];
                    const isSelf = entry.mentor.id === activeMember.id;
                    const ratingText =
                        entry.averageRating > 0
                            ? entry.averageRating.toFixed(1)
                            : "New";

                    return (
                        <article
                            key={entry.mentor.id}
                            className={`group paper-card-interactive flex h-full flex-col justify-between p-6 ${podium.cardAccent}`}
                        >
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span
                                        className={`stamp-badge inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${podium.badgeClass}`}
                                    >
                                        {podium.rankLabel}
                                    </span>
                                    {isSelf && (
                                        <span className="stamp-badge rounded-full border-[var(--ink-primary)] bg-[var(--ink-primary)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--bg-surface)]">
                                            You
                                        </span>
                                    )}
                                </div>

                                <h2 className="mt-3 font-display text-lg font-bold text-[var(--ink-primary)]">
                                    {entry.mentor.name}
                                </h2>
                                <p className="text-xs text-[var(--ink-muted)]">
                                    {entry.mentor.major} &bull;{" "}
                                    {entry.mentor.year}
                                </p>
                            </div>

                            <div className="mt-auto space-y-3 border-t border-[var(--border-subtle)] pt-4">
                                <div className="grid grid-cols-2 gap-2 tabular-nums text-xs">
                                    <div className="inline-flex items-center gap-1.5 text-[var(--ink-primary)]">
                                        <TicketStampIcon className="h-4 w-4 shrink-0" />
                                        <span>
                                            {entry.completedSessions} taught
                                        </span>
                                    </div>
                                    <div className="inline-flex items-center justify-end gap-1 font-bold text-[var(--ink-primary)]">
                                        <Star className="h-3.5 w-3.5 fill-[#FFB454] text-[#FFB454]" />
                                        <span>{ratingText}</span>
                                    </div>
                                    <div className="inline-flex items-center gap-1.5 font-bold text-[var(--status-success)]">
                                        <CoinSparkleIcon className="h-4 w-4 shrink-0" />
                                        <span>
                                            +
                                            {formatCredits(
                                                entry.totalCreditsEarned,
                                            )}
                                        </span>
                                    </div>
                                    <div className="inline-flex items-center justify-end gap-1 text-[var(--ink-muted)]">
                                        <NavMentorIcon className="h-4 w-4 shrink-0" />
                                        <span>
                                            {entry.activeOffersCount} offers
                                        </span>
                                    </div>
                                </div>

                                <Link
                                    to={`/?mentor=${encodeURIComponent(entry.mentor.name)}`}
                                    className="paper-btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                                >
                                    <span>View Offers</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </article>
                    );
                })}
            </section>

            {/* complete standings: desktop table + mobile cards */}
            <section className="paper-card overflow-hidden">
                <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-5 py-4">
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                        Full Peer Standings
                    </h2>
                    <p className="text-xs text-[var(--ink-muted)]">
                        Click View Offers to jump straight to that mentor&apos;s
                        listings in Marketplace.
                    </p>
                </div>

                {/* desktop table */}
                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 tabular-nums text-[11px] font-bold text-[var(--ink-muted)] uppercase">
                                <th className="px-6 py-4">Rank</th>
                                <th className="px-6 py-4">Mentor</th>
                                <th className="px-6 py-4 text-center">
                                    Completed Taught
                                </th>
                                <th className="px-6 py-4 text-center">
                                    Avg Rating
                                </th>
                                <th className="px-6 py-4 text-center">
                                    Credits Earned
                                </th>
                                <th className="px-6 py-4 text-center">
                                    Offers
                                </th>
                                <th className="px-6 py-4 text-right">
                                    Action
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                            {entries.map((entry, index) => {
                                const isSelf =
                                    entry.mentor.id === activeMember.id;
                                const ratingText =
                                    entry.averageRating > 0
                                        ? entry.averageRating.toFixed(1)
                                        : "New";

                                return (
                                    <tr
                                        key={entry.mentor.id}
                                        className={`transition-colors hover:bg-[var(--bg-elevated)]/40 ${
                                            isSelf
                                                ? "bg-[var(--accent-primary)]/8"
                                                : ""
                                        }`}
                                    >
                                        <td className="px-6 py-5 tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                                            #{index + 1}
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                                    {entry.mentor.name}
                                                </span>
                                                {isSelf && (
                                                    <span className="stamp-badge rounded-full border-[var(--ink-primary)] bg-[var(--ink-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--bg-surface)]">
                                                        You
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-[var(--ink-muted)]">
                                                {entry.mentor.major} &bull;{" "}
                                                {entry.mentor.year}
                                            </p>
                                        </td>
                                        <td className="px-6 py-5 text-center tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                                            {entry.completedSessions}
                                        </td>
                                        <td className="px-6 py-5 text-center tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                                            <span className="inline-flex items-center gap-1">
                                                <Star className="h-3.5 w-3.5 fill-[#FFB454] text-[#FFB454]" />
                                                {ratingText}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 text-center tabular-nums text-xs font-bold text-[var(--status-success)]">
                                            +
                                            {formatCredits(
                                                entry.totalCreditsEarned,
                                            )}
                                        </td>
                                        <td className="px-6 py-5 text-center tabular-nums text-xs font-semibold text-[var(--ink-primary)]">
                                            {entry.activeOffersCount}
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <Link
                                                to={`/?mentor=${encodeURIComponent(entry.mentor.name)}`}
                                                className="paper-btn inline-flex items-center gap-1 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                                            >
                                                <span>View Offers</span>
                                                <ArrowRight className="h-3 w-3" />
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* mobile stacked cards */}
                <div className="divide-y divide-[var(--border-subtle)] md:hidden">
                    {entries.map((entry, index) => {
                        const isSelf = entry.mentor.id === activeMember.id;
                        const ratingText =
                            entry.averageRating > 0
                                ? entry.averageRating.toFixed(1)
                                : "New";

                        return (
                            <div
                                key={entry.mentor.id}
                                className={`space-y-3 p-4 ${
                                    isSelf
                                        ? "bg-[var(--accent-primary)]/8"
                                        : ""
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="stamp-badge rounded-full border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink-primary)]">
                                                #{index + 1}
                                            </span>
                                            <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                                {entry.mentor.name}
                                            </span>
                                            {isSelf && (
                                                <span className="stamp-badge rounded-full border-[var(--ink-primary)] bg-[var(--ink-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--bg-surface)]">
                                                    You
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                            {entry.mentor.major} &bull;{" "}
                                            {entry.mentor.year}
                                        </p>
                                    </div>

                                    <Link
                                        to={`/?mentor=${encodeURIComponent(entry.mentor.name)}`}
                                        className="paper-btn inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
                                    >
                                        View Offers
                                    </Link>
                                </div>

                                <div className="grid grid-cols-2 gap-2 tabular-nums text-xs text-[var(--ink-primary)]">
                                    <span>
                                        Taught: {entry.completedSessions}
                                    </span>
                                    <span className="inline-flex items-center justify-end gap-1">
                                        <Star className="h-3.5 w-3.5 fill-[#FFB454] text-[#FFB454]" />
                                        {ratingText}
                                    </span>
                                    <span className="font-bold text-[var(--status-success)]">
                                        Earned: +
                                        {formatCredits(
                                            entry.totalCreditsEarned,
                                        )}
                                    </span>
                                    <span className="text-right">
                                        Offers: {entry.activeOffersCount}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
