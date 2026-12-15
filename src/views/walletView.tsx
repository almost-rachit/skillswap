import { useMemo, useState } from "react";
import { AlertTriangle, Download, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import {
    CoinSparkleIcon,
    EmptyNotebookIcon,
    HourglassRuleIcon,
    NavMarketplaceIcon,
    NavWalletIcon,
    ResetLoopIcon,
    TicketStampIcon,
} from "../components/cuteIcons";
import { useSkillSwap } from "../context/skillSwapContext";
import { exportMemberLedgerCsv, getMemberLedger } from "../engine/engine";
import { STARTING_CREDITS, type LedgerEntry, type LedgerEntryType } from "../types";
import {
    formatCredits,
    formatFriendlyDateTime,
    formatSignedCredits,
} from "../utils/formatters";

type LedgerFilter = "all" | LedgerEntryType;

const FILTER_OPTIONS: { id: LedgerFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "booking", label: "Bookings" },
    { id: "refund", label: "Refunds" },
    { id: "earning", label: "Earnings" },
];

const ENTRY_TYPE_STYLES: Record<
    LedgerEntryType,
    { label: string; sublabel: string; badgeClass: string; amountClass: string }
> = {
    booking: {
        label: "Booking",
        sublabel: "Booking payment",
        badgeClass:
            "border-[var(--status-err)]/55 bg-[var(--status-err)]/12 text-[var(--status-err)]",
        amountClass: "text-[var(--status-err)]",
    },
    refund: {
        label: "Refund",
        sublabel: "Cancellation refund",
        badgeClass:
            "border-[var(--status-warn)]/55 bg-[var(--status-warn)]/12 text-[var(--status-warn)]",
        amountClass: "text-[var(--status-warn)]",
    },
    earning: {
        label: "Earning",
        sublabel: "Teaching payout",
        badgeClass:
            "border-[var(--status-success)]/55 bg-[var(--status-success)]/12 text-[var(--status-success)]",
        amountClass: "text-[var(--status-success)]",
    },
};

function toMemberSlug(name: string): string {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

export function WalletView() {
    const {
        state,
        now,
        activeMember,
        activeWalletSummary,
        systemAudit,
        pushToast,
    } = useSkillSwap();
    const [filter, setFilter] = useState<LedgerFilter>("all");

    const allEntries = useMemo(
        () => getMemberLedger(state, activeMember.id),
        [state, activeMember.id],
    );

    const filteredEntries = useMemo(() => {
        if (filter === "all") {
            return allEntries;
        }
        return allEntries.filter((entry) => entry.type === filter);
    }, [allEntries, filter]);

    const isAuditHealthy =
        activeWalletSummary.isReconciled && systemAudit.isHealthy;

    const netChangePhrase =
        activeWalletSummary.netChange >= 0
            ? `+ ${activeWalletSummary.netChange} net`
            : `- ${Math.abs(activeWalletSummary.netChange)} net`;

    function handleExportCsv() {
        const csv = exportMemberLedgerCsv(state, activeMember.id);
        const memberSlug = toMemberSlug(activeMember.name) || activeMember.id;
        const filename = `skillswap-ledger-${memberSlug}.csv`;

        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        pushToast({
            variant: "success",
            title: "CSV Exported",
            message: `Downloaded ${filename} (${allEntries.length} transaction${
                allEntries.length === 1 ? "" : "s"
            }).`,
        });
    }

    function renderAmount(entry: LedgerEntry) {
        const style = ENTRY_TYPE_STYLES[entry.type];
        const colorClass =
            entry.amount === 0
                ? "text-[var(--ink-muted)]"
                : style.amountClass;

        return (
            <span className={`tabular-nums font-bold  ${colorClass}`}>
                {formatSignedCredits(entry.amount)}
            </span>
        );
    }

    return (
        <div className="space-y-8">
            {/* header row: wallet title, live audit stamp, csv export */}
            <section className="paper-card p-6 sm:p-7">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="group flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <NavWalletIcon className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                                Credit{" "}
                                <span className="font-editorial italic font-normal text-[#A855F7]">
                                    Wallet
                                </span>
                            </h1>
                            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                                {activeMember.name} &bull; {activeMember.major}{" "}
                                &bull; Live balance derived from ledger entries
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div
                            className={`stamp-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                                isAuditHealthy
                                    ? "border-[var(--status-success)]/55 bg-[var(--status-success)]/12 text-[var(--status-success)]"
                                    : "border-[var(--status-err)]/55 bg-[var(--status-err)]/12 text-[var(--status-err)]"
                            }`}
                        >
                            {isAuditHealthy ? (
                                <ShieldCheck className="h-4 w-4 shrink-0" />
                            ) : (
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                            )}
                            <span>
                                {isAuditHealthy
                                    ? `Balanced: ${activeWalletSummary.startingCredits} starting ${netChangePhrase} = ${formatCredits(activeWalletSummary.currentBalance)} ✓`
                                    : `Audit Issue Detected (${systemAudit.issues.length})`}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={handleExportCsv}
                            className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                        >
                            <Download className="h-3.5 w-3.5" />
                            Export CSV
                        </button>
                    </div>
                </div>

                {!isAuditHealthy && systemAudit.issues.length > 0 && (
                    <div className="mt-4 rounded-xl border border-[var(--status-err)]/55 bg-[var(--status-err)]/10 p-3 text-xs text-[var(--status-err)]">
                        <p className="font-bold">
                            System credit audit warnings:
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            {systemAudit.issues.map((issue) => (
                                <li key={issue}>{issue}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>

            {activeWalletSummary.currentBalance <= 0 && (
                <section className="paper-card flex flex-col items-start justify-between gap-3 border-[#F4A340]/45 bg-[#F4A340]/12 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                    <div className="flex items-center gap-3 text-xs sm:text-sm">
                        <CoinSparkleIcon className="h-5 w-5 shrink-0" />
                        <p className="font-medium text-[var(--ink-primary)]">
                            Out of credits? Share a skill on Mentor Desk to earn
                            more.
                        </p>
                    </div>
                    <Link
                        to="/mentor-desk?create=1"
                        className="paper-btn inline-flex shrink-0 items-center rounded-xl bg-[#F4A340] px-4 py-2 text-xs font-bold text-[#100D19] hover:brightness-105"
                    >
                        Teach a Skill
                    </Link>
                </section>
            )}

            {/* 4 KPI summary cards */}
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="group paper-card p-6">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--ink-muted)]">
                            Current Balance
                        </span>
                        <CoinSparkleIcon className="h-5 w-5" />
                    </div>
                    <p className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums sm:text-3xl">
                        {formatCredits(activeWalletSummary.currentBalance)}
                    </p>
                    <p className="mt-1.5 tabular-nums text-[11px] text-[var(--ink-muted)]">
                        Base: {formatCredits(STARTING_CREDITS)} starting
                    </p>
                </div>

                <div className="group paper-card p-6">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--ink-muted)]">
                            Total Earned
                        </span>
                        <TicketStampIcon className="h-5 w-5" />
                    </div>
                    <p className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--amber-ink)] tabular-nums sm:text-3xl">
                        +{formatCredits(activeWalletSummary.totalEarned)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                        From completed teaching
                    </p>
                </div>

                <div className="group paper-card p-6">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--ink-muted)]">
                            Total Spent
                        </span>
                        <HourglassRuleIcon className="h-5 w-5" />
                    </div>
                    <p className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--status-err)] tabular-nums sm:text-3xl">
                        -{formatCredits(activeWalletSummary.totalSpent)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                        On booked sessions
                    </p>
                </div>

                <div className="group paper-card p-6">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--ink-muted)]">
                            Total Refunded
                        </span>
                        <ResetLoopIcon className="h-5 w-5" />
                    </div>
                    <p className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--status-warn)] tabular-nums sm:text-3xl">
                        +{formatCredits(activeWalletSummary.totalRefunded)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                        From cancellations
                    </p>
                </div>
            </section>

            {/* complete transaction ledger */}
            <section className="paper-card overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                            Transaction Ledger
                        </h2>
                        <p className="tabular-nums text-xs text-[var(--ink-muted)]">
                            {filteredEntries.length === allEntries.length
                                ? `${allEntries.length} transaction${
                                      allEntries.length === 1 ? "" : "s"
                                  }`
                                : `Showing ${filteredEntries.length} of ${allEntries.length} transactions`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {FILTER_OPTIONS.map((option) => {
                            const isActive = filter === option.id;
                            return (
                                <button
                                    key={option.id}
                                    type="button"
                                    onClick={() => setFilter(option.id)}
                                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                                        isActive
                                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-[2px_2px_0px_var(--ink-primary)]"
                                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                                    }`}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {filteredEntries.length === 0 ? (
                    <div className="group p-8 text-center sm:p-10">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <EmptyNotebookIcon className="h-9 w-9" />
                        </div>
                        <h3 className="mt-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                            {allEntries.length === 0
                                ? "No ledger transactions yet"
                                : "No transactions match this filter"}
                        </h3>
                        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-muted)]">
                            {allEntries.length === 0
                                ? `Your ${STARTING_CREDITS} starting credits are intact. Book a peer skill session in the Marketplace or complete a teaching session to record entries here.`
                                : "Try switching back to All to inspect every booking, refund, and earning entry for this member."}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                            {allEntries.length > 0 && filter !== "all" && (
                                <button
                                    type="button"
                                    onClick={() => setFilter("all")}
                                    className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
                                >
                                    Show All Transactions
                                </button>
                            )}
                            <Link
                                to="/"
                                className="group paper-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-white hover:brightness-105"
                            >
                                <NavMarketplaceIcon className="h-4 w-4" />
                                Browse Marketplace
                            </Link>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* desktop table */}
                        <div className="hidden overflow-x-auto sm:block">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 text-xs font-bold text-[var(--ink-muted)] uppercase">
                                        <th className="px-6 py-4">
                                            Date &amp; Time
                                        </th>
                                        <th className="px-6 py-4">Type</th>
                                        <th className="px-6 py-4">Course</th>
                                        <th className="px-6 py-4">Details</th>
                                        <th className="px-6 py-4 text-right">
                                            Amount
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border-subtle)]">
                                    {filteredEntries.map((entry) => {
                                        const typeStyle =
                                            ENTRY_TYPE_STYLES[entry.type];
                                        return (
                                            <tr
                                                key={entry.id}
                                                className="transition-colors hover:bg-[var(--bg-elevated)]/40"
                                            >
                                                <td className="px-6 py-5 tabular-nums text-xs text-[var(--ink-muted)] whitespace-nowrap">
                                                    {formatFriendlyDateTime(
                                                        entry.timestamp,
                                                        now,
                                                    )}
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    <span
                                                        className={`stamp-badge inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-bold ${typeStyle.badgeClass}`}
                                                    >
                                                        {typeStyle.label}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <p className="text-sm font-bold text-[var(--ink-primary)]">
                                                        {entry.skillTitle}
                                                    </p>
                                                    <p className="mt-0.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                                        Ref {entry.sessionId} &middot;{" "}
                                                        {typeStyle.sublabel}
                                                    </p>
                                                </td>
                                                <td className="px-6 py-5 text-xs leading-relaxed text-[var(--ink-muted)]">
                                                    {entry.note}
                                                </td>
                                                <td className="px-6 py-5 text-right text-sm whitespace-nowrap">
                                                    {renderAmount(entry)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* mobile stacked transaction cards */}
                        <div className="divide-y divide-[var(--border-subtle)] sm:hidden">
                            {filteredEntries.map((entry) => {
                                const typeStyle = ENTRY_TYPE_STYLES[entry.type];
                                return (
                                    <div
                                        key={entry.id}
                                        className="space-y-2.5 p-5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={`stamp-badge inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${typeStyle.badgeClass}`}
                                            >
                                                {typeStyle.label}
                                            </span>
                                            <span className="text-sm">
                                                {renderAmount(entry)}
                                            </span>
                                        </div>

                                        <div>
                                            <p className="text-sm font-bold text-[var(--ink-primary)]">
                                                {entry.skillTitle}
                                            </p>
                                            <p className="mt-0.5 tabular-nums text-xs text-[var(--ink-muted)]">
                                                Ref {entry.sessionId} &middot;{" "}
                                                {typeStyle.sublabel}
                                            </p>
                                        </div>

                                        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                                            {entry.note}
                                        </p>

                                        <p className="tabular-nums text-[11px] text-[var(--ink-muted)] opacity-80">
                                            {formatFriendlyDateTime(
                                                entry.timestamp,
                                                now,
                                            )}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
