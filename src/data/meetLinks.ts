export const MEET_LINKS_STORAGE_KEY = "skillswap_meet_links_v1";
export const ROOM_NOTES_STORAGE_KEY = "skillswap_room_notes_v1";

export interface RoomChecklistState {
    micReady: boolean;
    camReady: boolean;
    notesOpen: boolean;
}

type MeetLinksMap = Record<string, string>;
type RoomNotesMap = Record<string, string>;
type RoomChecklistMap = Record<string, RoomChecklistState>;

const ROOM_CHECKLIST_STORAGE_KEY = "skillswap_room_checklist_v1";
const MEET_CODE_PATTERN = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i;

function readJsonRecord<T extends Record<string, unknown>>(key: string): T {
    if (typeof window === "undefined") {
        return {} as T;
    }
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) {
            return {} as T;
        }
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
            return {} as T;
        }
        return parsed as T;
    } catch {
        return {} as T;
    }
}

function writeJsonRecord(key: string, data: Record<string, unknown>) {
    if (typeof window === "undefined") {
        return;
    }
    try {
        window.localStorage.setItem(key, JSON.stringify(data));
    } catch {
        // ignore storage write failures in private browsing modes
    }
}

export function normalizeGoogleMeetUrl(
    rawInput: string,
): { ok: true; url: string } | { ok: false; error: string } {
    const trimmed = rawInput.trim();
    if (!trimmed) {
        return {
            ok: false,
            error: "Please paste a Google Meet link or room code (e.g. abc-defg-hij).",
        };
    }

    if (MEET_CODE_PATTERN.test(trimmed)) {
        return {
            ok: true,
            url: `https://meet.google.com/${trimmed.toLowerCase()}`,
        };
    }

    const withProtocol =
        trimmed.startsWith("meet.google.com/")
            ? `https://${trimmed}`
            : trimmed;

    try {
        const parsed = new URL(withProtocol);
        const isMeetHost = parsed.hostname.toLowerCase() === "meet.google.com";
        const hasRoomPath = parsed.pathname.replace(/\//g, "").length >= 3;
        if (
            (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
            !isMeetHost ||
            !hasRoomPath
        ) {
            return {
                ok: false,
                error: "Use a valid Google Meet room URL (https://meet.google.com/xxx-xxxx-xxx) or 3-part code.",
            };
        }
        parsed.protocol = "https:";
        return { ok: true, url: parsed.toString() };
    } catch {
        return {
            ok: false,
            error: "Invalid link format. Enter https://meet.google.com/xxx-xxxx-xxx or code xxx-xxxx-xxx.",
        };
    }
}

export function getMeetLinkForBooking(bookingId: string): string | null {
    const map = readJsonRecord<MeetLinksMap>(MEET_LINKS_STORAGE_KEY);
    const val = map[bookingId];
    return typeof val === "string" && val.length > 0 ? val : null;
}

export function saveMeetLinkForBooking(bookingId: string, url: string) {
    const map = readJsonRecord<MeetLinksMap>(MEET_LINKS_STORAGE_KEY);
    map[bookingId] = url;
    writeJsonRecord(MEET_LINKS_STORAGE_KEY, map);
}

function noteKey(bookingId: string, memberId: string): string {
    return `${bookingId}:${memberId}`;
}

export function getRoomNotesForBooking(
    bookingId: string,
    memberId: string,
): string {
    const map = readJsonRecord<RoomNotesMap>(ROOM_NOTES_STORAGE_KEY);
    const val = map[noteKey(bookingId, memberId)];
    return typeof val === "string" ? val : "";
}

export function saveRoomNotesForBooking(
    bookingId: string,
    memberId: string,
    notes: string,
) {
    const map = readJsonRecord<RoomNotesMap>(ROOM_NOTES_STORAGE_KEY);
    map[noteKey(bookingId, memberId)] = notes;
    writeJsonRecord(ROOM_NOTES_STORAGE_KEY, map);
}

const DEFAULT_CHECKLIST: RoomChecklistState = {
    micReady: false,
    camReady: false,
    notesOpen: false,
};

export function getRoomChecklist(
    bookingId: string,
    memberId: string,
): RoomChecklistState {
    const map = readJsonRecord<RoomChecklistMap>(ROOM_CHECKLIST_STORAGE_KEY);
    const item = map[noteKey(bookingId, memberId)];
    if (!item || typeof item !== "object") {
        return DEFAULT_CHECKLIST;
    }
    return {
        micReady: Boolean(item.micReady),
        camReady: Boolean(item.camReady),
        notesOpen: Boolean(item.notesOpen),
    };
}

export function saveRoomChecklist(
    bookingId: string,
    memberId: string,
    next: RoomChecklistState,
) {
    const map = readJsonRecord<RoomChecklistMap>(ROOM_CHECKLIST_STORAGE_KEY);
    map[noteKey(bookingId, memberId)] = next;
    writeJsonRecord(ROOM_CHECKLIST_STORAGE_KEY, map);
}

export function clearStoredMeetData() {
    if (typeof window === "undefined") {
        return;
    }
    try {
        window.localStorage.removeItem(MEET_LINKS_STORAGE_KEY);
        window.localStorage.removeItem(ROOM_NOTES_STORAGE_KEY);
        window.localStorage.removeItem(ROOM_CHECKLIST_STORAGE_KEY);
    } catch {
        // ignore storage errors
    }
}
