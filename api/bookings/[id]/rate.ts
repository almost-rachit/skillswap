import type { VercelRequest, VercelResponse } from "@vercel/node";
import { rateCompletedBooking } from "../../../src/engine/engine";
import type { RateBookingPayload } from "../../../src/types";
import {
    isRedisConfigured,
    parseJsonBody,
    runRemoteMutation,
    sendMethodNotAllowed,
    sendStorageUnavailable,
} from "../../_lib/store";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "POST") {
        return sendMethodNotAllowed(res, "POST");
    }

    if (!isRedisConfigured()) {
        return sendStorageUnavailable(res);
    }

    const payload = parseJsonBody<RateBookingPayload>(req);
    const paramId = Array.isArray(req.query.id)
        ? req.query.id[0]
        : req.query.id;
    const bookingId =
        typeof payload?.bookingId === "string" ? payload.bookingId : paramId;

    if (
        !payload ||
        typeof payload.memberId !== "string" ||
        typeof payload.rating !== "number" ||
        !bookingId
    ) {
        return res.status(400).json({
            ok: false,
            code: "INVALID_RATING",
            error: "Missing rating submission details.",
        });
    }

    try {
        const outcome = await runRemoteMutation(
            payload.idempotencyKey ?? "",
            payload.expectedVersion ?? 1,
            (currentState) =>
                rateCompletedBooking(
                    currentState,
                    payload.memberId,
                    bookingId,
                    payload.rating,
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
