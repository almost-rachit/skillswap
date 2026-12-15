import type {
    Booking,
    LedgerEntry,
    Member,
    SkillOffer,
    SkillSwapState,
    TimeSlot,
} from "../types";

// computes an epoch timestamp shifted relative to now
function offsetMinutes(now: number, minutes: number): number {
    return now + minutes * 60_000;
}

// small helper so each slot keeps a consistent offerId reference
function buildSlot(
    id: string,
    offerId: string,
    startTime: number,
    bookedByMemberId: string | null = null,
): TimeSlot {
    return {
        id,
        offerId,
        startTime,
        bookedByMemberId,
    };
}

export function createInitialState(now: number = Date.now()): SkillSwapState {
    const members: Member[] = [
        {
            id: "mem-aarav",
            name: "Aarav Sharma",
            major: "Computer Science",
            year: "Junior",
            bio: "Full stack builder who enjoys TypeScript architecture, Git workflows, and interview prep.",
        },
        {
            id: "mem-priya",
            name: "Priya Nair",
            major: "Interaction Design",
            year: "Senior",
            bio: "Product designer focused on accessible component systems and calm study workflows.",
        },
        {
            id: "mem-rohan",
            name: "Rohan Verma",
            major: "Data Science & Math",
            year: "Senior",
            bio: "Backend Python developer by day, fingerstyle guitarist by evening.",
        },
        {
            id: "mem-ananya",
            name: "Ananya Iyer",
            major: "Computational Linguistics",
            year: "Sophomore",
            bio: "Language enthusiast helping peers practice Spanish, Japanese basics, and technical writing.",
        },
        {
            id: "mem-kabir",
            name: "Kabir Malhotra",
            major: "Media & Sound Arts",
            year: "Junior",
            bio: "Sound designer and visual storyteller exploring Ableton production and case studies.",
        },
    ];

    const offers: SkillOffer[] = [
        // aarav sharma (3 offers)
        {
            id: "offer-1",
            mentorId: "mem-aarav",
            title: "TypeScript & React State Patterns",
            description:
                "Structure clean state transitions, typed reducers, and predictable React component boundaries.",
            category: "Programming",
            level: "Intermediate",
            durationMinutes: 60,
            creditCost: 2,
            ratings: [5, 5, 4],
            slots: [
                // started 35 mins ago, booked by kabir so aarav can complete it on mentor desk
                buildSlot("slot-1-1", "offer-1", offsetMinutes(now, -35), "mem-kabir"),
                // 60-min slot at +24h; overlaps with offer-6 slot-6-1 at +24h30m
                buildSlot("slot-1-2", "offer-1", offsetMinutes(now, 24 * 60)),
                buildSlot("slot-1-3", "offer-1", offsetMinutes(now, 48 * 60)),
            ],
        },
        {
            id: "offer-2",
            mentorId: "mem-aarav",
            title: "Git Workflows & Clean PR Reviews",
            description:
                "Learn interactive rebasing, conflict resolution, and fast peer code review checklists.",
            category: "Productivity",
            level: "Beginner",
            durationMinutes: 30,
            creditCost: 1,
            ratings: [5, 4],
            slots: [
                // unbooked past slot alongside future slots to test past-slot booking block
                buildSlot("slot-2-1", "offer-2", offsetMinutes(now, -120)),
                buildSlot("slot-2-2", "offer-2", offsetMinutes(now, 18 * 60)),
                buildSlot("slot-2-3", "offer-2", offsetMinutes(now, 72 * 60)),
            ],
        },
        {
            id: "offer-3",
            mentorId: "mem-aarav",
            title: "Algorithms & DSA Mock Interview",
            description:
                "Live 60 minute whiteboard walkthrough covering graphs, sliding windows, and complexity tradeoffs.",
            category: "Academics",
            level: "Advanced",
            durationMinutes: 60,
            creditCost: 5,
            ratings: [5, 5],
            slots: [
                buildSlot("slot-3-1", "offer-3", offsetMinutes(now, 30 * 60)),
                buildSlot("slot-3-2", "offer-3", offsetMinutes(now, 96 * 60)),
            ],
        },

        // priya nair (3 offers)
        {
            id: "offer-4",
            mentorId: "mem-priya",
            title: "Figma Auto-Layout & Component Systems",
            description:
                "Build responsive cards, nested variants, and clean design tokens inside Figma.",
            category: "Design",
            level: "Intermediate",
            durationMinutes: 60,
            creditCost: 3,
            ratings: [5, 4, 5],
            slots: [
                buildSlot("slot-4-1", "offer-4", offsetMinutes(now, 26 * 60)),
                buildSlot("slot-4-2", "offer-4", offsetMinutes(now, 54 * 60)),
            ],
        },
        {
            id: "offer-5",
            mentorId: "mem-priya",
            title: "UI Color Contrast & Accessibility Audit",
            description:
                "Quick 30 minute teardown of your web app for WCAG contrast, focus states, and keyboard navigation.",
            category: "Design",
            level: "Beginner",
            durationMinutes: 30,
            creditCost: 2,
            ratings: [4, 5],
            slots: [
                buildSlot("slot-5-1", "offer-5", offsetMinutes(now, 20 * 60)),
                buildSlot("slot-5-2", "offer-5", offsetMinutes(now, 66 * 60)),
            ],
        },
        {
            id: "offer-6",
            mentorId: "mem-priya",
            title: "Notion Study Dashboards & Time Blocking",
            description:
                "Set up a semester assignment tracker and weekly sprint board without bloat.",
            category: "Productivity",
            level: "Beginner",
            durationMinutes: 30,
            creditCost: 1,
            ratings: [5],
            slots: [
                // 30-min slot at +24h30m; partially overlaps offer-1 slot-1-2 (+24h to +25h)
                buildSlot("slot-6-1", "offer-6", offsetMinutes(now, 24 * 60 + 30)),
                buildSlot("slot-6-2", "offer-6", offsetMinutes(now, 84 * 60)),
            ],
        },

        // rohan verma (3 offers)
        {
            id: "offer-7",
            mentorId: "mem-rohan",
            title: "Python FastAPI & REST Endpoint Design",
            description:
                "Design clean Pydantic schemas, status codes, and modular FastAPI routers in 30 minutes.",
            category: "Programming",
            level: "Intermediate",
            durationMinutes: 30,
            creditCost: 2,
            ratings: [5, 5],
            slots: [
                // completed session booked by ananya
                buildSlot("slot-7-1", "offer-7", offsetMinutes(now, -24 * 60), "mem-ananya"),
                buildSlot("slot-7-2", "offer-7", offsetMinutes(now, 36 * 60)),
                buildSlot("slot-7-3", "offer-7", offsetMinutes(now, 108 * 60)),
            ],
        },
        {
            id: "offer-8",
            mentorId: "mem-rohan",
            title: "Acoustic Fingerpicking & Chord Voicings",
            description:
                "Master thumb independence, Travis picking basics, and smooth chord transitions.",
            category: "Music",
            level: "Beginner",
            durationMinutes: 60,
            creditCost: 3,
            ratings: [5, 4, 4],
            slots: [
                // active future slot booked by priya (+50m) alongside open slots
                buildSlot("slot-8-1", "offer-8", offsetMinutes(now, 50), "mem-priya"),
                buildSlot("slot-8-2", "offer-8", offsetMinutes(now, 42 * 60)),
                buildSlot("slot-8-3", "offer-8", offsetMinutes(now, 120 * 60)),
            ],
        },
        {
            id: "offer-9",
            mentorId: "mem-rohan",
            title: "Calculus II & Linear Algebra Problem Solving",
            description:
                "Step by step intuition for eigenvalues, vector spaces, and tricky integration techniques.",
            category: "Academics",
            level: "Intermediate",
            durationMinutes: 60,
            creditCost: 4,
            ratings: [5],
            slots: [
                buildSlot("slot-9-1", "offer-9", offsetMinutes(now, 60 * 60)),
                buildSlot("slot-9-2", "offer-9", offsetMinutes(now, 132 * 60)),
            ],
        },

        // ananya iyer (3 offers)
        {
            id: "offer-10",
            mentorId: "mem-ananya",
            title: "Conversational Spanish for Travel & Campus",
            description:
                "Practice everyday greetings, cafe ordering, and natural pronunciation in a relaxed chat.",
            category: "Languages",
            level: "Beginner",
            durationMinutes: 30,
            creditCost: 2,
            ratings: [5, 5, 4],
            slots: [
                buildSlot("slot-10-1", "offer-10", offsetMinutes(now, 28 * 60)),
                buildSlot("slot-10-2", "offer-10", offsetMinutes(now, 90 * 60)),
            ],
        },
        {
            id: "offer-11",
            mentorId: "mem-ananya",
            title: "Technical Writing & Research Paper Structure",
            description:
                "Sharpen abstracts, methodology clarity, and concise academic prose before submission.",
            category: "Academics",
            level: "Advanced",
            durationMinutes: 60,
            creditCost: 4,
            ratings: [5, 4],
            slots: [
                buildSlot("slot-11-1", "offer-11", offsetMinutes(now, 40 * 60)),
                buildSlot("slot-11-2", "offer-11", offsetMinutes(now, 144 * 60)),
            ],
        },
        {
            id: "offer-12",
            mentorId: "mem-ananya",
            title: "Japanese Hiragana & Everyday Phrases",
            description:
                "Learn core Hiragana sound groups and polite introductions with mnemonic cues.",
            category: "Languages",
            level: "Beginner",
            durationMinutes: 30,
            creditCost: 1,
            ratings: [4, 5],
            slots: [
                // all slots in the past so this offer renders as fully booked immediately
                buildSlot("slot-12-1", "offer-12", offsetMinutes(now, -180)),
                buildSlot("slot-12-2", "offer-12", offsetMinutes(now, -60)),
            ],
        },

        // kabir malhotra (2 offers)
        {
            id: "offer-13",
            mentorId: "mem-kabir",
            title: "Music Theory & Lofi Beat Making in Ableton",
            description:
                "Build warm seventh-chord progressions, dusty drum grooves, and simple mix balance.",
            category: "Music",
            level: "Intermediate",
            durationMinutes: 60,
            creditCost: 3,
            ratings: [5, 5],
            slots: [
                // active future slot booked by priya (+5h) alongside open slots
                buildSlot("slot-13-1", "offer-13", offsetMinutes(now, 5 * 60), "mem-priya"),
                buildSlot("slot-13-2", "offer-13", offsetMinutes(now, 52 * 60)),
                buildSlot("slot-13-3", "offer-13", offsetMinutes(now, 150 * 60)),
            ],
        },
        {
            id: "offer-14",
            mentorId: "mem-kabir",
            title: "Portfolio Storytelling & Case Study Polish",
            description:
                "Frame design decisions, constraints, and outcomes into a crisp 5 minute walkthrough.",
            category: "Design",
            level: "Advanced",
            durationMinutes: 60,
            creditCost: 5,
            ratings: [4, 5, 5],
            slots: [
                buildSlot("slot-14-1", "offer-14", offsetMinutes(now, 76 * 60)),
                buildSlot("slot-14-2", "offer-14", offsetMinutes(now, 156 * 60)),
            ],
        },
    ];

    const bookings: Booking[] = [
        {
            id: "BK-1001",
            offerId: "offer-1",
            slotId: "slot-1-1",
            learnerId: "mem-kabir",
            mentorId: "mem-aarav",
            skillTitle: "TypeScript & React State Patterns",
            startTime: offsetMinutes(now, -35),
            durationMinutes: 60,
            creditCost: 2,
            status: "Booked",
            createdAt: offsetMinutes(now, -180),
            ratingGiven: null,
        },
        {
            id: "BK-1002",
            offerId: "offer-8",
            slotId: "slot-8-1",
            learnerId: "mem-priya",
            mentorId: "mem-rohan",
            skillTitle: "Acoustic Fingerpicking & Chord Voicings",
            startTime: offsetMinutes(now, 50),
            durationMinutes: 60,
            creditCost: 3,
            status: "Booked",
            createdAt: offsetMinutes(now, -240),
            ratingGiven: null,
        },
        {
            id: "BK-1003",
            offerId: "offer-13",
            slotId: "slot-13-1",
            learnerId: "mem-priya",
            mentorId: "mem-kabir",
            skillTitle: "Music Theory & Lofi Beat Making in Ableton",
            startTime: offsetMinutes(now, 5 * 60),
            durationMinutes: 60,
            creditCost: 3,
            status: "Booked",
            createdAt: offsetMinutes(now, -150),
            ratingGiven: null,
        },
        {
            id: "BK-1004",
            offerId: "offer-7",
            slotId: "slot-7-1",
            learnerId: "mem-ananya",
            mentorId: "mem-rohan",
            skillTitle: "Python FastAPI & REST Endpoint Design",
            startTime: offsetMinutes(now, -24 * 60),
            durationMinutes: 30,
            creditCost: 2,
            status: "Completed",
            createdAt: offsetMinutes(now, -48 * 60),
            ratingGiven: null,
        },
    ];

    const ledger: LedgerEntry[] = [
        {
            id: "led-1",
            memberId: "mem-kabir",
            type: "booking",
            amount: -2,
            sessionId: "BK-1001",
            skillTitle: "TypeScript & React State Patterns",
            note: "Booked session with Aarav Sharma",
            timestamp: offsetMinutes(now, -180),
        },
        {
            id: "led-2",
            memberId: "mem-priya",
            type: "booking",
            amount: -3,
            sessionId: "BK-1002",
            skillTitle: "Acoustic Fingerpicking & Chord Voicings",
            note: "Booked session with Rohan Verma",
            timestamp: offsetMinutes(now, -240),
        },
        {
            id: "led-3",
            memberId: "mem-priya",
            type: "booking",
            amount: -3,
            sessionId: "BK-1003",
            skillTitle: "Music Theory & Lofi Beat Making in Ableton",
            note: "Booked session with Kabir Malhotra",
            timestamp: offsetMinutes(now, -150),
        },
        {
            id: "led-4",
            memberId: "mem-ananya",
            type: "booking",
            amount: -2,
            sessionId: "BK-1004",
            skillTitle: "Python FastAPI & REST Endpoint Design",
            note: "Booked session with Rohan Verma",
            timestamp: offsetMinutes(now, -48 * 60),
        },
        {
            id: "led-5",
            memberId: "mem-rohan",
            type: "earning",
            amount: 2,
            sessionId: "BK-1004",
            skillTitle: "Python FastAPI & REST Endpoint Design",
            note: "Completed teaching session with Ananya Iyer",
            timestamp: offsetMinutes(now, -23 * 60),
        },
    ];

    return {
        members,
        offers,
        bookings,
        ledger,
        activeMemberId: "mem-aarav",
        nextBookingNumber: 1005,
    };
}
