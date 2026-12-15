import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
    isRedisConfigured,
    readOrSeedRemoteState,
    sendMethodNotAllowed,
    sendStorageUnavailable,
} from "./_lib/store";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "GET") {
        return sendMethodNotAllowed(res, "GET");
    }

    if (!isRedisConfigured()) {
        return sendStorageUnavailable(res);
    }

    try {
        const state = await readOrSeedRemoteState();
        if (!state) {
            return sendStorageUnavailable(res);
        }
        return res.status(200).json({
            ok: true,
            mode: "api",
            connected: true,
            version: state.version ?? 1,
            timestamp: Date.now(),
        });
    } catch {
        return sendStorageUnavailable(res);
    }
}
