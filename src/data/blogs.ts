import type { SkillCategory } from "../types";

export const BLOGS_STORAGE_KEY = "skillswap_blogs_v1";

export interface CourseBlog {
    id: string;
    title: string;
    summary: string;
    content: string;
    category: SkillCategory;
    courseTag: string;
    authorId: string;
    authorName: string;
    readMinutes: number;
    createdAt: number;
    likes: number;
    likedByMemberIds: string[];
}

export interface CreateCourseBlogInput {
    title: string;
    summary: string;
    content: string;
    category: SkillCategory;
    courseTag: string;
}

export function estimateReadMinutes(text: string): number {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 180));
}

export function createInitialBlogs(now: number = Date.now()): CourseBlog[] {
    const hour = 3_600_000;
    return [
        {
            id: "blog-1",
            title: "Deterministic State Transitions in React Apps",
            summary:
                "Why keeping validation rules inside pure TypeScript functions prevents double-booking bugs and makes UI testing effortless.",
            content:
                "When building interactive scheduling tools, splitting pure rules from React components saves hours of debugging.\n\nInstead of checking balances or slot collisions inside button click handlers, return a discriminated result object from a pure engine function. Your UI stays declarative, optimistic state updates remain predictable, and every invariant can be tested in milliseconds without rendering a DOM.\n\nPair this pattern with idempotency keys and version checks so migrating from local storage to a backend API requires zero component rewrites.",
            category: "Programming",
            courseTag: "React & TypeScript",
            authorId: "mem-aarav",
            authorName: "Aarav Sharma",
            readMinutes: 3,
            createdAt: now - 48 * hour,
            likes: 14,
            likedByMemberIds: ["mem-priya", "mem-rohan"],
        },
        {
            id: "blog-2",
            title: "Hairline Grids and Restraint in UI Systems",
            summary:
                "How subtle 24px coordinate dots, tabular numbers, and a strict 4-color token set make complex dashboards feel calm.",
            content:
                "Visual clutter usually creeps in when every card competes for attention with thick shadows and five unrelated accent colors.\n\nBy anchoring typography to crisp tabular numerals for metrics and pairing one warm amber highlight with one electric violet action token, users can read hierarchy in half a second. Reserve solid surfaces for overlays and let whitespace carry the rhythm between sections.",
            category: "Design",
            courseTag: "UI Systems",
            authorId: "mem-priya",
            authorName: "Priya Nair",
            readMinutes: 2,
            createdAt: now - 36 * hour,
            likes: 11,
            likedByMemberIds: ["mem-aarav", "mem-ananya"],
        },
        {
            id: "blog-3",
            title: "Sliding Window vs Two Pointers: A Quick Mental Model",
            summary:
                "A clean mathematical way to pick the right linear scan pattern in coding interviews without memorizing 20 edge cases.",
            content:
                "Most array and string optimization problems boil down to maintaining a valid invariant inside an interval [left, right].\n\nUse a growing and shrinking sliding window whenever the problem asks for the longest or shortest contiguous subarray satisfying a monotonic condition. Switch to opposite-end pointers when inputs are sorted and you are minimizing or maximizing pairs across boundaries.\n\nAlways verify whether elements can be negative before assuming monotonicity.",
            category: "Academics",
            courseTag: "DSA Patterns",
            authorId: "mem-rohan",
            authorName: "Rohan Verma",
            readMinutes: 3,
            createdAt: now - 26 * hour,
            likes: 18,
            likedByMemberIds: ["mem-aarav", "mem-priya", "mem-kabir"],
        },
        {
            id: "blog-4",
            title: "The 15 Minute Technical Documentation Checklist",
            summary:
                "Write READMEs and architecture notes peers can scan in 30 seconds before a pairing session starts.",
            content:
                "Good peer mentorship starts before the video call. Sending a concise three-part note beforehand cuts setup friction in half.\n\n1. State the single outcome expected in 30 or 60 minutes.\n2. List exact commands to reproduce the current state locally.\n3. Highlight one concrete question or bottleneck to unpack together.",
            category: "Languages",
            courseTag: "Technical Writing",
            authorId: "mem-ananya",
            authorName: "Ananya Iyer",
            readMinutes: 2,
            createdAt: now - 16 * hour,
            likes: 9,
            likedByMemberIds: ["mem-priya"],
        },
        {
            id: "blog-5",
            title: "Structuring Crisp 5 Minute Audio Loops for Study Focus",
            summary:
                "Balancing warm low-pass chords with gentle percussive transients so background mixes aid deep work instead of distracting.",
            content:
                "Effective focus audio avoids abrupt frequency spikes in the 2 kHz to 5 kHz vocal presence band.\n\nStart with a simple four-bar chord bed rolled off above 3 kHz, layer subtle tape texture at low gain, and keep percussive hits soft with slightly humanized timing. Thirty minutes of mindful mix prep often powers an entire week of calm coding.",
            category: "Music",
            courseTag: "Sound Production",
            authorId: "mem-kabir",
            authorName: "Kabir Malhotra",
            readMinutes: 2,
            createdAt: now - 7 * hour,
            likes: 7,
            likedByMemberIds: ["mem-rohan"],
        },
    ];
}

function isValidBlogsArray(value: unknown): value is CourseBlog[] {
    if (!Array.isArray(value)) {
        return false;
    }
    return value.every(
        (item) =>
            typeof item === "object" &&
            item !== null &&
            typeof (item as CourseBlog).id === "string" &&
            typeof (item as CourseBlog).title === "string" &&
            typeof (item as CourseBlog).content === "string" &&
            Array.isArray((item as CourseBlog).likedByMemberIds),
    );
}

export function saveBlogs(blogs: CourseBlog[]): boolean {
    if (typeof window === "undefined") {
        return false;
    }
    try {
        window.localStorage.setItem(BLOGS_STORAGE_KEY, JSON.stringify(blogs));
        return true;
    } catch {
        return false;
    }
}

export function loadBlogs(): CourseBlog[] {
    if (typeof window === "undefined") {
        return createInitialBlogs(Date.now());
    }
    try {
        const raw = window.localStorage.getItem(BLOGS_STORAGE_KEY);
        if (!raw) {
            const seed = createInitialBlogs(Date.now());
            saveBlogs(seed);
            return seed;
        }
        const parsed: unknown = JSON.parse(raw);
        if (!isValidBlogsArray(parsed)) {
            const seed = createInitialBlogs(Date.now());
            saveBlogs(seed);
            return seed;
        }
        return parsed;
    } catch {
        return createInitialBlogs(Date.now());
    }
}

export function resetStoredBlogs(): CourseBlog[] {
    const fresh = createInitialBlogs(Date.now());
    if (typeof window !== "undefined") {
        try {
            window.localStorage.removeItem(BLOGS_STORAGE_KEY);
        } catch {
            // ignore storage errors in restricted modes
        }
    }
    saveBlogs(fresh);
    return fresh;
}
