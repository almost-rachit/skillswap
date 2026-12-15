import { createInitialState } from "../data/seed";
import type { SkillSwapState } from "../types";

export const STORAGE_KEY = "skillswap_state_v1";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

// validates the persisted JSON shape before trusting it in app state
export function isValidPersistedState(value: unknown): value is SkillSwapState {
    if (!isRecord(value)) {
        return false;
    }

    if (!Array.isArray(value.members) || value.members.length === 0) {
        return false;
    }

    const hasValidMembers = value.members.every(
        (member) =>
            isRecord(member) &&
            typeof member.id === "string" &&
            member.id.length > 0 &&
            typeof member.name === "string",
    );
    if (!hasValidMembers) {
        return false;
    }

    if (
        !Array.isArray(value.offers) ||
        !Array.isArray(value.bookings) ||
        !Array.isArray(value.ledger)
    ) {
        return false;
    }

    if (typeof value.activeMemberId !== "string") {
        return false;
    }

    const activeMemberExists = value.members.some(
        (member) => isRecord(member) && member.id === value.activeMemberId,
    );
    if (!activeMemberExists) {
        return false;
    }

    if (
        typeof value.nextBookingNumber !== "number" ||
        !Number.isFinite(value.nextBookingNumber)
    ) {
        return false;
    }

    return true;
}

export function saveState(state: SkillSwapState): boolean {
    if (typeof window === "undefined") {
        return false;
    }
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
    } catch {
        return false;
    }
}

export function loadState(): SkillSwapState {
    if (typeof window !== "undefined") {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw !== null) {
                const parsed: unknown = JSON.parse(raw);
                if (isValidPersistedState(parsed)) {
                    return {
                        ...parsed,
                        version: parsed.version ?? 1,
                    };
                }
            }
        } catch {
            // fall through to seed initialization on corrupt storage or blocked access
        }
    }

    const freshState: SkillSwapState = {
        ...createInitialState(Date.now()),
        version: 1,
        updatedAt: Date.now(),
    };
    saveState(freshState);
    return freshState;
}

export function resetStoredState(): SkillSwapState {
    if (typeof window !== "undefined") {
        try {
            window.localStorage.removeItem(STORAGE_KEY);
        } catch {
            // ignore storage removal failure and still return fresh seed state
        }
    }

    const now = Date.now();
    const freshState: SkillSwapState = {
        ...createInitialState(now),
        version: 1,
        updatedAt: now,
    };
    saveState(freshState);
    return freshState;
}
