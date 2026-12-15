export const WELCOMED_STORAGE_KEY = "skillswap_welcomed_v1";
export const TUTORIAL_DONE_STORAGE_KEY = "skillswap_tutorial_done_v1";

export function isWelcomed(): boolean {
    if (typeof window === "undefined") {
        return true;
    }
    try {
        return window.localStorage.getItem(WELCOMED_STORAGE_KEY) === "true";
    } catch {
        return true;
    }
}

export function markWelcomed() {
    if (typeof window === "undefined") {
        return;
    }
    try {
        window.localStorage.setItem(WELCOMED_STORAGE_KEY, "true");
    } catch {
        // ignore storage errors in restricted browsing modes
    }
}

export function isTutorialDone(): boolean {
    if (typeof window === "undefined") {
        return true;
    }
    try {
        return (
            window.localStorage.getItem(TUTORIAL_DONE_STORAGE_KEY) === "true"
        );
    } catch {
        return true;
    }
}

export function markTutorialDone() {
    if (typeof window === "undefined") {
        return;
    }
    try {
        window.localStorage.setItem(TUTORIAL_DONE_STORAGE_KEY, "true");
    } catch {
        // ignore storage errors in restricted browsing modes
    }
}
