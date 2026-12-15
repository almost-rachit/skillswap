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
            state,
            message: "Loaded SkillSwap state from remote storage.",
            data: {
                mode: "api",
                connected: true,
            },
        });
    } catch {
        return sendStorageUnavailable(res);
    }
}
