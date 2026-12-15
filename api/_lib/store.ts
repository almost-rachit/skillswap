import { Redis } from "@upstash/redis";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createInitialState } from "../../src/data/seed";
import type { EngineResult, SkillSwapState } from "../../src/types";

const STATE_REDIS_KEY = "skillswap:state:v1";
const IDEM_KEY_PREFIX = "skillswap:idem:";
const IDEM_TTL_SECONDS = 86_400;

function getRedisCredentials(): { url: string; token: string } | null {
    const url =
        process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
    const token =
        process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

    if (!url || !token) {
        return null;
    }
    return { url, token };
}

export function isRedisConfigured(): boolean {
    return getRedisCredentials() !== null;
}

function createRedisClient(): Redis | null {
    const creds = getRedisCredentials();
    if (!creds) {
        return null;
    }
    return new Redis({ url: creds.url, token: creds.token });
}

export function parseJsonBody<T>(req: VercelRequest): T | null {
    if (req.body === undefined || req.body === null) {
        return null;
    }
    if (typeof req.body === "string") {
        try {
            return JSON.parse(req.body) as T;
        } catch {
            return null;
        }
    }
    if (typeof req.body === "object") {
        return req.body as T;
    }
    return null;
}

export function sendMethodNotAllowed(
    res: VercelResponse,
    allowedMethod: "GET" | "POST",
) {
    res.setHeader("Allow", allowedMethod);
    return res.status(405).json({
        ok: false,
        error: `Method not allowed. Use ${allowedMethod}.`,
    });
}

export function sendStorageUnavailable(res: VercelResponse) {
    return res.status(503).json({
        ok: false,
        error: "Remote persistence is unavailable. Falling back to local mode.",
    });
}

export async function readOrSeedRemoteState(): Promise<SkillSwapState | null> {
    const redis = createRedisClient();
    if (!redis) {
        return null;
    }

    const stored = await redis.get<SkillSwapState>(STATE_REDIS_KEY);
    if (
        stored &&
        Array.isArray(stored.members) &&
        stored.members.length > 0 &&
        Array.isArray(stored.offers) &&
        Array.isArray(stored.bookings) &&
        Array.isArray(stored.ledger)
    ) {
        return {
            ...stored,
            version: stored.version ?? 1,
        };
    }

    const now = Date.now();
    const initial: SkillSwapState = {
        ...createInitialState(now),
        version: 1,
        updatedAt: now,
    };
    await redis.set(STATE_REDIS_KEY, initial);
    return initial;
}

export async function runRemoteMutation<T>(
    idempotencyKey: string,
    expectedVersion: number,
    mutate: (currentState: SkillSwapState, now: number) => EngineResult<T>,
): Promise<{ status: number; body: EngineResult<T> } | null> {
    const redis = createRedisClient();
    if (!redis) {
        return null;
    }

    if (idempotencyKey) {
        const cached = await redis.get<EngineResult<T>>(
            `${IDEM_KEY_PREFIX}${idempotencyKey}`,
        );
        if (cached) {
            return {
                status: cached.ok ? 200 : 400,
                body: cached,
            };
        }
    }

    const currentState = await readOrSeedRemoteState();
    if (!currentState) {
        return null;
    }

    const currentVersion = currentState.version ?? 1;
    if (expectedVersion !== currentVersion) {
        return {
            status: 409,
            body: {
                ok: false,
                code: "VERSION_CONFLICT",
                error: `State version conflict: expected v${expectedVersion}, found v${currentVersion}.`,
            },
        };
    }

    const now = Date.now();
    const result = mutate(currentState, now);

    if (result.ok) {
        const nextState: SkillSwapState = {
            ...result.state,
            version: currentVersion + 1,
            updatedAt: now,
        };
        await redis.set(STATE_REDIS_KEY, nextState);

        const successBody: EngineResult<T> = {
            ...result,
            state: nextState,
        };
        if (idempotencyKey) {
            await redis.set(`${IDEM_KEY_PREFIX}${idempotencyKey}`, successBody, {
                ex: IDEM_TTL_SECONDS,
            });
        }
        return {
            status: 200,
            body: successBody,
        };
    }

    if (idempotencyKey) {
        await redis.set(`${IDEM_KEY_PREFIX}${idempotencyKey}`, result, {
            ex: IDEM_TTL_SECONDS,
        });
    }
    return {
        status: 400,
        body: result,
    };
}

export async function resetRemoteState(): Promise<SkillSwapState | null> {
    const redis = createRedisClient();
    if (!redis) {
        return null;
    }

    const now = Date.now();
    const fresh: SkillSwapState = {
        ...createInitialState(now),
        version: 1,
        updatedAt: now,
    };
    await redis.set(STATE_REDIS_KEY, fresh);
    return fresh;
}
