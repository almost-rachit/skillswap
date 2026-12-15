import type { VercelRequest, VercelResponse } from "@vercel/node";
import { bookSession } from "../../src/engine/engine";
import type { BookSessionPayload } from "../../src/types";
import {
    isRedisConfigured,
    parseJsonBody,
    runRemoteMutation,
    sendMethodNotAllowed,
    sendStorageUnavailable,
} from "../_lib/store";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "POST") {
        return sendMethodNotAllowed(res, "POST");
    }

    if (!isRedisConfigured()) {
        return sendStorageUnavailable(res);
    }

    const payload = parseJsonBody<BookSessionPayload>(req);
    if (
        !payload ||
        typeof payload.memberId !== "string" ||
        typeof payload.offerId !== "string" ||
        typeof payload.slotId !== "string"
    ) {
        return res.status(400).json({
            ok: false,
            code: "INVALID_STATUS",
            error: "Missing booking request fields.",
        });
    }

    try {
        const outcome = await runRemoteMutation(
            payload.idempotencyKey ?? "",
            payload.expectedVersion ?? 1,
            (currentState, now) =>
                bookSession(
                    currentState,
                    payload.memberId,
                    payload.offerId,
                    payload.slotId,
                    now,
                ),
        );
        if (!outcome) {
            return sendStorageUnavailable(res);
        }
        return res.status(outcome.status).json(outcome.body);
    } catch {
        return sendStorageUnavailable(res);
    }
}
