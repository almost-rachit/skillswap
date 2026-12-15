import type { CourseVisualMotif } from "../data/courseOverviews";

interface CoursePictogramProps {
    motif: CourseVisualMotif;
    className?: string;
}

export function CoursePictogram({
    motif,
    className = "h-28 w-36",
}: CoursePictogramProps) {
    if (motif === "code") {
        return (
            <svg
                viewBox="0 0 160 112"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <rect
                    x="14"
                    y="16"
                    width="132"
                    height="80"
                    rx="14"
                    stroke="currentColor"
                    strokeOpacity="0.18"
                    strokeWidth="1.5"
                />
                {/* bracket motifs */}
                <path
                    d="M44 40 L30 56 L44 72"
                    stroke="#A855F7"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M116 40 L130 56 L116 72"
                    stroke="#F4A340"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {/* connected flow nodes */}
                <path
                    d="M54 56 C68 38, 92 74, 106 56"
                    stroke="currentColor"
                    strokeOpacity="0.35"
                    strokeWidth="1.75"
                    strokeDasharray="3 3"
                />
                <circle cx="54" cy="56" r="5" fill="#A855F7" />
                <circle
                    cx="80"
                    cy="56"
                    r="6"
                    fill="#F4A340"
                    className="pictogram-orbit"
                />
                <circle
                    cx="106"
                    cy="56"
                    r="5"
                    stroke="currentColor"
                    strokeOpacity="0.6"
                    strokeWidth="2"
                />
            </svg>
        );
    }

    if (motif === "design") {
        return (
            <svg
                viewBox="0 0 160 112"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                {/* golden-ratio frame */}
                <rect
                    x="22"
                    y="18"
                    width="116"
                    height="76"
                    rx="10"
                    stroke="currentColor"
                    strokeOpacity="0.22"
                    strokeWidth="1.5"
                />
                <line
                    x1="92"
                    y1="18"
                    x2="92"
                    y2="94"
                    stroke="currentColor"
                    strokeOpacity="0.18"
                    strokeWidth="1.25"
                    strokeDasharray="3 3"
                />
                <line
                    x1="92"
                    y1="62"
                    x2="138"
                    y2="62"
                    stroke="currentColor"
                    strokeOpacity="0.18"
                    strokeWidth="1.25"
                />
                {/* overlapping circles */}
                <circle
                    cx="58"
                    cy="56"
                    r="24"
                    fill="#A855F7"
                    fillOpacity="0.22"
                    stroke="#A855F7"
                    strokeWidth="2"
                />
                <circle
                    cx="108"
                    cy="42"
                    r="16"
                    fill="#F4A340"
                    fillOpacity="0.26"
                    stroke="#F4A340"
                    strokeWidth="2"
                    className="pictogram-float"
                />
                <rect
                    x="104"
                    y="70"
                    width="24"
                    height="14"
                    rx="4"
                    fill="currentColor"
                    fillOpacity="0.14"
                />
            </svg>
        );
    }

    if (motif === "music") {
        return (
            <svg
                viewBox="0 0 160 112"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <line
                    x1="20"
                    y1="62"
                    x2="140"
                    y2="62"
                    stroke="currentColor"
                    strokeOpacity="0.16"
                    strokeWidth="1.25"
                />
                <path
                    d="M22 62 C40 24, 58 94, 78 52 C96 14, 114 90, 138 56"
                    stroke="#A855F7"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
                <path
                    d="M26 68 C46 44, 66 84, 86 58 C106 34, 122 78, 138 64"
                    stroke="#F4A340"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeOpacity="0.85"
                />
                {/* sculptural rhythm bars */}
                <g className="pictogram-float">
                    <rect
                        x="42"
                        y="26"
                        width="6"
                        height="16"
                        rx="3"
                        fill="#F4A340"
                    />
                    <rect
                        x="54"
                        y="18"
                        width="6"
                        height="24"
                        rx="3"
                        fill="#A855F7"
                    />
                    <rect
                        x="66"
                        y="29"
                        width="6"
                        height="13"
                        rx="3"
                        fill="currentColor"
                        fillOpacity="0.35"
                    />
                </g>
            </svg>
        );
    }

    if (motif === "language") {
        return (
            <svg
                viewBox="0 0 160 112"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <path
                    d="M44 82 C68 96, 98 96, 118 80"
                    stroke="#A855F7"
                    strokeWidth="1.75"
                    strokeDasharray="3 3"
                    strokeLinecap="round"
                />
                <rect
                    x="22"
                    y="24"
                    width="48"
                    height="46"
                    rx="11"
                    fill="#A855F7"
                    fillOpacity="0.16"
                    stroke="#A855F7"
                    strokeWidth="1.75"
                />
                <text
                    x="46"
                    y="53"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="17"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                >
                    Aa
                </text>
                <rect
                    x="58"
                    y="38"
                    width="48"
                    height="44"
                    rx="11"
                    fill="#F4A340"
                    fillOpacity="0.2"
                    stroke="#F4A340"
                    strokeWidth="1.75"
                    className="pictogram-float"
                />
                <text
                    x="82"
                    y="66"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="17"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                >
                    あ
                </text>
                <rect
                    x="94"
                    y="20"
                    width="46"
                    height="40"
                    rx="11"
                    fill="currentColor"
                    fillOpacity="0.08"
                    stroke="currentColor"
                    strokeOpacity="0.28"
                    strokeWidth="1.5"
                />
                <text
                    x="117"
                    y="44"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                >
                    Hola
                </text>
            </svg>
        );
    }

    if (motif === "academics") {
        return (
            <svg
                viewBox="0 0 160 112"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                {/* coordinate axes */}
                <line
                    x1="28"
                    y1="20"
                    x2="28"
                    y2="88"
                    stroke="currentColor"
                    strokeOpacity="0.3"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                />
                <line
                    x1="22"
                    y1="82"
                    x2="138"
                    y2="82"
                    stroke="currentColor"
                    strokeOpacity="0.3"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                />
                {/* subtle grid ticks */}
                <line
                    x1="40"
                    y1="52"
                    x2="132"
                    y2="52"
                    stroke="currentColor"
                    strokeOpacity="0.12"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                />
                <line
                    x1="80"
                    y1="24"
                    x2="80"
                    y2="82"
                    stroke="currentColor"
                    strokeOpacity="0.12"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                />
                {/* parabola curve */}
                <path
                    d="M36 28 Q 80 106, 128 28"
                    stroke="#A855F7"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
                <circle cx="80" cy="67" r="5" fill="#F4A340" />
                <circle
                    cx="115"
                    cy="45"
                    r="4.5"
                    fill="#A855F7"
                    className="pictogram-float"
                />
            </svg>
        );
    }

    // communication motif
    return (
        <svg
            viewBox="0 0 160 112"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            {/* concentric voice arcs */}
            <path
                d="M34 40 C26 48, 26 64, 34 72"
                stroke="#F4A340"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <path
                d="M25 32 C14 44, 14 68, 25 80"
                stroke="#F4A340"
                strokeOpacity="0.5"
                strokeWidth="1.75"
                strokeLinecap="round"
            />
            {/* 3-node story arc */}
            <path
                d="M48 66 Q 82 28, 124 58"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="1.75"
                strokeDasharray="4 4"
            />
            <circle cx="48" cy="66" r="7" fill="#A855F7" />
            <circle
                cx="86"
                cy="42"
                r="9"
                fill="#F4A340"
                className="pictogram-float"
            />
            <circle
                cx="124"
                cy="58"
                r="7"
                fill="#A855F7"
                fillOpacity="0.24"
                stroke="#A855F7"
                strokeWidth="2"
            />
        </svg>
    );
}
