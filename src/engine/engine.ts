import { formatCredits } from "../utils/formatters";
import {
    MAX_ACTIVE_BOOKINGS,
    STARTING_CREDITS,
    type BookSessionResultData,
    type Booking,
    type BookingEligibility,
    type CancelBookingResultData,
    type CompleteBookingResultData,
    type CreateOfferInput,
    type CreateOfferResultData,
    type CreditCost,
    type EngineResult,
    type LedgerEntry,
    type MarketplaceFilters,
    type Member,
    type MentorLeaderboardEntry,
    type RateBookingResultData,
    type RecommendedOffer,
    type RefundPreview,
    type SessionDuration,
    type SkillCategory,
    type SkillLevel,
    type SkillOffer,
    type SkillSwapState,
    type SystemCreditAudit,
    type TimeSlot,
    type WalletSummary,
} from "../types";

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MAX_OFFER_WINDOW_MS = 7 * 24 * MS_PER_HOUR;

const VALID_CATEGORIES: readonly SkillCategory[] = [
    "Programming",
    "Design",
    "Music",
    "Academics",
    "Languages",
    "Productivity",
];

const VALID_LEVELS: readonly SkillLevel[] = [
    "Beginner",
    "Intermediate",
    "Advanced",
];

// --- A. core lookup helpers ---

export function getMemberById(
    state: SkillSwapState,
    memberId: string,
): Member | undefined {
    return state.members.find((member) => member.id === memberId);
}

export function getOfferById(
    state: SkillSwapState,
    offerId: string,
): SkillOffer | undefined {
    return state.offers.find((offer) => offer.id === offerId);
}

export function getActiveMember(state: SkillSwapState): Member | undefined {
    return getMemberById(state, state.activeMemberId);
}

export function getBookingById(
    state: SkillSwapState,
    bookingId: string,
): Booking | undefined {
    return state.bookings.find((booking) => booking.id === bookingId);
}

// --- B. credit wallet, ledger reconciliation & csv export ---

// returns a member's ledger sorted newest-first with deterministic id tie-breaker
export function getMemberLedger(
    state: SkillSwapState,
    memberId: string,
): LedgerEntry[] {
    return state.ledger
        .filter((entry) => entry.memberId === memberId)
        .sort((a, b) => {
            if (b.timestamp !== a.timestamp) {
                return b.timestamp - a.timestamp;
            }
            return b.id.localeCompare(a.id);
        });
}

// balance is always derived directly from STARTING_CREDITS + ledger entries
export function getMemberBalance(
    state: SkillSwapState,
    memberId: string,
): number {
    return state.ledger.reduce(
        (balance, entry) =>
            entry.memberId === memberId ? balance + entry.amount : balance,
        STARTING_CREDITS,
    );
}

export function getWalletSummary(
    state: SkillSwapState,
    memberId: string,
): WalletSummary {
    const entries = state.ledger.filter((entry) => entry.memberId === memberId);

    let totalSpent = 0;
    let totalRefunded = 0;
    let totalEarned = 0;
    let netChange = 0;

    for (const entry of entries) {
        netChange += entry.amount;
        if (entry.type === "booking") {
            totalSpent += Math.abs(entry.amount);
        } else if (entry.type === "refund") {
            totalRefunded += entry.amount;
        } else if (entry.type === "earning") {
            totalEarned += entry.amount;
        }
    }

    const currentBalance = STARTING_CREDITS + netChange;
    const isReconciled =
        STARTING_CREDITS + netChange === currentBalance &&
        netChange === totalEarned + totalRefunded - totalSpent;

    return {
        startingCredits: STARTING_CREDITS,
        totalSpent,
        totalRefunded,
        totalEarned,
        netChange,
        currentBalance,
        isReconciled,
        transactionCount: entries.length,
    };
}

// verifies balances, booking charges, mentor earnings, and cancellation refunds across all state
export function auditSystemCredits(state: SkillSwapState): SystemCreditAudit {
    const issues: string[] = [];
    const memberBalances: Record<string, number> = {};

    for (const member of state.members) {
        const summary = getWalletSummary(state, member.id);
        memberBalances[member.id] = summary.currentBalance;

        if (!summary.isReconciled) {
            issues.push(`Ledger reconciliation failed for member ${member.name} (${member.id}).`);
        }
        if (summary.currentBalance < 0) {
            issues.push(`Negative credit balance (${summary.currentBalance}) for member ${member.name} (${member.id}).`);
        }
    }

    for (const booking of state.bookings) {
        const learnerCharges = state.ledger.filter(
            (entry) =>
                entry.sessionId === booking.id &&
                entry.memberId === booking.learnerId &&
                entry.type === "booking",
        );

        if (learnerCharges.length !== 1 || learnerCharges[0].amount !== -booking.creditCost) {
            issues.push(
                `Booking ${booking.id} is missing an exact -${booking.creditCost} learner booking ledger entry.`,
            );
        }

        const mentorEarnings = state.ledger.filter(
            (entry) =>
                entry.sessionId === booking.id &&
                entry.memberId === booking.mentorId &&
                entry.type === "earning",
        );

        if (booking.status === "Completed") {
            if (mentorEarnings.length !== 1 || mentorEarnings[0].amount !== booking.creditCost) {
                issues.push(
                    `Completed booking ${booking.id} is missing an exact +${booking.creditCost} mentor earning ledger entry.`,
                );
            }
        } else if (mentorEarnings.length > 0) {
            issues.push(
                `Non-completed booking ${booking.id} (${booking.status}) should not have a mentor earning ledger entry.`,
            );
        }

        const learnerRefunds = state.ledger.filter(
            (entry) =>
                entry.sessionId === booking.id &&
                entry.memberId === booking.learnerId &&
                entry.type === "refund",
        );

        if (booking.status === "Cancelled") {
            if (
                learnerRefunds.length !== 1 ||
                learnerRefunds[0].amount < 0 ||
                learnerRefunds[0].amount > booking.creditCost
            ) {
                issues.push(
                    `Cancelled booking ${booking.id} is missing a valid learner refund ledger entry.`,
                );
            }
        } else if (learnerRefunds.length > 0) {
            issues.push(
                `Active or completed booking ${booking.id} (${booking.status}) should not have a refund ledger entry.`,
            );
        }
    }

    return {
        isHealthy: issues.length === 0,
        memberBalances,
        issues,
    };
}

// escapes a field per RFC-4180 when commas, quotes, or line breaks are present
function escapeCsvField(value: string | number): string {
    const raw = String(value);
    if (/[",\r\n]/.test(raw)) {
        return `"${raw.replace(/"/g, "\"\"")}"`;
    }
    return raw;
}

export function exportMemberLedgerCsv(
    state: SkillSwapState,
    memberId: string,
): string {
    const header = "Date,Type,Amount,Session ID,Skill,Note,Running Balance";
    const chronological = state.ledger
        .filter((entry) => entry.memberId === memberId)
        .sort((a, b) => {
            if (a.timestamp !== b.timestamp) {
                return a.timestamp - b.timestamp;
            }
            return a.id.localeCompare(b.id);
        });

    let runningBalance = STARTING_CREDITS;
    const rows = chronological.map((entry) => {
        runningBalance += entry.amount;
        return [
            new Date(entry.timestamp).toISOString(),
            entry.type,
            entry.amount,
            entry.sessionId,
            entry.skillTitle,
            entry.note,
            runningBalance,
        ]
            .map(escapeCsvField)
            .join(",");
    });

    return [header, ...rows].join("\r\n");
}

// --- C. time, overlap, slot & rating selectors ---

export function getSlotEndTime(
    startTime: number,
    durationMinutes: SessionDuration,
): number {
    return startTime + durationMinutes * MS_PER_MINUTE;
}

// back-to-back sessions (endA === startB) return false and are allowed
export function doTimeIntervalsOverlap(
    startA: number,
    endA: number,
    startB: number,
    endB: number,
): boolean {
    return startA < endB && startB < endA;
}

export function getOfferAverageRating(offer: SkillOffer): number {
    if (offer.ratings.length === 0) {
        return 0;
    }
    const total = offer.ratings.reduce((sum, rating) => sum + rating, 0);
    return total / offer.ratings.length;
}

export function formatRating(average: number): string {
    if (average <= 0) {
        return "New";
    }
    return average.toFixed(1);
}

export function getOpenFutureSlots(
    offer: SkillOffer,
    now: number = Date.now(),
): TimeSlot[] {
    return offer.slots
        .filter((slot) => slot.bookedByMemberId === null && slot.startTime > now)
        .sort((a, b) => a.startTime - b.startTime);
}

export function isOfferFullyBooked(
    offer: SkillOffer,
    now: number = Date.now(),
): boolean {
    return getOpenFutureSlots(offer, now).length === 0;
}

// --- D. marketplace combined search, filter & sort selector ---

export function queryMarketplaceOffers(
    state: SkillSwapState,
    filters: MarketplaceFilters,
    now: number = Date.now(),
): SkillOffer[] {
    const mentorNameById = new Map(
        state.members.map((member) => [member.id, member.name.toLowerCase()]),
    );
    const searchQuery = filters.search.trim().toLowerCase();

    const filtered = state.offers.filter((offer) => {
        if (filters.category !== "All" && offer.category !== filters.category) {
            return false;
        }
        if (filters.level !== "All" && offer.level !== filters.level) {
            return false;
        }
        if (searchQuery.length > 0) {
            const titleMatch = offer.title.toLowerCase().includes(searchQuery);
            const mentorMatch = (mentorNameById.get(offer.mentorId) ?? "").includes(searchQuery);
            if (!titleMatch && !mentorMatch) {
                return false;
            }
        }
        return true;
    });

    return filtered.sort((a, b) => {
        let comparison = 0;

        switch (filters.sortBy) {
            case "cost-asc":
                comparison = a.creditCost - b.creditCost;
                break;
            case "cost-desc":
                comparison = b.creditCost - a.creditCost;
                break;
            case "rating-desc":
                comparison = getOfferAverageRating(b) - getOfferAverageRating(a);
                break;
            case "slots-desc":
                comparison =
                    getOpenFutureSlots(b, now).length -
                    getOpenFutureSlots(a, now).length;
                break;
        }

        if (comparison !== 0) {
            return comparison;
        }
        return a.title.localeCompare(b.title);
    });
}

// --- E. session, refund preview & mentor desk selectors ---

export function getActiveBookingsForLearner(
    state: SkillSwapState,
    learnerId: string,
): Booking[] {
    return state.bookings
        .filter(
            (booking) =>
                booking.learnerId === learnerId && booking.status === "Booked",
        )
        .sort((a, b) => {
            if (a.startTime !== b.startTime) {
                return a.startTime - b.startTime;
            }
            return a.id.localeCompare(b.id);
        });
}

export function getAllBookingsForLearner(
    state: SkillSwapState,
    learnerId: string,
): Booking[] {
    return state.bookings
        .filter((booking) => booking.learnerId === learnerId)
        .sort((a, b) => {
            const aIsBooked = a.status === "Booked";
            const bIsBooked = b.status === "Booked";

            if (aIsBooked && !bIsBooked) {
                return -1;
            }
            if (!aIsBooked && bIsBooked) {
                return 1;
            }
            if (aIsBooked && bIsBooked) {
                if (a.startTime !== b.startTime) {
                    return a.startTime - b.startTime;
                }
                return a.id.localeCompare(b.id);
            }
            if (b.startTime !== a.startTime) {
                return b.startTime - a.startTime;
            }
            return b.id.localeCompare(a.id);
        });
}

export function getMentorBookingsSorted(
    state: SkillSwapState,
    mentorId: string,
): Booking[] {
    return state.bookings
        .filter((booking) => booking.mentorId === mentorId)
        .sort((a, b) => {
            if (a.startTime !== b.startTime) {
                return a.startTime - b.startTime;
            }
            return a.id.localeCompare(b.id);
        });
}

export function getRefundPreview(
    booking: Booking,
    now: number = Date.now(),
): RefundPreview {
    const hoursUntilStart = (booking.startTime - now) / MS_PER_HOUR;

    if (hoursUntilStart >= 2) {
        return {
            hoursUntilStart,
            isFullRefund: true,
            refundAmount: booking.creditCost,
            explanation: `More than 2 hours before start: full refund (${formatCredits(booking.creditCost)} back).`,
        };
    }

    const refundAmount = Math.floor(booking.creditCost / 2);
    const explanation =
        refundAmount === 0
            ? "Under 2 hours before start: half of 1 credit rounds down to 0 credits returned."
            : `Under 2 hours before start: half refund (${refundAmount} of ${formatCredits(booking.creditCost)}).`;

    return {
        hoursUntilStart,
        isFullRefund: false,
        refundAmount,
        explanation,
    };
}

export function canMentorCompleteBooking(
    booking: Booking,
    now: number = Date.now(),
): { allowed: boolean; reason?: string } {
    if (booking.status === "Completed") {
        return {
            allowed: false,
            reason: "This session has already been marked completed.",
        };
    }
    if (booking.status === "Cancelled") {
        return {
            allowed: false,
            reason: "Cancelled sessions cannot be marked completed.",
        };
    }
    if (now < booking.startTime) {
        return {
            allowed: false,
            reason: "Sessions can only be completed once their scheduled start time has passed.",
        };
    }
    return { allowed: true };
}

// --- F. standout selectors (recommendations & mentor leaderboard) ---

export function getRecommendedOffers(
    state: SkillSwapState,
    memberId: string,
    now: number = Date.now(),
    limit: number = 3,
): RecommendedOffer[] {
    if (limit <= 0) {
        return [];
    }

    const preferredCategories = new Set<SkillCategory>();
    for (const booking of state.bookings) {
        if (booking.learnerId === memberId && booking.status !== "Cancelled") {
            const offer = getOfferById(state, booking.offerId);
            if (offer) {
                preferredCategories.add(offer.category);
            }
        }
    }

    const candidates = state.offers
        .filter(
            (offer) =>
                offer.mentorId !== memberId && !isOfferFullyBooked(offer, now),
        )
        .map((offer) => ({
            offer,
            openSlotsCount: getOpenFutureSlots(offer, now).length,
            averageRating: getOfferAverageRating(offer),
            matchesCategory: preferredCategories.has(offer.category),
        }));

    candidates.sort((a, b) => {
        if (a.matchesCategory !== b.matchesCategory) {
            return a.matchesCategory ? -1 : 1;
        }
        if (b.averageRating !== a.averageRating) {
            return b.averageRating - a.averageRating;
        }
        if (b.openSlotsCount !== a.openSlotsCount) {
            return b.openSlotsCount - a.openSlotsCount;
        }
        return a.offer.title.localeCompare(b.offer.title);
    });

    return candidates.slice(0, limit).map((item) => ({
        offer: item.offer,
        openSlotsCount: item.openSlotsCount,
        averageRating: item.averageRating,
        reason: item.matchesCategory
            ? `Matches your interest in ${item.offer.category}`
            : preferredCategories.size > 0
              ? "Popular open peer session"
              : "Top-rated open session",
    }));
}

export function getTopMentorsLeaderboard(
    state: SkillSwapState,
): MentorLeaderboardEntry[] {
    const entries: MentorLeaderboardEntry[] = state.members.map((mentor) => {
        const completedSessions = state.bookings.filter(
            (booking) =>
                booking.mentorId === mentor.id && booking.status === "Completed",
        ).length;

        const mentorOffers = state.offers.filter(
            (offer) => offer.mentorId === mentor.id,
        );

        let ratingSum = 0;
        let ratingCount = 0;
        for (const offer of mentorOffers) {
            for (const rating of offer.ratings) {
                ratingSum += rating;
                ratingCount += 1;
            }
        }
        const averageRating = ratingCount > 0 ? ratingSum / ratingCount : 0;

        const totalCreditsEarned = state.ledger
            .filter(
                (entry) =>
                    entry.memberId === mentor.id && entry.type === "earning",
            )
            .reduce((sum, entry) => sum + entry.amount, 0);

        return {
            mentor,
            completedSessions,
            averageRating,
            totalCreditsEarned,
            activeOffersCount: mentorOffers.length,
        };
    });

    return entries.sort((a, b) => {
        if (b.completedSessions !== a.completedSessions) {
            return b.completedSessions - a.completedSessions;
        }
        if (b.averageRating !== a.averageRating) {
            return b.averageRating - a.averageRating;
        }
        if (b.totalCreditsEarned !== a.totalCreditsEarned) {
            return b.totalCreditsEarned - a.totalCreditsEarned;
        }
        return a.mentor.name.localeCompare(b.mentor.name);
    });
}

// --- G. booking validation & pure state mutations ---

// checks both learner and mentor active sessions so a peer never double-books themselves
export function findOverlappingActiveBooking(
    state: SkillSwapState,
    memberId: string,
    startTime: number,
    durationMinutes: SessionDuration,
): Booking | undefined {
    const newEnd = getSlotEndTime(startTime, durationMinutes);

    return state.bookings.find((booking) => {
        if (booking.status !== "Booked") {
            return false;
        }
        if (booking.learnerId !== memberId && booking.mentorId !== memberId) {
            return false;
        }
        const existingEnd = getSlotEndTime(
            booking.startTime,
            booking.durationMinutes,
        );
        return doTimeIntervalsOverlap(
            startTime,
            newEnd,
            booking.startTime,
            existingEnd,
        );
    });
}

export function evaluateBookingEligibility(
    state: SkillSwapState,
    learnerId: string,
    offerId: string,
    slotId: string,
    now: number = Date.now(),
): BookingEligibility {
    const member = getMemberById(state, learnerId);
    if (!member) {
        return {
            eligible: false,
            code: "MEMBER_NOT_FOUND",
            reason: "Member account not found.",
        };
    }

    const offer = getOfferById(state, offerId);
    if (!offer) {
        return {
            eligible: false,
            code: "OFFER_NOT_FOUND",
            reason: "Skill offer not found.",
        };
    }

    const slot = offer.slots.find((item) => item.id === slotId);
    if (!slot) {
        return {
            eligible: false,
            code: "SLOT_NOT_FOUND",
            reason: "Time slot not found for this offer.",
        };
    }

    if (offer.mentorId === learnerId) {
        return {
            eligible: false,
            code: "OWN_OFFER",
            reason: "You cannot book your own skill offer.",
        };
    }

    if (slot.bookedByMemberId !== null) {
        return {
            eligible: false,
            code: "SLOT_UNAVAILABLE",
            reason: "This time slot is already booked by another member.",
        };
    }

    if (slot.startTime <= now) {
        return {
            eligible: false,
            code: "SLOT_IN_PAST",
            reason: "This time slot is in the past and cannot be booked.",
        };
    }

    const activeBookings = getActiveBookingsForLearner(state, learnerId);
    if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
        return {
            eligible: false,
            code: "BOOKING_LIMIT_REACHED",
            reason: "Booking limit reached: you can hold at most 3 active bookings at a time.",
        };
    }

    const balance = getMemberBalance(state, learnerId);
    if (balance < offer.creditCost) {
        return {
            eligible: false,
            code: "INSUFFICIENT_CREDITS",
            reason: `Not enough credits: this session uses ${formatCredits(offer.creditCost)}, and you have ${formatCredits(balance)}.`,
        };
    }

    const conflict = findOverlappingActiveBooking(
        state,
        learnerId,
        slot.startTime,
        offer.durationMinutes,
    );
    if (conflict) {
        return {
            eligible: false,
            code: "TIME_OVERLAP",
            reason: `Schedule conflict: this slot overlaps with "${conflict.skillTitle}".`,
            conflictingBookingId: conflict.id,
        };
    }

    return { eligible: true };
}

export function bookSession(
    state: SkillSwapState,
    learnerId: string,
    offerId: string,
    slotId: string,
    now: number = Date.now(),
): EngineResult<BookSessionResultData> {
    const check = evaluateBookingEligibility(
        state,
        learnerId,
        offerId,
        slotId,
        now,
    );
    if (!check.eligible) {
        return {
            ok: false,
            code: check.code,
            error: check.reason,
        };
    }

    const offer = getOfferById(state, offerId);
    const slot = offer?.slots.find((item) => item.id === slotId);
    if (!offer || !slot) {
        return {
            ok: false,
            code: "SLOT_NOT_FOUND",
            error: "Time slot not found for this offer.",
        };
    }

    const mentor = getMemberById(state, offer.mentorId);
    const bookingId = `BK-${state.nextBookingNumber}`;

    const updatedOffers = state.offers.map((item) => {
        if (item.id !== offerId) {
            return item;
        }
        return {
            ...item,
            slots: item.slots.map((itemSlot) =>
                itemSlot.id === slotId
                    ? { ...itemSlot, bookedByMemberId: learnerId }
                    : itemSlot,
            ),
        };
    });

    const booking: Booking = {
        id: bookingId,
        offerId: offer.id,
        slotId: slot.id,
        learnerId,
        mentorId: offer.mentorId,
        skillTitle: offer.title,
        startTime: slot.startTime,
        durationMinutes: offer.durationMinutes,
        creditCost: offer.creditCost,
        status: "Booked",
        createdAt: now,
        ratingGiven: null,
    };

    const ledgerEntry: LedgerEntry = {
        id: `led-${state.ledger.length + 1}-${bookingId}`,
        memberId: learnerId,
        type: "booking",
        amount: -offer.creditCost,
        sessionId: bookingId,
        skillTitle: offer.title,
        note: `Booked session with ${mentor ? mentor.name : "peer mentor"}`,
        timestamp: now,
    };

    // mentor earns credits only after marking the session completed
    const nextState: SkillSwapState = {
        ...state,
        offers: updatedOffers,
        bookings: [...state.bookings, booking],
        ledger: [...state.ledger, ledgerEntry],
        nextBookingNumber: state.nextBookingNumber + 1,
    };

    const newBalance = getMemberBalance(nextState, learnerId);

    return {
        ok: true,
        state: nextState,
        message: `Booked "${offer.title}" with ${mentor ? mentor.name : "your peer mentor"}. ${formatCredits(offer.creditCost)} used.`,
        data: {
            booking,
            ledgerEntry,
            newBalance,
        },
    };
}

export function getOfferSlotStatuses(
    state: SkillSwapState,
    learnerId: string,
    offerId: string,
    now: number = Date.now(),
): { slot: TimeSlot; eligibility: BookingEligibility }[] {
    const offer = getOfferById(state, offerId);
    if (!offer) {
        return [];
    }

    return [...offer.slots]
        .sort((a, b) => a.startTime - b.startTime)
        .map((slot) => ({
            slot,
            eligibility: evaluateBookingEligibility(
                state,
                learnerId,
                offerId,
                slot.id,
                now,
            ),
        }));
}

// --- H. cancellation, completion, rating, offer creation & member switching ---

export function cancelBooking(
    state: SkillSwapState,
    learnerId: string,
    bookingId: string,
    now: number = Date.now(),
): EngineResult<CancelBookingResultData> {
    const booking = getBookingById(state, bookingId);
    if (!booking) {
        return {
            ok: false,
            code: "BOOKING_NOT_FOUND",
            error: "Booking not found.",
        };
    }

    if (booking.learnerId !== learnerId) {
        return {
            ok: false,
            code: "UNAUTHORIZED",
            error: "Only the learner who booked this session can cancel it.",
        };
    }

    if (booking.status === "Completed") {
        return {
            ok: false,
            code: "INVALID_STATUS",
            error: "Cannot cancel a completed session.",
        };
    }

    if (booking.status === "Cancelled") {
        return {
            ok: false,
            code: "INVALID_STATUS",
            error: "This session has already been cancelled.",
        };
    }

    const preview = getRefundPreview(booking, now);

    const updatedBooking: Booking = {
        ...booking,
        status: "Cancelled",
    };

    const updatedBookings = state.bookings.map((item) =>
        item.id === bookingId ? updatedBooking : item,
    );

    // release the exact slot so another learner can book it if still in the future
    const updatedOffers = state.offers.map((offer) => {
        if (offer.id !== booking.offerId) {
            return offer;
        }
        return {
            ...offer,
            slots: offer.slots.map((slot) =>
                slot.id === booking.slotId
                    ? { ...slot, bookedByMemberId: null }
                    : slot,
            ),
        };
    });

    const refundNote = preview.isFullRefund
        ? "Full refund (more than 2 hours before start)"
        : preview.refundAmount === 0
          ? "Cancelled under 2 hours before start (0 credits returned)"
          : `Half refund (${formatCredits(preview.refundAmount)} returned)`;

    const ledgerEntry: LedgerEntry = {
        id: `led-${state.ledger.length + 1}-${booking.id}-refund`,
        memberId: learnerId,
        type: "refund",
        amount: preview.refundAmount,
        sessionId: booking.id,
        skillTitle: booking.skillTitle,
        note: refundNote,
        timestamp: now,
    };

    const nextState: SkillSwapState = {
        ...state,
        offers: updatedOffers,
        bookings: updatedBookings,
        ledger: [...state.ledger, ledgerEntry],
    };

    const newBalance = getMemberBalance(nextState, learnerId);

    return {
        ok: true,
        state: nextState,
        message: `Cancelled "${booking.skillTitle}". ${formatCredits(preview.refundAmount)} returned to your wallet.`,
        data: {
            booking: updatedBooking,
            ledgerEntry,
            refundAmount: preview.refundAmount,
            isFullRefund: preview.isFullRefund,
            newBalance,
        },
    };
}

export function completeBooking(
    state: SkillSwapState,
    mentorId: string,
    bookingId: string,
    now: number = Date.now(),
): EngineResult<CompleteBookingResultData> {
    const booking = getBookingById(state, bookingId);
    if (!booking) {
        return {
            ok: false,
            code: "BOOKING_NOT_FOUND",
            error: "Booking not found.",
        };
    }

    if (booking.mentorId !== mentorId) {
        return {
            ok: false,
            code: "UNAUTHORIZED",
            error: "Only the mentor teaching this session can mark it completed.",
        };
    }

    const readiness = canMentorCompleteBooking(booking, now);
    if (!readiness.allowed) {
        if (booking.status === "Cancelled") {
            return {
                ok: false,
                code: "INVALID_STATUS",
                error: "Cannot mark a cancelled session as completed.",
            };
        }
        if (booking.status === "Completed") {
            return {
                ok: false,
                code: "INVALID_STATUS",
                error: "This session is already marked as completed.",
            };
        }
        return {
            ok: false,
            code: "SESSION_NOT_STARTED",
            error: "You can only mark a session as completed after its start time.",
        };
    }

    const learner = getMemberById(state, booking.learnerId);

    const updatedBooking: Booking = {
        ...booking,
        status: "Completed",
    };

    const updatedBookings = state.bookings.map((item) =>
        item.id === bookingId ? updatedBooking : item,
    );

    const ledgerEntry: LedgerEntry = {
        id: `led-${state.ledger.length + 1}-${booking.id}-earning`,
        memberId: mentorId,
        type: "earning",
        amount: booking.creditCost,
        sessionId: booking.id,
        skillTitle: booking.skillTitle,
        note: `Earned from teaching ${learner ? learner.name : "peer learner"}`,
        timestamp: now,
    };

    const nextState: SkillSwapState = {
        ...state,
        bookings: updatedBookings,
        ledger: [...state.ledger, ledgerEntry],
    };

    const mentorNewBalance = getMemberBalance(nextState, mentorId);

    return {
        ok: true,
        state: nextState,
        message: `Session marked complete. ${formatCredits(booking.creditCost)} added to your wallet.`,
        data: {
            booking: updatedBooking,
            ledgerEntry,
            mentorNewBalance,
        },
    };
}

export function rateCompletedBooking(
    state: SkillSwapState,
    learnerId: string,
    bookingId: string,
    rating: number,
): EngineResult<RateBookingResultData> {
    const booking = getBookingById(state, bookingId);
    if (!booking) {
        return {
            ok: false,
            code: "BOOKING_NOT_FOUND",
            error: "Booking not found.",
        };
    }

    if (booking.learnerId !== learnerId) {
        return {
            ok: false,
            code: "UNAUTHORIZED",
            error: "Only the learner who attended this session can rate it.",
        };
    }

    if (booking.status !== "Completed") {
        return {
            ok: false,
            code: "INVALID_STATUS",
            error: "You can only rate a session after it is marked Completed.",
        };
    }

    if (booking.ratingGiven !== null) {
        return {
            ok: false,
            code: "ALREADY_RATED",
            error: "You have already rated this session.",
        };
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return {
            ok: false,
            code: "INVALID_RATING",
            error: "Rating must be a whole number from 1 to 5.",
        };
    }

    const offer = getOfferById(state, booking.offerId);
    if (!offer) {
        return {
            ok: false,
            code: "OFFER_NOT_FOUND",
            error: "Skill offer not found.",
        };
    }

    const updatedBooking: Booking = {
        ...booking,
        ratingGiven: rating,
    };

    const updatedOffer: SkillOffer = {
        ...offer,
        ratings: [...offer.ratings, rating],
    };

    const nextState: SkillSwapState = {
        ...state,
        bookings: state.bookings.map((item) =>
            item.id === bookingId ? updatedBooking : item,
        ),
        offers: state.offers.map((item) =>
            item.id === offer.id ? updatedOffer : item,
        ),
    };

    const newAverageRating = getOfferAverageRating(updatedOffer);

    return {
        ok: true,
        state: nextState,
        message: `Rated "${booking.skillTitle}" ${rating}/5 stars.`,
        data: {
            booking: updatedBooking,
            offer: updatedOffer,
            newAverageRating,
        },
    };
}

export function createSkillOffer(
    state: SkillSwapState,
    mentorId: string,
    input: CreateOfferInput,
    now: number = Date.now(),
): EngineResult<CreateOfferResultData> {
    const mentor = getMemberById(state, mentorId);
    if (!mentor) {
        return {
            ok: false,
            code: "MEMBER_NOT_FOUND",
            error: "Mentor account not found.",
        };
    }

    const trimmedTitle = input.title.trim();
    if (trimmedTitle.length < 3) {
        return {
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Skill title must be at least 3 characters.",
        };
    }

    const trimmedDescription = input.description.trim();
    if (trimmedDescription.length < 10) {
        return {
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Description must be at least 10 characters.",
        };
    }

    if (!VALID_CATEGORIES.includes(input.category)) {
        return {
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Please choose a valid skill category.",
        };
    }

    if (!VALID_LEVELS.includes(input.level)) {
        return {
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Please choose a valid skill level.",
        };
    }

    if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
        return {
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Session duration must be either 30 or 60 minutes.",
        };
    }

    if (
        !Number.isInteger(input.creditCost) ||
        input.creditCost < 1 ||
        input.creditCost > 5
    ) {
        return {
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Credit cost must be a whole number from 1 to 5.",
        };
    }

    if (input.slotStartTimes.length === 0) {
        return {
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Please add at least one time slot.",
        };
    }

    const maxAllowedTime = now + MAX_OFFER_WINDOW_MS;
    const seenStartTimes = new Set<number>();

    for (const startTime of input.slotStartTimes) {
        if (!Number.isFinite(startTime)) {
            return {
                ok: false,
                code: "INVALID_OFFER_INPUT",
                error: "Each time slot must have a valid date and time.",
            };
        }
        if (startTime <= now) {
            return {
                ok: false,
                code: "INVALID_OFFER_INPUT",
                error: "All time slots must be in the future.",
            };
        }
        if (startTime > maxAllowedTime) {
            return {
                ok: false,
                code: "INVALID_OFFER_INPUT",
                error: "Time slots must be scheduled within the next 7 days.",
            };
        }
        if (seenStartTimes.has(startTime)) {
            return {
                ok: false,
                code: "INVALID_OFFER_INPUT",
                error: "Duplicate time slots are not allowed.",
            };
        }
        const conflict = findOverlappingActiveBooking(
            state,
            mentorId,
            startTime,
            input.durationMinutes,
        );
        if (conflict) {
            return {
                ok: false,
                code: "TIME_OVERLAP",
                error: `Schedule conflict: this slot overlaps with your booked session "${conflict.skillTitle}".`,
            };
        }
        seenStartTimes.add(startTime);
    }

    const offerId = `offer-${state.offers.length + 1}-${now}`;
    const sortedStartTimes = [...input.slotStartTimes].sort((a, b) => a - b);
    const durationMs = input.durationMinutes * 60_000;
    for (let i = 0; i < sortedStartTimes.length - 1; i += 1) {
        if (sortedStartTimes[i] + durationMs > sortedStartTimes[i + 1]) {
            return {
                ok: false,
                code: "INVALID_OFFER_INPUT",
                error: "Time slots within the same offer cannot overlap each other.",
            };
        }
    }

    const slots: TimeSlot[] = sortedStartTimes.map((startTime, index) => ({
        id: `${offerId}-slot-${index + 1}`,
        offerId,
        startTime,
        bookedByMemberId: null,
    }));

    const newOffer: SkillOffer = {
        id: offerId,
        mentorId,
        title: trimmedTitle,
        description: trimmedDescription,
        category: input.category,
        level: input.level,
        durationMinutes: input.durationMinutes as SessionDuration,
        creditCost: input.creditCost as CreditCost,
        ratings: [],
        slots,
    };

    const nextState: SkillSwapState = {
        ...state,
        offers: [...state.offers, newOffer],
    };

    return {
        ok: true,
        state: nextState,
        message: `Published "${trimmedTitle}" with ${slots.length} open ${slots.length === 1 ? "slot" : "slots"}.`,
        data: {
            offer: newOffer,
        },
    };
}

export function switchActiveMember(
    state: SkillSwapState,
    memberId: string,
): EngineResult {
    const member = getMemberById(state, memberId);
    if (!member) {
        return {
            ok: false,
            code: "MEMBER_NOT_FOUND",
            error: "Member account not found.",
        };
    }

    return {
        ok: true,
        state: {
            ...state,
            activeMemberId: memberId,
        },
        message: `Switched active member to ${member.name}.`,
    };
}
