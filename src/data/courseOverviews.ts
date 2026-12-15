import type { SkillCategory, SkillOffer } from "../types";

export type CourseVisualMotif =
    | "code"
    | "design"
    | "music"
    | "language"
    | "academics"
    | "communication";

export interface CourseOverview {
    accentWord: string;
    oneLiner: string;
    takeaways: [string, string, string];
    bestFor: string;
    sessionFlow: [string, string, string];
    visualMotif: CourseVisualMotif;
}

const CATEGORY_TO_MOTIF: Record<SkillCategory, CourseVisualMotif> = {
    Programming: "code",
    Design: "design",
    Music: "music",
    Languages: "language",
    Academics: "academics",
    Productivity: "communication",
};

const SEEDED_OVERVIEWS: Record<string, CourseOverview> = {
    "offer-1": {
        accentWord: "State",
        oneLiner: "Build predictable TypeScript state flows without messy prop chains.",
        takeaways: [
            "Typed reducer actions with clear unions",
            "Clean boundaries for hooks and state",
            "Live refactor on real React components",
        ],
        bestFor: "Frontend builders scaling beyond basic useState",
        sessionFlow: [
            "15 min State model audit",
            "30 min Live reducer refactor",
            "15 min Edge cases and Q&A",
        ],
        visualMotif: "code",
    },
    "offer-2": {
        accentWord: "Workflows",
        oneLiner: "Turn chaotic branches into clean commits peers enjoy reviewing.",
        takeaways: [
            "Interactive rebase without losing work",
            "Calm merge conflict resolution steps",
            "Fast checklist for thoughtful code reviews",
        ],
        bestFor: "Teams preparing hackathon or capstone repositories",
        sessionFlow: [
            "10 min Branch cleanup rules",
            "15 min Live rebase practice",
            "5 min PR checklist review",
        ],
        visualMotif: "code",
    },
    "offer-3": {
        accentWord: "Interview",
        oneLiner: "Practice explaining graph and window tradeoffs clearly under pressure.",
        takeaways: [
            "Spot sliding window patterns in minutes",
            "Narrate time and space complexity clearly",
            "Real time hints on edge case guards",
        ],
        bestFor: "Students gearing up for technical coding rounds",
        sessionFlow: [
            "10 min Pattern warm up",
            "35 min Timed mock problem",
            "15 min Feedback and complexity recap",
        ],
        visualMotif: "academics",
    },
    "offer-4": {
        accentWord: "Systems",
        oneLiner: "Create responsive Figma cards and tokens that adapt cleanly.",
        takeaways: [
            "Nested Auto-Layout rules that never break",
            "Reusable button and card component variants",
            "Clean spacing and color token setup",
        ],
        bestFor: "Product designers moving from static frames to systems",
        sessionFlow: [
            "15 min Frame structure setup",
            "30 min Live variant build",
            "15 min Handoff and critique",
        ],
        visualMotif: "design",
    },
    "offer-5": {
        accentWord: "Accessibility",
        oneLiner: "Catch low contrast text and broken keyboard flows in minutes.",
        takeaways: [
            "Quick WCAG contrast checks that stick",
            "Clear focus rings for keyboard navigation",
            "Practical color tweaks on live screens",
        ],
        bestFor: "Anyone shipping a web app before demo day",
        sessionFlow: [
            "10 min Live contrast scan",
            "15 min Keyboard tab walkthrough",
            "5 min Priority fix list",
        ],
        visualMotif: "design",
    },
    "offer-6": {
        accentWord: "Dashboards",
        oneLiner: "Organize deadlines, notes, and weekly focus in one calm workspace.",
        takeaways: [
            "Lightweight semester task database setup",
            "Weekly time blocking that fits classes",
            "Zero bloat templates you actually open",
        ],
        bestFor: "Students juggling coursework, clubs, and side projects",
        sessionFlow: [
            "10 min Current routine review",
            "15 min Build your board live",
            "5 min Weekly reset habit",
        ],
        visualMotif: "communication",
    },
    "offer-7": {
        accentWord: "FastAPI",
        oneLiner: "Ship clean typed API endpoints and schemas in thirty minutes.",
        takeaways: [
            "Strict Pydantic request and response models",
            "Clean HTTP status codes and errors",
            "Modular router layout ready for scale",
        ],
        bestFor: "Python learners wiring backends for web apps",
        sessionFlow: [
            "10 min Schema design basics",
            "15 min Live endpoint coding",
            "5 min Interactive docs test",
        ],
        visualMotif: "code",
    },
    "offer-8": {
        accentWord: "Fingerpicking",
        oneLiner: "Unlock steady thumb patterns and warm acoustic chord transitions.",
        takeaways: [
            "Alternating bass thumb control exercises",
            "Smooth Travis picking on open chords",
            "Relaxed right hand posture for speed",
        ],
        bestFor: "Guitar players ready to move past simple strumming",
        sessionFlow: [
            "15 min Right hand warm up",
            "30 min Pattern and chord pairing",
            "15 min Full song loop",
        ],
        visualMotif: "music",
    },
    "offer-9": {
        accentWord: "Algebra",
        oneLiner: "See eigenvectors and tricky integrals through clear geometric intuition.",
        takeaways: [
            "Visual intuition behind matrix transformations",
            "Choosing the fastest integration trick quickly",
            "Step by step worked exam problems",
        ],
        bestFor: "Engineering and science majors prepping for midterms",
        sessionFlow: [
            "15 min Core visual intuition",
            "35 min Guided problem solving",
            "10 min Formula memory hooks",
        ],
        visualMotif: "academics",
    },
    "offer-10": {
        accentWord: "Spanish",
        oneLiner: "Speak natural everyday Spanish for campus chats and travel stops.",
        takeaways: [
            "Confident cafe, transit, and campus phrases",
            "Gentle real time pronunciation adjustments",
            "Natural follow up questions in dialogue",
        ],
        bestFor: "Beginners wanting spoken practice without pressure",
        sessionFlow: [
            "10 min Sound and greeting warm up",
            "15 min Guided roleplay chat",
            "5 min Key phrases to keep",
        ],
        visualMotif: "language",
    },
    "offer-11": {
        accentWord: "Writing",
        oneLiner: "Tighten paper abstracts, claims, and structure so reviewers read fast.",
        takeaways: [
            "Crisp abstract framing in four sentences",
            "Clear methodology flow without repetition",
            "Sentence level edits on your draft",
        ],
        bestFor: "Researchers drafting conference papers or lab reports",
        sessionFlow: [
            "15 min Structure outline check",
            "30 min Live paragraph tightening",
            "15 min Citation and flow tips",
        ],
        visualMotif: "communication",
    },
    "offer-12": {
        accentWord: "Hiragana",
        oneLiner: "Remember core Hiragana sound groups using visual memory hooks.",
        takeaways: [
            "Vowel and starter consonant row mastery",
            "Visual story cues for tricky shapes",
            "Polite self introductions for real conversations",
        ],
        bestFor: "First time Japanese learners starting from zero",
        sessionFlow: [
            "10 min Sound group foundations",
            "15 min Writing and recall drills",
            "5 min Polite intro practice",
        ],
        visualMotif: "language",
    },
    "offer-13": {
        accentWord: "Theory",
        oneLiner: "Turn warm seventh chords and swung drums into complete lofi beats.",
        takeaways: [
            "Voicing mellow seventh chords on keys",
            "Adding human groove to drum racks",
            "Simple EQ clarity for warm mixes",
        ],
        bestFor: "Bedroom producers finishing their first full track",
        sessionFlow: [
            "15 min Chord progression build",
            "30 min Drum groove and texture",
            "15 min Clean mix export",
        ],
        visualMotif: "music",
    },
    "offer-14": {
        accentWord: "Storytelling",
        oneLiner: "Shape portfolio projects into a sharp five minute interview story.",
        takeaways: [
            "Lead with constraints, not just screenshots",
            "Cut slide clutter down to impact",
            "Practice a crisp five minute pitch",
        ],
        bestFor: "Designers and engineers preparing internship showcases",
        sessionFlow: [
            "15 min Case study arc review",
            "30 min Live narrative restructuring",
            "15 min Mock pitch delivery",
        ],
        visualMotif: "communication",
    },
};

export function getCourseOverview(offer: SkillOffer): CourseOverview {
    const curated = SEEDED_OVERVIEWS[offer.id];
    if (curated) {
        return curated;
    }

    const words = offer.title
        .split(/\s+/)
        .map((word) => word.replace(/[^a-zA-Z0-9]/g, ""))
        .filter((word) => word.length > 2);
    const accentWord = words[words.length - 1] ?? offer.category;
    const motif = CATEGORY_TO_MOTIF[offer.category] ?? "code";

    const cleanHook = offer.description.trim();
    const firstSentence = cleanHook.split(/[.!?]/)[0]?.trim() ?? cleanHook;
    const oneLiner =
        firstSentence.length > 0
            ? `${firstSentence.slice(0, 84)}${firstSentence.endsWith(".") ? "" : "."}`
            : `Hands on peer coaching in ${offer.category.toLowerCase()}.`;

    const flow: [string, string, string] =
        offer.durationMinutes === 30
            ? [
                  "10 min Core concept",
                  "15 min Live walkthrough",
                  "5 min Q&A and next steps",
              ]
            : [
                  "15 min Core foundations",
                  "30 min Hands on practice",
                  "15 min Feedback and Q&A",
              ];

    return {
        accentWord,
        oneLiner,
        takeaways: [
            `Focused 1 on 1 ${offer.level.toLowerCase()} guidance`,
            "Live walkthrough tailored to your questions",
            "Actionable practice plan after the call",
        ],
        bestFor: `${offer.level} learners exploring ${offer.category}`,
        sessionFlow: flow,
        visualMotif: motif,
    };
}
