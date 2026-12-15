import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
    isRedisConfigured,
    resetRemoteState,
    sendMethodNotAllowed,
    sendStorageUnavailable,
} from "./_lib/store";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "POST") {
        return sendMethodNotAllowed(res, "POST");
    }

    if (!isRedisConfigured()) {
        return sendStorageUnavailable(res);
    }

    try {
        const freshState = await resetRemoteState();
        if (!freshState) {
            return sendStorageUnavailable(res);
        }
        return res.status(200).json({
            ok: true,
            state: freshState,
            message:
                "Demo reset: restored starting members, credits, and fresh time slots.",
        });
    } catch {
        return sendStorageUnavailable(res);
    }
}
