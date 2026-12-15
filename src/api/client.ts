import {
    bookSession,
    cancelBooking,
    completeBooking,
    createSkillOffer,
    rateCompletedBooking,
} from "../engine/engine";
import { loadState, resetStoredState, saveState } from "../engine/storage";
import type {
    BackendMode,
    BookSessionPayload,
    BookSessionResultData,
    CancelBookingPayload,
    CancelBookingResultData,
    CompleteBookingPayload,
    CompleteBookingResultData,
    CreateOfferPayload,
    CreateOfferResultData,
    EngineResult,
    RateBookingPayload,
    RateBookingResultData,
    SkillSwapState,
} from "../types";

export interface HealthCheckResult {
    ok: boolean;
    mode: BackendMode;
    connected: boolean;
    version: number;
    timestamp: number;
}

const idempotencyCache = new Map<string, EngineResult<unknown>>();
let apiConnected = true;

export function getConfiguredBackendMode(): BackendMode {
    const useApi =
        typeof import.meta !== "undefined" &&
        import.meta.env &&
        import.meta.env.VITE_USE_API_BACKEND === "true";
    return useApi ? "api" : "local";
}

export function getApiConnectionState(): boolean {
    return getConfiguredBackendMode() === "local" ? true : apiConnected;
}

export function createIdempotencyKey(action: string): string {
    if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
    ) {
        return `${action}-${crypto.randomUUID()}`;
    }
    const randomPart = Math.random().toString(36).slice(2, 10);
    return `${action}-${Date.now()}-${randomPart}`;
}

function runLocalMutation<T>(
    idempotencyKey: string,
    expectedVersion: number,
    mutate: (currentState: SkillSwapState, now: number) => EngineResult<T>,
): EngineResult<T> {
    const cached = idempotencyCache.get(idempotencyKey);
    if (cached) {
        return cached as EngineResult<T>;
    }

    const currentState = loadState();
    const currentVersion = currentState.version ?? 1;

    if (expectedVersion !== currentVersion) {
        return {
            ok: false,
            code: "VERSION_CONFLICT",
            error: `State version conflict: expected v${expectedVersion}, found v${currentVersion}.`,
        };
    }

    const now = Date.now();
    const result = mutate(currentState, now);

    if (result.ok) {
        const versionedState: SkillSwapState = {
            ...result.state,
            version: currentVersion + 1,
            updatedAt: now,
        };
        saveState(versionedState);

        const finalResult: EngineResult<T> = {
            ...result,
            state: versionedState,
        };
        idempotencyCache.set(idempotencyKey, finalResult as EngineResult<unknown>);
        return finalResult;
    }

    idempotencyCache.set(idempotencyKey, result as EngineResult<unknown>);
    return result;
}

async function tryApiRequest<T>(
    url: string,
    options?: RequestInit,
): Promise<EngineResult<T> | null> {
    try {
        const response = await fetch(url, {
            headers: {
                "Content-Type": "application/json",
            },
            ...options,
        });

        if (response.status >= 500) {
            apiConnected = false;
            return null;
        }

        const parsed: unknown = await response.json();
        if (
            typeof parsed === "object" &&
            parsed !== null &&
            "ok" in parsed &&
            typeof (parsed as { ok: unknown }).ok === "boolean"
        ) {
            apiConnected = true;
            const typedResult = parsed as EngineResult<T>;
            if (typedResult.ok) {
                saveState(typedResult.state);
            }
            return typedResult;
        }

        apiConnected = false;
        return null;
    } catch {
        // gracefully fall back to local mode when API server is unreachable
        apiConnected = false;
        return null;
    }
}

export async function fetchState(): Promise<
    EngineResult<{ mode: BackendMode; connected: boolean }>
> {
    const mode = getConfiguredBackendMode();

    if (mode === "api") {
        const remote = await tryApiRequest<{
            mode: BackendMode;
            connected: boolean;
        }>("/api/state", { method: "GET" });
        if (remote) {
            return remote;
        }
    }

    const localState = loadState();
    return {
        ok: true,
        state: localState,
        message: "Loaded SkillSwap state.",
        data: {
            mode,
            connected: mode === "local" ? true : apiConnected,
        },
    };
}

export async function apiBookSession(
    payload: BookSessionPayload,
): Promise<EngineResult<BookSessionResultData>> {
    if (getConfiguredBackendMode() === "api") {
        const remote = await tryApiRequest<BookSessionResultData>(
            "/api/bookings",
            {
                method: "POST",
                body: JSON.stringify(payload),
            },
        );
        if (remote) {
            return remote;
        }
    }

    return runLocalMutation(
        payload.idempotencyKey,
        payload.expectedVersion,
        (currentState, now) =>
            bookSession(
                currentState,
                payload.memberId,
                payload.offerId,
                payload.slotId,
                now,
            ),
    );
}

export async function apiCancelBooking(
    payload: CancelBookingPayload,
): Promise<EngineResult<CancelBookingResultData>> {
    if (getConfiguredBackendMode() === "api") {
        const remote = await tryApiRequest<CancelBookingResultData>(
            `/api/bookings/${encodeURIComponent(payload.bookingId)}/cancel`,
            {
                method: "POST",
                body: JSON.stringify(payload),
            },
        );
        if (remote) {
            return remote;
        }
    }

    return runLocalMutation(
        payload.idempotencyKey,
        payload.expectedVersion,
        (currentState, now) =>
            cancelBooking(
                currentState,
                payload.memberId,
                payload.bookingId,
                now,
            ),
    );
}

export async function apiCompleteBooking(
    payload: CompleteBookingPayload,
): Promise<EngineResult<CompleteBookingResultData>> {
    if (getConfiguredBackendMode() === "api") {
        const remote = await tryApiRequest<CompleteBookingResultData>(
            `/api/bookings/${encodeURIComponent(payload.bookingId)}/complete`,
            {
                method: "POST",
                body: JSON.stringify(payload),
            },
        );
        if (remote) {
            return remote;
        }
    }

    return runLocalMutation(
        payload.idempotencyKey,
        payload.expectedVersion,
        (currentState, now) =>
            completeBooking(
                currentState,
                payload.memberId,
                payload.bookingId,
                now,
            ),
    );
}

export async function apiRateBooking(
    payload: RateBookingPayload,
): Promise<EngineResult<RateBookingResultData>> {
    if (getConfiguredBackendMode() === "api") {
        const remote = await tryApiRequest<RateBookingResultData>(
            `/api/bookings/${encodeURIComponent(payload.bookingId)}/rate`,
            {
                method: "POST",
                body: JSON.stringify(payload),
            },
        );
        if (remote) {
            return remote;
        }
    }

    return runLocalMutation(
        payload.idempotencyKey,
        payload.expectedVersion,
        (currentState) =>
            rateCompletedBooking(
                currentState,
                payload.memberId,
                payload.bookingId,
                payload.rating,
            ),
    );
}

export async function apiCreateOffer(
    payload: CreateOfferPayload,
): Promise<EngineResult<CreateOfferResultData>> {
    if (getConfiguredBackendMode() === "api") {
        const remote = await tryApiRequest<CreateOfferResultData>(
            "/api/offers",
            {
                method: "POST",
                body: JSON.stringify(payload),
            },
        );
        if (remote) {
            return remote;
        }
    }

    return runLocalMutation(
        payload.idempotencyKey,
        payload.expectedVersion,
        (currentState, now) =>
            createSkillOffer(currentState, payload.memberId, payload.input, now),
    );
}

export async function apiResetDemo(): Promise<EngineResult> {
    if (getConfiguredBackendMode() === "api") {
        const remote = await tryApiRequest<undefined>("/api/reset", {
            method: "POST",
            body: JSON.stringify({
                idempotencyKey: createIdempotencyKey("reset"),
            }),
        });
        if (remote) {
            idempotencyCache.clear();
            return remote;
        }
    }

    idempotencyCache.clear();
    const freshState = resetStoredState();
    return {
        ok: true,
        state: freshState,
        message:
            "Demo reset: restored starting members, credits, and fresh time slots.",
    };
}

export async function fetchHealth(): Promise<HealthCheckResult> {
    const mode = getConfiguredBackendMode();

    if (mode === "api") {
        try {
            const response = await fetch("/api/health");
            if (response.ok) {
                const payload = (await response.json()) as Partial<HealthCheckResult>;
                apiConnected = true;
                return {
                    ok: true,
                    mode,
                    connected: true,
                    version: payload.version ?? (loadState().version ?? 1),
                    timestamp: payload.timestamp ?? Date.now(),
                };
            }
            apiConnected = false;
        } catch {
            apiConnected = false;
        }
    }

    const localState = loadState();
    return {
        ok: true,
        mode,
        connected: mode === "local" ? true : apiConnected,
        version: localState.version ?? 1,
        timestamp: Date.now(),
    };
}
