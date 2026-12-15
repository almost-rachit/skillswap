import { Link } from "react-router-dom";
import { STUDENT_ROLL_NUMBER } from "../config";
import { useSkillSwap } from "../context/skillSwapContext";
import { getActiveBookingsForLearner } from "../engine/engine";
import { MAX_ACTIVE_BOOKINGS } from "../types";
import {
    BrandSwapIcon,
    CoinSparkleIcon,
    HourglassRuleIcon,
    NavMentorIcon,
    NavWalletIcon,
    TicketStampIcon,
} from "./cuteIcons";

const PLATFORM_RULES = [
    {
        label: "10 Starting Credits",
        tone: "border-[#F4A340]/40 bg-[#F4A340]/10",
        Icon: CoinSparkleIcon,
    },
    {
        label: "Max 3 Active Bookings",
        tone: "border-[#A855F7]/35 bg-[#A855F7]/10",
        Icon: TicketStampIcon,
    },
    {
        label: "2-Hour Refund Rule",
        tone: "border-[#38BDF8]/35 bg-[#38BDF8]/10",
        Icon: HourglassRuleIcon,
    },
    {
        label: "No Sign-In Required",
        tone: "border-[#34D399]/35 bg-[#34D399]/10",
        Icon: BrandSwapIcon,
    },
];

export function LandingBanner() {
    const { state, activeMember, activeBalance } = useSkillSwap();

    const activeBookingsCount = getActiveBookingsForLearner(
        state,
        activeMember.id,
    ).length;

    return (
        <section className="paper-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="eyebrow-kicker text-[var(--ink-muted)]">
                    Peer Time Credit Exchange &middot; Roll No{" "}
                    {STUDENT_ROLL_NUMBER}
                </span>
                <span className="text-xs font-semibold tabular-nums text-[var(--violet-ink)]">
                    {activeBookingsCount} of {MAX_ACTIVE_BOOKINGS} slots active
                </span>
            </div>

            <div className="mt-3.5 max-w-2xl">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                    SkillSwap{" "}
                    <span className="font-editorial italic font-normal text-[#A855F7]">
                        Marketplace
                    </span>
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                    Teach an hour, learn an hour: peer skill exchange powered by
                    time credits
                </p>
            </div>

            {/* colorful 4-item rule strip with generous spacing */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {PLATFORM_RULES.map(({ label, tone, Icon }) => (
                    <div
                        key={label}
                        className={`group flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${tone}`}
                    >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                            <Icon className="h-4.5 w-4.5" />
                        </div>
                        <span className="text-xs font-semibold text-[var(--ink-primary)]">
                            {label}
                        </span>
                    </div>
                ))}
            </div>

            {/* compact active member quick-status bar */}
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="font-display font-bold text-[var(--ink-primary)]">
                        {activeMember.name}
                    </span>
                    <span className="text-[var(--ink-muted)]">
                        {activeMember.major} &bull; {activeMember.year}
                    </span>
                    <span className="tabular-nums font-bold text-[var(--amber-ink)]">
                        {activeBalance} credits
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                        to="/wallet"
                        className="group paper-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#F4A340]"
                    >
                        <NavWalletIcon className="h-3.5 w-3.5" />
                        Wallet
                    </Link>
                    <Link
                        to="/mentor-desk"
                        className="group paper-btn inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                    >
                        <NavMentorIcon className="h-3.5 w-3.5" />
                        Mentor Desk
                    </Link>
                </div>
            </div>
        </section>
    );
}
