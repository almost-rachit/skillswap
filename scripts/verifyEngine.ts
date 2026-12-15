import { createInitialState } from "../src/data/seed";
import {
    auditSystemCredits,
    bookSession,
    cancelBooking,
    completeBooking,
    createSkillOffer,
    getMemberBalance,
    getOfferById,
    isOfferFullyBooked,
    queryMarketplaceOffers,
    rateCompletedBooking,
} from "../src/engine/engine";

interface CheckReport {
    id: number;
    title: string;
    passed: boolean;
    detail: string;
}

const FIXED_NOW = Date.UTC(2026, 11, 15, 10, 0, 0);
const reports: CheckReport[] = [];

function runCheck(id: number, title: string, fn: () => string) {
    try {
        const detail = fn();
        reports.push({ id, title, passed: true, detail });
    } catch (error) {
        const message =
            error instanceof Error ? error.message : String(error);
        reports.push({ id, title, passed: false, detail: message });
    }
}

function assert(condition: boolean, message: string): asserts condition {
    if (!condition) {
        throw new Error(message);
    }
}

const base = createInitialState(FIXED_NOW);

// 1. Aarav books 3-credit future open slot
runCheck(1, "Book 3-credit future open slot (Aarav, 10 cr)", () => {
    const res = bookSession(base, "mem-aarav", "offer-4", "slot-4-1", FIXED_NOW);
    assert(res.ok && res.data !== undefined, "Expected booking to succeed.");
    assert(
        res.data.newBalance === 7,
        `Expected balance 7, got ${res.data.newBalance}.`,
    );
    assert(
        res.data.ledgerEntry.amount === -3,
        `Expected ledger -3, got ${res.data.ledgerEntry.amount}.`,
    );
    const audit = auditSystemCredits(res.state);
    assert(audit.isHealthy, `Audit issues: ${audit.issues.join("; ")}`);
    return `${res.data.booking.id} created, balance=7, audit=healthy`;
});

// 2. Priya (4 cr) attempts 5-credit offer
runCheck(2, "Insufficient credits block (Priya 4 cr vs 5 cr)", () => {
    const res = bookSession(base, "mem-priya", "offer-3", "slot-3-1", FIXED_NOW);
    assert(
        !res.ok && res.code === "INSUFFICIENT_CREDITS",
        `Expected INSUFFICIENT_CREDITS, got ${res.ok ? "ok" : res.code}.`,
    );
    return `${res.code}: ${res.error}`;
});

// 3. Self-booking block
runCheck(3, "Self-booking block (OWN_OFFER)", () => {
    const res = bookSession(base, "mem-aarav", "offer-1", "slot-1-2", FIXED_NOW);
    assert(
        !res.ok && res.code === "OWN_OFFER",
        `Expected OWN_OFFER, got ${res.ok ? "ok" : res.code}.`,
    );
    return `${res.code}: ${res.error}`;
});

// 4. Already-taken slot block
runCheck(4, "Already-taken slot block (SLOT_UNAVAILABLE)", () => {
    const res = bookSession(base, "mem-aarav", "offer-8", "slot-8-1", FIXED_NOW);
    assert(
        !res.ok && res.code === "SLOT_UNAVAILABLE",
        `Expected SLOT_UNAVAILABLE, got ${res.ok ? "ok" : res.code}.`,
    );
    return `${res.code}: ${res.error}`;
});

// 5. Past slot block
runCheck(5, "Past slot block (SLOT_IN_PAST)", () => {
    const res = bookSession(base, "mem-rohan", "offer-2", "slot-2-1", FIXED_NOW);
    assert(
        !res.ok && res.code === "SLOT_IN_PAST",
        `Expected SLOT_IN_PAST, got ${res.ok ? "ok" : res.code}.`,
    );
    return `${res.code}: ${res.error}`;
});

// 6. 3 active bookings cap
runCheck(6, "Max 3 active bookings cap (BOOKING_LIMIT_REACHED)", () => {
    const third = bookSession(base, "mem-priya", "offer-2", "slot-2-2", FIXED_NOW);
    assert(third.ok, "Expected Priya's 3rd booking (1 cr) to succeed.");
    const fourth = bookSession(
        third.state,
        "mem-priya",
        "offer-10",
        "slot-10-1",
        FIXED_NOW,
    );
    assert(
        !fourth.ok && fourth.code === "BOOKING_LIMIT_REACHED",
        `Expected BOOKING_LIMIT_REACHED, got ${fourth.ok ? "ok" : fourth.code}.`,
    );
    return `${fourth.code}: ${fourth.error}`;
});

// 7. Overlapping time slots block
runCheck(7, "Time overlap block (TIME_OVERLAP)", () => {
    const first = bookSession(base, "mem-rohan", "offer-1", "slot-1-2", FIXED_NOW);
    assert(first.ok, "Expected Rohan's +24h 60m booking to succeed.");
    const overlap = bookSession(
        first.state,
        "mem-rohan",
        "offer-6",
        "slot-6-1",
        FIXED_NOW,
    );
    assert(
        !overlap.ok && overlap.code === "TIME_OVERLAP",
        `Expected TIME_OVERLAP, got ${overlap.ok ? "ok" : overlap.code}.`,
    );
    return `${overlap.code}: ${overlap.error}`;
});

// 8. Cancel >= 2h session (full refund + slot reopen)
runCheck(8, "Cancel +5h session -> full +3 refund & slot reopen", () => {
    const res = cancelBooking(base, "mem-priya", "BK-1003", FIXED_NOW);
    assert(res.ok && res.data !== undefined, "Expected cancellation to succeed.");
    assert(
        res.data.refundAmount === 3 && res.data.isFullRefund,
        `Expected full +3 refund, got ${res.data.refundAmount}.`,
    );
    const offer13 = getOfferById(res.state, "offer-13");
    const slot = offer13?.slots.find((s) => s.id === "slot-13-1");
    assert(slot?.bookedByMemberId === null, "Expected slot-13-1 to reopen.");
    const audit = auditSystemCredits(res.state);
    assert(audit.isHealthy, `Audit issues: ${audit.issues.join("; ")}`);
    return `refund=+3, newBalance=${res.data.newBalance}, slotReopened=true`;
});

// 9. Cancel < 2h session (50% rounded down + slot reopen)
runCheck(9, "Cancel +50m session -> 50% rounded-down +1 refund", () => {
    const res = cancelBooking(base, "mem-priya", "BK-1002", FIXED_NOW);
    assert(res.ok && res.data !== undefined, "Expected cancellation to succeed.");
    assert(
        res.data.refundAmount === 1 && !res.data.isFullRefund,
        `Expected +1 partial refund, got ${res.data.refundAmount}.`,
    );
    const offer8 = getOfferById(res.state, "offer-8");
    const slot = offer8?.slots.find((s) => s.id === "slot-8-1");
    assert(slot?.bookedByMemberId === null, "Expected slot-8-1 to reopen.");
    const audit = auditSystemCredits(res.state);
    assert(audit.isHealthy, `Audit issues: ${audit.issues.join("; ")}`);
    return `refund=+1, newBalance=${res.data.newBalance}, slotReopened=true`;
});

// 10. Attempt to cancel Completed session
runCheck(10, "Cancel Completed session blocked (INVALID_STATUS)", () => {
    const res = cancelBooking(base, "mem-ananya", "BK-1004", FIXED_NOW);
    assert(
        !res.ok && res.code === "INVALID_STATUS",
        `Expected INVALID_STATUS, got ${res.ok ? "ok" : res.code}.`,
    );
    return `${res.code}: ${res.error}`;
});

// 11. Mentor marks future session Completed before start time
runCheck(11, "Pre-start mentor completion blocked (SESSION_NOT_STARTED)", () => {
    const res = completeBooking(base, "mem-rohan", "BK-1002", FIXED_NOW);
    assert(
        !res.ok && res.code === "SESSION_NOT_STARTED",
        `Expected SESSION_NOT_STARTED, got ${res.ok ? "ok" : res.code}.`,
    );
    return `${res.code}: ${res.error}`;
});

// 12. Aarav marks started session BK-1001 Completed -> +2 cr payout
runCheck(12, "Post-start mentor completion pays +2 cr (BK-1001)", () => {
    const beforeBalance = getMemberBalance(base, "mem-aarav");
    const res = completeBooking(base, "mem-aarav", "BK-1001", FIXED_NOW);
    assert(res.ok && res.data !== undefined, "Expected completion to succeed.");
    assert(
        beforeBalance === 10 && res.data.mentorNewBalance === 12,
        `Expected 10 -> 12, got ${beforeBalance} -> ${res.data.mentorNewBalance}.`,
    );
    assert(
        res.data.ledgerEntry.type === "earning" &&
            res.data.ledgerEntry.amount === 2,
        "Expected +2 earning ledger entry.",
    );
    const audit = auditSystemCredits(res.state);
    assert(audit.isHealthy, `Audit issues: ${audit.issues.join("; ")}`);
    return `balance ${beforeBalance} -> ${res.data.mentorNewBalance}, audit=healthy`;
});

// 13. Mentor marks Cancelled session Completed -> blocked
runCheck(13, "Complete Cancelled session blocked (INVALID_STATUS)", () => {
    const cancelled = cancelBooking(base, "mem-priya", "BK-1002", FIXED_NOW);
    assert(cancelled.ok, "Expected setup cancellation to succeed.");
    const res = completeBooking(
        cancelled.state,
        "mem-rohan",
        "BK-1002",
        FIXED_NOW + 2 * 3_600_000,
    );
    assert(
        !res.ok && res.code === "INVALID_STATUS",
        `Expected INVALID_STATUS, got ${res.ok ? "ok" : res.code}.`,
    );
    return `${res.code}: ${res.error}`;
});

// 14. One-time rating + repeat rating blocked
runCheck(14, "One-time rating updates avg & blocks repeat (ALREADY_RATED)", () => {
    const first = rateCompletedBooking(base, "mem-ananya", "BK-1004", 4);
    assert(
        first.ok && first.data !== undefined,
        "Expected first rating to succeed.",
    );
    assert(
        first.data.offer.ratings.length === 3 &&
            Math.abs(first.data.newAverageRating - 14 / 3) < 1e-9,
        `Unexpected rating avg ${first.data.newAverageRating}.`,
    );
    const second = rateCompletedBooking(
        first.state,
        "mem-ananya",
        "BK-1004",
        5,
    );
    assert(
        !second.ok && second.code === "ALREADY_RATED",
        `Expected ALREADY_RATED, got ${second.ok ? "ok" : second.code}.`,
    );
    return `newAvg=${first.data.newAverageRating.toFixed(2)}, repeat=${second.code}`;
});

// 15. Offer creation validation (0 slots rejected, valid accepted)
runCheck(15, "Offer creation rejects 0 slots & accepts valid offer", () => {
    const invalid = createSkillOffer(
        base,
        "mem-aarav",
        {
            title: "React Hooks Deep Dive",
            description: "Learn custom hooks and memoization patterns cleanly.",
            category: "Programming",
            level: "Intermediate",
            durationMinutes: 30,
            creditCost: 2,
            slotStartTimes: [],
        },
        FIXED_NOW,
    );
    assert(
        !invalid.ok && invalid.code === "INVALID_OFFER_INPUT",
        `Expected INVALID_OFFER_INPUT, got ${invalid.ok ? "ok" : invalid.code}.`,
    );
    const valid = createSkillOffer(
        base,
        "mem-aarav",
        {
            title: "React Hooks Deep Dive",
            description: "Learn custom hooks and memoization patterns cleanly.",
            category: "Programming",
            level: "Intermediate",
            durationMinutes: 30,
            creditCost: 2,
            slotStartTimes: [FIXED_NOW + 4 * 3_600_000],
        },
        FIXED_NOW,
    );
    assert(
        valid.ok && valid.data !== undefined && valid.data.offer.slots.length === 1,
        "Expected valid offer creation to succeed with 1 slot.",
    );
    return `0-slots=${invalid.code}, valid=${valid.data.offer.id}`;
});

// 16. Fully Booked check + combined Marketplace query
runCheck(16, "Fully Booked offer-12 & combined Marketplace query", () => {
    const offer12 = getOfferById(base, "offer-12");
    assert(offer12 !== undefined, "Expected offer-12 in seed.");
    assert(
        isOfferFullyBooked(offer12, FIXED_NOW),
        "Expected offer-12 to be Fully Booked.",
    );
    const combined = queryMarketplaceOffers(
        base,
        {
            search: "rohan",
            category: "Academics",
            level: "Intermediate",
            sortBy: "cost-asc",
        },
        FIXED_NOW,
    );
    assert(
        combined.length === 1 && combined[0].id === "offer-9",
        `Expected [offer-9], got ${combined.map((o) => o.id).join(",")}.`,
    );
    const designSorted = queryMarketplaceOffers(
        base,
        {
            search: "",
            category: "Design",
            level: "All",
            sortBy: "cost-desc",
        },
        FIXED_NOW,
    );
    assert(
        designSorted.map((o) => o.id).join(",") === "offer-14,offer-4,offer-5",
        `Unexpected Design sort order: ${designSorted.map((o) => o.id).join(",")}.`,
    );
    return `offer-12=fullyBooked, combined=[offer-9], designCostDesc=[offer-14,offer-4,offer-5]`;
});

console.log("\nSkillSwap 16-Check Engine Verification Report");
console.log("=".repeat(78));
for (const r of reports) {
    const status = r.passed ? "PASS" : "FAIL";
    console.log(
        `[${status}] #${String(r.id).padStart(2, "0")} ${r.title} :: ${r.detail}`,
    );
}
console.log("=".repeat(78));

const passedCount = reports.filter((r) => r.passed).length;
console.log(`Summary: ${passedCount}/${reports.length} checks passed.`);

if (passedCount !== reports.length) {
    process.exitCode = 1;
}
