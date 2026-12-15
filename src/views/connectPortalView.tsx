import { useEffect, useState, type FormEvent } from "react";
import {
    AlertCircle,
    ArrowLeft,
    Check,
    CheckCircle2,
    Copy,
    ExternalLink,
    Mic,
    NotebookPen,
    Pencil,
    Video,
    XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { CancelSessionModal } from "../components/cancelSessionModal";
import {
    CoinSparkleIcon,
    EmptyNotebookIcon,
    HourglassRuleIcon,
    NavSessionsIcon,
} from "../components/cuteIcons";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    getMeetLinkForBooking,
    getRoomChecklist,
    getRoomNotesForBooking,
    normalizeGoogleMeetUrl,
    saveMeetLinkForBooking,
    saveRoomChecklist,
    saveRoomNotesForBooking,
    type RoomChecklistState,
} from "../data/meetLinks";
import {
    canMentorCompleteBooking,
    getBookingById,
    getMemberById,
    getOfferById,
    getSlotEndTime,
} from "../engine/engine";
import type { SkillCategory } from "../types";
import {
    formatDurationHuman,
    formatFriendlyDateTimeRange,
} from "../utils/formatters";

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

function formatCountdownParts(diffMs: number): string {
    const absSeconds = Math.max(0, Math.floor(Math.abs(diffMs) / 1_000));
    const days = Math.floor(absSeconds / 86_400);
    const hours = Math.floor((absSeconds % 86_400) / 3_600);
    const mins = Math.floor((absSeconds % 3_600) / 60);
    const secs = absSeconds % 60;

    if (days > 0) {
        return `${days}d ${hours}h ${mins}m ${secs}s`;
    }
    if (hours > 0) {
        return `${hours}h ${mins}m ${secs}s`;
    }
    return `${mins}m ${secs}s`;
}

export function ConnectPortalView() {
    const { bookingId } = useParams<{ bookingId: string }>();
    const {
        state,
        activeMember,
        isSubmitting,
        completeBooking,
        cancelBooking,
        pushToast,
    } = useSkillSwap();

    const booking = bookingId ? getBookingById(state, bookingId) : undefined;
    const offer = booking ? getOfferById(state, booking.offerId) : undefined;
    const mentor = booking ? getMemberById(state, booking.mentorId) : undefined;
    const learner = booking
        ? getMemberById(state, booking.learnerId)
        : undefined;

    // real-time 1-second ticker for live countdown
    const [tickNow, setTickNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => {
            setTickNow(Date.now());
        }, 1_000);
        return () => window.clearInterval(timer);
    }, []);

    const storageBookingId = booking?.id ?? bookingId ?? "unknown";
    const storageKey = `${storageBookingId}:${activeMember.id}`;

    const [meetUrl, setMeetUrl] = useState<string | null>(() =>
        getMeetLinkForBooking(storageBookingId),
    );
    const [meetInput, setMeetInput] = useState<string>(
        () => getMeetLinkForBooking(storageBookingId) ?? "",
    );
    const [editingLink, setEditingLink] = useState(false);
    const [linkError, setLinkError] = useState<string | null>(null);
    const [copiedLink, setCopiedLink] = useState(false);

    const [checklist, setChecklist] = useState<RoomChecklistState>(() =>
        getRoomChecklist(storageBookingId, activeMember.id),
    );
    const [scratchpad, setScratchpad] = useState<string>(() =>
        getRoomNotesForBooking(storageBookingId, activeMember.id),
    );
    const [syncedKey, setSyncedKey] = useState(storageKey);

    if (storageKey !== syncedKey) {
        setSyncedKey(storageKey);
        const savedUrl = getMeetLinkForBooking(storageBookingId);
        setMeetUrl(savedUrl);
        setMeetInput(savedUrl ?? "");
        setEditingLink(false);
        setLinkError(null);
        setChecklist(getRoomChecklist(storageBookingId, activeMember.id));
        setScratchpad(getRoomNotesForBooking(storageBookingId, activeMember.id));
    }

    const [showCancelModal, setShowCancelModal] = useState(false);
    const [completionError, setCompletionError] = useState<string | null>(null);

    if (!booking) {
        return (
            <div className="space-y-8">
                <section className="group paper-card px-6 py-10 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        <EmptyNotebookIcon className="h-9 w-9" />
                    </div>
                    <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                        Session{" "}
                        <span className="font-editorial italic font-normal text-[#A855F7]">
                            Room
                        </span>{" "}
                        Not Found
                    </h1>
                    <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-muted)]">
                        We could not find a session matching ID{" "}
                        <span className="font-semibold text-[var(--ink-primary)]">
                            {bookingId ?? "unknown"}
                        </span>
                        . It may have been reset or removed.
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <Link
                            to="/sessions"
                            className="paper-btn inline-flex items-center gap-2 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to My Sessions
                        </Link>
                    </div>
                </section>
            </div>
        );
    }

    const activeBookingId = booking.id;
    const isMentor = activeMember.id === booking.mentorId;
    const isLearner = activeMember.id === booking.learnerId;
    const partner = isMentor ? learner : mentor;
    const partnerName =
        partner?.name ?? (isMentor ? "Peer Learner" : "Peer Mentor");
    const partnerTone =
        (partner && AVATAR_TONES[partner.id]) ?? "bg-[#A855F7] text-white";

    const endTime = getSlotEndTime(booking.startTime, booking.durationMinutes);
    const isBeforeStart = tickNow < booking.startTime;
    const isLiveNow =
        booking.status === "Booked" && tickNow >= booking.startTime;

    let liveStatusLabel = "Upcoming";
    let liveStatusClass =
        "border-[#38BDF8]/45 bg-[#38BDF8]/12 text-[var(--status-sky)]";
    if (booking.status === "Completed") {
        liveStatusLabel = "Completed";
        liveStatusClass =
            "border-[#34D399]/45 bg-[#34D399]/12 text-[var(--status-success)]";
    } else if (booking.status === "Cancelled") {
        liveStatusLabel = "Cancelled";
        liveStatusClass =
            "border-[#FB7185]/45 bg-[#FB7185]/12 text-[var(--status-err)]";
    } else if (isLiveNow) {
        liveStatusLabel = "Live Now";
        liveStatusClass =
            "border-[#34D399]/50 bg-[#34D399]/15 text-[var(--status-success)]";
    }

    let countdownLabel = `Starts in ${formatCountdownParts(booking.startTime - tickNow)}`;
    if (booking.status === "Completed") {
        countdownLabel = "Session completed";
    } else if (booking.status === "Cancelled") {
        countdownLabel = "Session cancelled";
    } else if (!isBeforeStart) {
        countdownLabel = `In progress · Started ${formatCountdownParts(tickNow - booking.startTime)} ago`;
    }

    const backPath = isMentor ? "/mentor-desk" : "/sessions";
    const backLabel = isMentor ? "Back to Mentor Desk" : "Back to My Sessions";
    const readiness = canMentorCompleteBooking(booking, tickNow);

    function handleSaveMeetLink(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const normalized = normalizeGoogleMeetUrl(meetInput);
        if (!normalized.ok) {
            setLinkError(normalized.error);
            return;
        }
        saveMeetLinkForBooking(activeBookingId, normalized.url);
        setMeetUrl(normalized.url);
        setMeetInput(normalized.url);
        setLinkError(null);
        setEditingLink(false);
        pushToast({
            variant: "success",
            title: "Meet Link Saved",
            message: "Google Meet room link attached for this session.",
        });
    }

    async function handleCopyMeetLink() {
        if (!meetUrl) {
            return;
        }
        try {
            await navigator.clipboard.writeText(meetUrl);
        } catch {
            // fallback visual feedback even in restricted clipboard environments
        }
        setCopiedLink(true);
        pushToast({
            variant: "info",
            title: "Link Copied",
            message: "Copied Google Meet link to clipboard.",
        });
        window.setTimeout(() => setCopiedLink(false), 2_000);
    }

    function handleToggleCheck(field: keyof RoomChecklistState) {
        setChecklist((prev) => {
            const next = { ...prev, [field]: !prev[field] };
            saveRoomChecklist(activeBookingId, activeMember.id, next);
            return next;
        });
    }

    function handleNotesChange(value: string) {
        setScratchpad(value);
        saveRoomNotesForBooking(activeBookingId, activeMember.id, value);
    }

    async function handleCompleteClick() {
        const result = await completeBooking(activeBookingId);
        if (!result.ok) {
            setCompletionError(result.error);
            return;
        }
        setCompletionError(null);
    }

    async function handleConfirmCancel(targetBookingId: string) {
        const result = await cancelBooking(targetBookingId);
        if (result.ok) {
            setShowCancelModal(false);
        }
    }

    return (
        <div className="space-y-8">
            {/* top bar: back button, booking ID, live status badge */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to={backPath}
                    className="paper-btn inline-flex items-center gap-2 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#A855F7]"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{backLabel}</span>
                </Link>

                <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium tabular-nums text-[var(--ink-muted)]">
                        Booking #{booking.id}
                    </span>
                    <span
                        className={`stamp-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${liveStatusClass}`}
                    >
                        {isLiveNow && (
                            <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                        )}
                        {liveStatusLabel}
                    </span>
                </div>
            </div>

            {/* editorial header */}
            <section className="paper-card p-6 sm:p-8">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            {offer && (
                                <>
                                    <span
                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CATEGORY_BADGE[offer.category]}`}
                                    >
                                        {offer.category}
                                    </span>
                                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                                        {offer.level}
                                    </span>
                                </>
                            )}

                            <span
                                className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                                    isMentor
                                        ? "bg-[#F4A340] text-[#100D19]"
                                        : isLearner
                                          ? "bg-[#A855F7] text-white"
                                          : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]"
                                }`}
                            >
                                {isMentor
                                    ? "Hosting as Mentor"
                                    : isLearner
                                      ? "Joining as Learner"
                                      : "Viewing Session"}
                            </span>
                        </div>

                        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                            Session{" "}
                            <span className="font-editorial italic font-normal text-[#A855F7]">
                                Room
                            </span>{" "}
                            &middot; {booking.skillTitle}
                        </h1>
                    </div>

                    {/* live countdown + partner badge */}
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 text-left lg:min-w-[260px] lg:text-right">
                        <p className="eyebrow-kicker text-[var(--ink-muted)]">
                            Live Clock
                        </p>
                        <p className="mt-1 text-base font-bold tabular-nums text-[var(--amber-ink)]">
                            {countdownLabel}
                        </p>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-5 md:grid-cols-3">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <NavSessionsIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                                Scheduled Time
                            </p>
                            <p className="text-xs font-semibold tabular-nums text-[var(--ink-primary)]">
                                {formatFriendlyDateTimeRange(
                                    booking.startTime,
                                    endTime,
                                    tickNow,
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <HourglassRuleIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                                Session Duration
                            </p>
                            <p className="text-xs font-semibold tabular-nums text-[var(--ink-primary)]">
                                {formatDurationHuman(booking.durationMinutes)}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${partnerTone}`}
                        >
                            {getInitials(partnerName)}
                        </span>
                        <div>
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                                {isMentor ? "Peer Learner" : "Peer Mentor"}
                            </p>
                            <p className="text-xs font-semibold text-[var(--ink-primary)]">
                                {partnerName}
                                {partner ? ` · ${partner.major}` : ""}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* centerpiece: Google Meet Launch Hub + Readiness + Escrow */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Google Meet Launch Hub */}
                <section className="paper-card flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#A855F7]/35 bg-[#A855F7]/12 text-[#A855F7]">
                                    <Video className="h-5 w-5" />
                                </span>
                                <div>
                                    <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                                        Google Meet Launch Hub
                                    </h2>
                                    <p className="text-xs text-[var(--ink-muted)]">
                                        1 on 1 live classroom link for{" "}
                                        {booking.id}
                                    </p>
                                </div>
                            </div>

                            {isMentor &&
                                booking.status === "Booked" &&
                                meetUrl &&
                                !editingLink && (
                                    <button
                                        type="button"
                                        onClick={() => setEditingLink(true)}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#A855F7]"
                                    >
                                        <Pencil className="h-3 w-3" />
                                        Edit Link
                                    </button>
                                )}
                        </div>

                        {meetUrl && !editingLink ? (
                            <div className="space-y-4 rounded-xl border border-[#34D399]/40 bg-[#34D399]/8 p-5">
                                <div>
                                    <p className="text-xs font-semibold text-[var(--status-success)]">
                                        Room link attached and ready
                                    </p>
                                    <p className="mt-1 break-all text-sm font-bold text-[var(--ink-primary)]">
                                        {meetUrl}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                    <a
                                        href={meetUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="paper-btn inline-flex items-center gap-2 rounded-xl bg-[#A855F7] px-5 py-2.5 text-xs font-bold text-white hover:brightness-110"
                                    >
                                        <span>Join Google Meet</span>
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </a>

                                    <button
                                        type="button"
                                        onClick={handleCopyMeetLink}
                                        className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                                    >
                                        {copiedLink ? (
                                            <>
                                                <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                                                Copied
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="h-3.5 w-3.5" />
                                                Copy Link
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        ) : isMentor ? (
                            <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                                        Spin up a Google Meet room and paste the
                                        invite URL below so{" "}
                                        <strong className="text-[var(--ink-primary)]">
                                            {learner?.name ?? "your learner"}
                                        </strong>{" "}
                                        can join directly.
                                    </p>
                                    <a
                                        href="https://meet.google.com/new"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="paper-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F4A340] px-4 py-2 text-xs font-bold text-[#100D19] hover:brightness-105"
                                    >
                                        <Video className="h-3.5 w-3.5" />
                                        Create Instant Google Meet
                                    </a>
                                </div>

                                <form
                                    onSubmit={handleSaveMeetLink}
                                    className="space-y-2.5"
                                >
                                    <label
                                        htmlFor="meet-url-input"
                                        className="block text-xs font-bold text-[var(--ink-primary)]"
                                    >
                                        Paste Google Meet URL or room code
                                    </label>
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <input
                                            id="meet-url-input"
                                            type="text"
                                            value={meetInput}
                                            onChange={(e) => {
                                                setMeetInput(e.target.value);
                                                setLinkError(null);
                                            }}
                                            placeholder="https://meet.google.com/abc-defg-hij"
                                            className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--ink-primary)] focus:border-[#A855F7] focus:outline-none"
                                        />
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="submit"
                                                className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                                            >
                                                Save Room Link
                                            </button>
                                            {editingLink && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingLink(false);
                                                        setLinkError(null);
                                                    }}
                                                    className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                                                >
                                                    Cancel
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    {linkError && (
                                        <p
                                            role="alert"
                                            className="text-xs font-semibold text-[var(--status-err)]"
                                        >
                                            {linkError}
                                        </p>
                                    )}
                                </form>
                            </div>
                        ) : (
                            <div className="space-y-4 rounded-xl border border-[#F4A340]/40 bg-[#F4A340]/10 p-5">
                                <div className="space-y-1.5">
                                    <p className="text-sm font-bold text-[var(--amber-ink)]">
                                        Waiting for mentor to paste the room
                                        link
                                    </p>
                                    <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                                        {mentor?.name ?? "Your mentor"} has not
                                        attached a custom Meet room link yet.
                                        You can open the Google Meet lobby
                                        directly, or switch to{" "}
                                        {mentor?.name ?? "the mentor"} in the
                                        bottom-left profile dock to paste a
                                        custom link and test the full flow.
                                    </p>
                                </div>

                                <a
                                    href="https://meet.google.com"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="paper-btn inline-flex items-center gap-2 rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-[#A855F7]"
                                >
                                    <span>Open Google Meet Lobby</span>
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                            </div>
                        )}
                    </div>

                    {/* credit escrow status & quick lifecycle actions */}
                    <div className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-5">
                        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-2.5">
                                <CoinSparkleIcon className="mt-0.5 h-5 w-5 shrink-0" />
                                <div className="text-xs">
                                    {booking.status === "Booked" ? (
                                        <>
                                            <p className="font-bold tabular-nums text-[var(--violet-ink)]">
                                                {booking.creditCost}{" "}
                                                {booking.creditCost === 1
                                                    ? "credit"
                                                    : "credits"}{" "}
                                                held in escrow
                                            </p>
                                            <p className="mt-0.5 text-[var(--ink-muted)]">
                                                Released to{" "}
                                                <strong className="text-[var(--amber-ink)]">
                                                    {mentor?.name ??
                                                        "Peer Mentor"}
                                                </strong>{" "}
                                                upon completion
                                            </p>
                                        </>
                                    ) : booking.status === "Completed" ? (
                                        <>
                                            <p className="font-bold tabular-nums text-[var(--amber-ink)]">
                                                +{booking.creditCost}{" "}
                                                {booking.creditCost === 1
                                                    ? "credit"
                                                    : "credits"}{" "}
                                                released to{" "}
                                                {mentor?.name ?? "Peer Mentor"}
                                            </p>
                                            <p className="mt-0.5 text-[var(--ink-muted)]">
                                                Recorded and reconciled in the
                                                credit ledger.
                                            </p>
                                        </>
                                    ) : (
                                        <>
                                            <p className="font-bold text-[var(--status-err)]">
                                                Escrow closed (Cancelled)
                                            </p>
                                            <p className="mt-0.5 text-[var(--ink-muted)]">
                                                Learner refund processed per
                                                2-hour rule.
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>

                            {booking.status === "Booked" && (
                                <div className="flex flex-wrap items-center gap-2">
                                    {isMentor && (
                                        <button
                                            type="button"
                                            disabled={isSubmitting}
                                            onClick={handleCompleteClick}
                                            className={`paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60 ${
                                                readiness.allowed
                                                    ? "bg-[#F4A340] text-[#100D19] hover:brightness-105"
                                                    : "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                                            }`}
                                        >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Mark Completed
                                        </button>
                                    )}

                                    {isLearner && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowCancelModal(true)
                                            }
                                            className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--status-err)]/12 px-4 py-2 text-xs font-bold text-[var(--status-err)] hover:bg-[var(--status-err)] hover:text-white"
                                        >
                                            <XCircle className="h-3.5 w-3.5" />
                                            Cancel Booking
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {completionError && (
                            <div
                                role="alert"
                                className="flex items-start gap-2 rounded-xl border border-[var(--status-err)]/50 bg-[var(--status-err)]/10 px-3.5 py-2.5 text-xs font-semibold text-[var(--status-err)]"
                            >
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>{completionError}</span>
                            </div>
                        )}
                    </div>
                </section>

                {/* pre-call readiness checklist + private session scratchpad */}
                <section className="paper-card flex flex-col justify-between space-y-6 p-6 sm:p-7 lg:col-span-5">
                    <div>
                        <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                            Pre-Call Readiness
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            Quick audio, video, and study prep checks before you
                            join.
                        </p>

                        <div className="mt-4 space-y-2.5">
                            {(
                                [
                                    {
                                        key: "micReady",
                                        label: "Microphone ready",
                                        Icon: Mic,
                                    },
                                    {
                                        key: "camReady",
                                        label: "Camera ready",
                                        Icon: Video,
                                    },
                                    {
                                        key: "notesOpen",
                                        label: "Notes & questions open",
                                        Icon: NotebookPen,
                                    },
                                ] as const
                            ).map(({ key, label, Icon }) => {
                                const checked = checklist[key];
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        role="switch"
                                        aria-checked={checked}
                                        onClick={() => handleToggleCheck(key)}
                                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                                            checked
                                                ? "border-[#34D399]/50 bg-[#34D399]/10 text-[var(--ink-primary)]"
                                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-2">
                                            <Icon className="h-3.5 w-3.5 text-[#A855F7]" />
                                            <span>{label}</span>
                                        </span>
                                        <span
                                            className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                                                checked
                                                    ? "bg-[#34D399] justify-end"
                                                    : "bg-[var(--border-subtle)] justify-start"
                                            }`}
                                        >
                                            <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-5">
                        <div className="flex items-center justify-between gap-2">
                            <label
                                htmlFor="room-scratchpad"
                                className="text-xs font-bold text-[var(--ink-primary)]"
                            >
                                Private Session Scratchpad
                            </label>
                            <span className="text-[11px] text-[var(--ink-muted)]">
                                Saved locally
                            </span>
                        </div>
                        <textarea
                            id="room-scratchpad"
                            rows={5}
                            value={scratchpad}
                            onChange={(e) => handleNotesChange(e.target.value)}
                            placeholder="Jot down questions, repo links, or topics to cover during this session..."
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3 text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                        />
                    </div>
                </section>
            </div>

            {showCancelModal && (
                <CancelSessionModal
                    booking={booking}
                    mentorName={mentor?.name ?? "Peer Mentor"}
                    now={tickNow}
                    isSubmitting={isSubmitting}
                    onConfirm={handleConfirmCancel}
                    onClose={() => setShowCancelModal(false)}
                />
            )}
        </div>
    );
}
