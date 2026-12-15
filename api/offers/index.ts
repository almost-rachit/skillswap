import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createSkillOffer } from "../../src/engine/engine";
import type { CreateOfferPayload } from "../../src/types";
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

    const payload = parseJsonBody<CreateOfferPayload>(req);
    if (!payload || typeof payload.memberId !== "string" || !payload.input) {
        return res.status(400).json({
            ok: false,
            code: "INVALID_OFFER_INPUT",
            error: "Missing offer payload details.",
        });
    }

    try {
        const outcome = await runRemoteMutation(
            payload.idempotencyKey ?? "",
            payload.expectedVersion ?? 1,
            (currentState, now) =>
                createSkillOffer(
                    currentState,
                    payload.memberId,
                    payload.input,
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
