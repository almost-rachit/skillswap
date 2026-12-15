// shared starting balance for every peer on initial load or demo reset
export const STARTING_CREDITS = 10;

// maximum concurrent Booked sessions a learner may hold
export const MAX_ACTIVE_BOOKINGS = 3;

export type SkillCategory =
    | "Programming"
    | "Design"
    | "Music"
    | "Academics"
    | "Languages"
    | "Productivity";

export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

export type SessionDuration = 30 | 60;

export type CreditCost = 1 | 2 | 3 | 4 | 5;

export type BookingStatus = "Booked" | "Completed" | "Cancelled";

export type LedgerEntryType = "booking" | "refund" | "earning";

// balance is never stored on Member; it is always derived from STARTING_CREDITS + ledger entries
export interface Member {
    id: string;
    name: string;
    major: string;
    year: string;
    bio: string;
}

export interface TimeSlot {
    id: string;
    offerId: string;
    startTime: number;
    bookedByMemberId: string | null;
}

export interface SkillOffer {
    id: string;
    mentorId: string;
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: SessionDuration;
    creditCost: CreditCost;
    ratings: number[];
    slots: TimeSlot[];
}

export interface Booking {
    id: string;
    offerId: string;
    slotId: string;
    learnerId: string;
    mentorId: string;
    skillTitle: string;
    startTime: number;
    durationMinutes: SessionDuration;
    creditCost: CreditCost;
    status: BookingStatus;
    createdAt: number;
    ratingGiven: number | null;
}

export interface LedgerEntry {
    id: string;
    memberId: string;
    type: LedgerEntryType;
    amount: number;
    sessionId: string;
    skillTitle: string;
    note: string;
    timestamp: number;
}

export interface SkillSwapState {
    members: Member[];
    offers: SkillOffer[];
    bookings: Booking[];
    ledger: LedgerEntry[];
    activeMemberId: string;
    nextBookingNumber: number;
    version?: number;
    updatedAt?: number;
}

// error codes shared across validation and phase 4-5 mutation handlers
export type EngineErrorCode =
    | "MEMBER_NOT_FOUND"
    | "OFFER_NOT_FOUND"
    | "SLOT_NOT_FOUND"
    | "OWN_OFFER"
    | "SLOT_UNAVAILABLE"
    | "SLOT_IN_PAST"
    | "BOOKING_LIMIT_REACHED"
    | "INSUFFICIENT_CREDITS"
    | "TIME_OVERLAP"
    | "BOOKING_NOT_FOUND"
    | "INVALID_STATUS"
    | "SESSION_NOT_STARTED"
    | "ALREADY_RATED"
    | "INVALID_RATING"
    | "INVALID_OFFER_INPUT"
    | "UNAUTHORIZED"
    | "VERSION_CONFLICT";

export type EngineResult<T = undefined> =
    | { ok: true; state: SkillSwapState; message: string; data?: T }
    | { ok: false; code: EngineErrorCode; error: string };

export interface WalletSummary {
    startingCredits: number;
    totalSpent: number;
    totalRefunded: number;
    totalEarned: number;
    netChange: number;
    currentBalance: number;
    isReconciled: boolean;
    transactionCount: number;
}

export interface SystemCreditAudit {
    isHealthy: boolean;
    memberBalances: Record<string, number>;
    issues: string[];
}

export type MarketplaceSort =
    | "cost-asc"
    | "cost-desc"
    | "rating-desc"
    | "slots-desc";

export interface MarketplaceFilters {
    search: string;
    category: SkillCategory | "All";
    level: SkillLevel | "All";
    sortBy: MarketplaceSort;
}

export interface RefundPreview {
    hoursUntilStart: number;
    isFullRefund: boolean;
    refundAmount: number;
    explanation: string;
}

export interface RecommendedOffer {
    offer: SkillOffer;
    reason: string;
    openSlotsCount: number;
    averageRating: number;
}

export interface MentorLeaderboardEntry {
    mentor: Member;
    completedSessions: number;
    averageRating: number;
    totalCreditsEarned: number;
    activeOffersCount: number;
}

export type BookingEligibility =
    | { eligible: true }
    | {
          eligible: false;
          code: EngineErrorCode;
          reason: string;
          conflictingBookingId?: string;
      };

export interface BookSessionResultData {
    booking: Booking;
    ledgerEntry: LedgerEntry;
    newBalance: number;
}

export interface CancelBookingResultData {
    booking: Booking;
    ledgerEntry: LedgerEntry;
    refundAmount: number;
    isFullRefund: boolean;
    newBalance: number;
}

export interface CompleteBookingResultData {
    booking: Booking;
    ledgerEntry: LedgerEntry;
    mentorNewBalance: number;
}

export interface RateBookingResultData {
    booking: Booking;
    offer: SkillOffer;
    newAverageRating: number;
}

export interface CreateOfferInput {
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: number;
    creditCost: number;
    slotStartTimes: number[];
}

export interface CreateOfferResultData {
    offer: SkillOffer;
}

// backend-ready async request payloads and status contracts
export interface BookSessionPayload {
    memberId: string;
    offerId: string;
    slotId: string;
    idempotencyKey: string;
    expectedVersion: number;
}

export interface CancelBookingPayload {
    memberId: string;
    bookingId: string;
    idempotencyKey: string;
    expectedVersion: number;
}

export interface CompleteBookingPayload {
    memberId: string;
    bookingId: string;
    idempotencyKey: string;
    expectedVersion: number;
}

export interface RateBookingPayload {
    memberId: string;
    bookingId: string;
    rating: number;
    idempotencyKey: string;
    expectedVersion: number;
}

export interface CreateOfferPayload {
    memberId: string;
    input: CreateOfferInput;
    idempotencyKey: string;
    expectedVersion: number;
}

export type BackendMode = "local" | "api";

export interface BackendStatus {
    mode: BackendMode;
    connected: boolean;
    lastSyncedAt: number | null;
    version: number;
}
