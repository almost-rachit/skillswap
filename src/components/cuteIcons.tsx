import { useId } from "react";

interface IconProps {
    className?: string;
}

// faithful vector SkillSwap emblem: Warm Amber top arrow, Electric Violet bottom arrow, centered geometric hourglass
export function SkillSwapLogo({ className = "h-7 w-7" }: IconProps) {
    const uid = useId().replace(/:/g, "");
    const amberGradId = `sw-amber-${uid}`;
    const violetGradId = `sw-violet-${uid}`;
    const glassGradId = `sw-glass-${uid}`;

    return (
        <svg
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <defs>
                <linearGradient
                    id={amberGradId}
                    x1="5"
                    y1="10"
                    x2="29"
                    y2="11"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#FFB454" />
                    <stop offset="100%" stopColor="#FF8A3D" />
                </linearGradient>
                <linearGradient
                    id={violetGradId}
                    x1="31"
                    y1="26"
                    x2="7"
                    y2="25"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#C084FC" />
                    <stop offset="100%" stopColor="#A855F7" />
                </linearGradient>
                <linearGradient
                    id={glassGradId}
                    x1="13"
                    y1="11"
                    x2="23"
                    y2="25"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#E9D5FF" />
                    <stop offset="55%" stopColor="#C084FC" />
                    <stop offset="100%" stopColor="#A855F7" />
                </linearGradient>
            </defs>

            {/* top curved arrow in Warm Amber curving up and pointing right */}
            <g className="anim-wiggle" style={{ transformOrigin: "18px 18px" }}>
                <path
                    d="M6.5 13.5C9.2 6.8 16.5 4.4 23.2 6.2C26.1 7 28.4 8.7 29.8 11"
                    stroke={`url(#${amberGradId})`}
                    strokeWidth="2.9"
                    strokeLinecap="round"
                />
                <path
                    d="M25.6 11.4L30.4 11.8L29.6 7.1"
                    stroke={`url(#${amberGradId})`}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* bottom curved arrow in Electric Violet curving down and pointing left */}
                <path
                    d="M29.5 22.5C26.8 29.2 19.5 31.6 12.8 29.8C9.9 29 7.6 27.3 6.2 25"
                    stroke={`url(#${violetGradId})`}
                    strokeWidth="2.9"
                    strokeLinecap="round"
                />
                <path
                    d="M10.4 24.6L5.6 24.2L6.4 28.9"
                    stroke={`url(#${violetGradId})`}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </g>

            {/* centered geometric hourglass */}
            <path
                d="M13 11.5H23"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
            />
            <path
                d="M13 24.5H23"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
            />
            <path
                d="M14 11.5H22L19.1 16.9L18 18L19.1 19.1L22 24.5H14L16.9 19.1L18 18L16.9 16.9L14 11.5Z"
                fill={`url(#${glassGradId})`}
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            {/* tiny warm amber sand bead in lower bulb */}
            <path
                d="M15.8 23H20.2L18 20.5L15.8 23Z"
                fill="#FFB454"
            />
        </svg>
    );
}

// backward-compatible alias so any component importing BrandSwapIcon renders the new logo
export const BrandSwapIcon = SkillSwapLogo;

// minimalist geometric market grid awning in Electric Violet & Warm Amber
export function NavMarketplaceIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-bob">
                <rect
                    x="4.5"
                    y="10.5"
                    width="15"
                    height="9.5"
                    rx="2.5"
                    fill="#FFF0DC"
                    stroke="currentColor"
                    strokeWidth="1.7"
                />
                <path
                    d="M3.5 9.2L5.3 4.5H18.7L20.5 9.2C20.5 10.6 19.3 11.5 18 11.5C16.7 11.5 15.8 10.6 15.8 9.4C15.8 10.6 14.8 11.5 13.5 11.5C12.2 11.5 11.3 10.6 11.3 9.4C11.3 10.6 10.3 11.5 9 11.5C7.7 11.5 6.8 10.6 6.8 9.4C6.8 10.6 5.8 11.5 4.7 11.5C3.9 11.5 3.5 10.5 3.5 9.2Z"
                    fill="#A855F7"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                />
                <path
                    d="M9.5 20V15.5C9.5 14.4 10.4 13.5 11.5 13.5H12.5C13.6 13.5 14.5 14.4 14.5 15.5V20"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
            </g>
            <circle
                cx="19.2"
                cy="4.8"
                r="1.7"
                fill="#FFB454"
                stroke="currentColor"
                strokeWidth="1.1"
                className="anim-sparkle"
            />
        </svg>
    );
}

// Warm Amber & Soft Ivory minimalist credit wallet
export function NavWalletIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-coin" style={{ transformOrigin: "12px 13px" }}>
                <path
                    d="M4.5 9.5C4.5 7.6 6 6 8 6H16.5C18.2 6 19.5 7.3 19.5 9V17C19.5 18.9 17.9 20.5 16 20.5H8C6.1 20.5 4.5 18.9 4.5 17V9.5Z"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.7"
                />
                <path
                    d="M7.5 6L9.5 3.8H14.5L16.5 6"
                    fill="#C084FC"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <rect
                    x="13.5"
                    y="11"
                    width="6.5"
                    height="5"
                    rx="2"
                    fill="#FFF0DC"
                    stroke="#100D19"
                    strokeWidth="1.5"
                />
                <circle cx="16.3" cy="13.5" r="1.2" fill="#A855F7" />
            </g>
        </svg>
    );
}

// Electric Violet & Warm Amber calendar clock
export function NavSessionsIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <rect
                x="3.5"
                y="5"
                width="17"
                height="15.5"
                rx="3.5"
                fill="#FFF0DC"
                stroke="currentColor"
                strokeWidth="1.7"
            />
            <path
                d="M3.5 9.5H20.5V8.5C20.5 6.6 18.9 5 17 5H7C5.1 5 3.5 6.6 3.5 8.5V9.5Z"
                fill="#A855F7"
                stroke="currentColor"
                strokeWidth="1.7"
            />
            <path
                d="M8 3.2V6M16 3.2V6"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
            />
            <circle
                cx="12"
                cy="14.5"
                r="3.8"
                fill="#100D19"
                stroke="#FFB454"
                strokeWidth="1.6"
            />
            <path
                d="M12 12.6V14.5L13.5 15.4"
                stroke="#FFB454"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="anim-tick"
            />
        </svg>
    );
}

// Electric Violet mentor mortarboard with Warm Amber tassel
export function NavMentorIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-cap">
                <path
                    d="M3 9.5L12 5L21 9.5L12 14L3 9.5Z"
                    fill="#A855F7"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                />
                <path
                    d="M6.8 11.8V16.2C6.8 17.8 9.1 19 12 19C14.9 19 17.2 17.8 17.2 16.2V11.8"
                    fill="#FFF0DC"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M19.5 10.5V15.5"
                    stroke="#FFB454"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                <circle
                    cx="19.5"
                    cy="16.5"
                    r="1.5"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.1"
                />
            </g>
        </svg>
    );
}

// Warm Amber credit token with Electric Violet sparkle
export function CoinSparkleIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-coin" style={{ transformOrigin: "11px 12px" }}>
                <circle
                    cx="11"
                    cy="12.5"
                    r="7.5"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.7"
                />
                <circle
                    cx="11"
                    cy="12.5"
                    r="4.5"
                    fill="#FFF0DC"
                    stroke="#100D19"
                    strokeWidth="1.3"
                />
                <path
                    d="M11 10.2V14.8M9.3 12.5H12.7"
                    stroke="#A855F7"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                />
            </g>
            <path
                d="M19.2 3.5L19.8 5.2L21.5 5.8L19.8 6.4L19.2 8.1L18.6 6.4L16.9 5.8L18.6 5.2L19.2 3.5Z"
                fill="#A855F7"
                stroke="currentColor"
                strokeWidth="1"
                strokeLinejoin="round"
                className="anim-sparkle"
            />
        </svg>
    );
}

// Electric Violet & Warm Amber geometric hourglass icon
export function HourglassRuleIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-wiggle" style={{ transformOrigin: "12px 12px" }}>
                <path
                    d="M6.5 4H17.5M6.5 20H17.5"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                />
                <path
                    d="M8 4.5V7.5C8 9.6 10 11 12 12C14 11 16 9.6 16 7.5V4.5H8Z"
                    fill="#C084FC"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                />
                <path
                    d="M8 19.5V16.5C8 14.4 10 13 12 12C14 13 16 14.4 16 16.5V19.5H8Z"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                />
            </g>
        </svg>
    );
}

// Soft Ivory & Electric Violet ticket stub
export function TicketStampIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-bob">
                <path
                    d="M4 7.5C4 6.4 4.9 5.5 6 5.5H18C19.1 5.5 20 6.4 20 7.5V10C18.9 10 18 10.9 18 12C18 13.1 18.9 14 20 14V16.5C20 17.6 19.1 18.5 18 18.5H6C4.9 18.5 4 17.6 4 16.5V14C5.1 14 6 13.1 6 12C6 10.9 5.1 10 4 10V7.5Z"
                    fill="#FFF0DC"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                />
                <path
                    d="M10 6V18"
                    stroke="#100D19"
                    strokeWidth="1.5"
                    strokeDasharray="2.2 2.2"
                    strokeLinecap="round"
                />
                <path
                    d="M12.8 12L14.3 13.5L17 10.5"
                    stroke="#A855F7"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </g>
        </svg>
    );
}

// Electric Violet & Warm Amber mathematical compass
export function CompassPickIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <circle
                cx="12"
                cy="12"
                r="8.5"
                fill="#A855F7"
                stroke="currentColor"
                strokeWidth="1.7"
            />
            <path
                d="M15.1 8.9L13.1 13.1L8.9 15.1L10.9 10.9L15.1 8.9Z"
                fill="#FFB454"
                stroke="#100D19"
                strokeWidth="1.5"
                strokeLinejoin="round"
                className="anim-wiggle"
                style={{ transformOrigin: "12px 12px" }}
            />
            <circle
                cx="19"
                cy="5"
                r="1.5"
                fill="#FFB454"
                stroke="currentColor"
                strokeWidth="1.1"
                className="anim-sparkle"
            />
        </svg>
    );
}

// minimalist math notebook with Electric Violet spine & Warm Amber pencil
export function EmptyNotebookIcon({ className = "h-10 w-10" }: IconProps) {
    return (
        <svg
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-bob">
                <rect
                    x="5"
                    y="7"
                    width="22"
                    height="24"
                    rx="3.5"
                    fill="#FFF0DC"
                    stroke="currentColor"
                    strokeWidth="1.8"
                />
                <path d="M11 7V31" stroke="#A855F7" strokeWidth="2.6" />
                <path
                    d="M14.5 13H23M14.5 17.5H21.5M14.5 22H19.5"
                    stroke="#100D19"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                />
                <path
                    d="M3.5 12H6.5M3.5 18H6.5M3.5 24H6.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                />
            </g>
            <g className="anim-wiggle" style={{ transformOrigin: "28px 20px" }}>
                <path
                    d="M25.5 23.5L31.5 13.2L34 14.7L28 25L24.5 26.5L25.5 23.5Z"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                />
            </g>
        </svg>
    );
}

// Warm Amber & Electric Violet reset loop
export function ResetLoopIcon({ className = "h-4 w-4" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={`${className} anim-spin`}
        >
            <path
                d="M4.5 11.5C4.5 7.4 7.9 4 12 4C15.1 4 17.8 5.9 18.9 8.6"
                stroke="#FFB454"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <path
                d="M19.5 5V9H15.5"
                stroke="#FFB454"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M19.5 12.5C19.5 16.6 16.1 20 12 20C8.9 20 6.2 18.1 5.1 15.4"
                stroke="#A855F7"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <path
                d="M4.5 19V15H8.5"
                stroke="#A855F7"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

// Warm Amber trophy cup with Electric Violet ribbon
export function NavLeaderboardIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-bob">
                <path
                    d="M7 5H17V10.2C17 13.1 14.8 15.2 12 15.2C9.2 15.2 7 13.1 7 10.2V5Z"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                />
                <path
                    d="M7 6.5H4.5C4.5 9.2 5.4 10.6 7 11M17 6.5H19.5C19.5 9.2 18.6 10.6 17 11"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M12 15.2V18.2M8.5 19.5H15.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                />
                <path
                    d="M7.5 18.2H16.5V20.2H7.5V18.2Z"
                    fill="#A855F7"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                />
            </g>
            <path
                d="M12 7.2L12.6 8.6L14 9.2L12.6 9.8L12 11.2L11.4 9.8L10 9.2L11.4 8.6L12 7.2Z"
                fill="#FFF0DC"
                stroke="#100D19"
                strokeWidth="0.9"
                strokeLinejoin="round"
                className="anim-sparkle"
            />
        </svg>
    );
}

interface ThemeIconProps extends IconProps {
    isDark: boolean;
}

// crescent moon / sun icon in Warm Amber & Electric Violet
export function ThemeToggleIcon({
    isDark,
    className = "h-4 w-4",
}: ThemeIconProps) {
    if (isDark) {
        return (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className={className}
            >
                <g className="anim-wiggle" style={{ transformOrigin: "11px 12px" }}>
                    <path
                        d="M14.5 4.2C10.5 4.6 7.5 7.9 7.5 12C7.5 16.4 11.1 20 15.5 20C17.4 20 19.1 19.3 20.5 18.2C17.2 18.1 14.5 15.4 14.5 12C14.5 8.8 16.9 6.2 20 5.9C18.4 4.8 16.5 4.1 14.5 4.2Z"
                        fill="#FFB454"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                    />
                </g>
                <path
                    d="M6 5.5L6.5 6.8L7.8 7.3L6.5 7.8L6 9.1L5.5 7.8L4.2 7.3L5.5 6.8L6 5.5Z"
                    fill="#A855F7"
                    stroke="currentColor"
                    strokeWidth="0.9"
                    className="anim-sparkle"
                />
            </svg>
        );
    }

    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-sparkle" style={{ transformOrigin: "12px 12px" }}>
                <circle
                    cx="12"
                    cy="12"
                    r="4.5"
                    fill="#FFB454"
                    stroke="currentColor"
                    strokeWidth="1.7"
                />
                <path
                    d="M12 3.2V5.2M12 18.8V20.8M3.2 12H5.2M18.8 12H20.8M5.8 5.8L7.2 7.2M16.8 16.8L18.2 18.2M18.2 5.8L16.8 7.2M7.2 16.8L5.8 18.2"
                    stroke="#A855F7"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            </g>
        </svg>
    );
}

// Soft Ivory & Electric Violet analytics chart card for study history
export function NavHistoryIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-bob">
                <rect
                    x="4"
                    y="4"
                    width="16"
                    height="16"
                    rx="3.5"
                    fill="#FFF0DC"
                    stroke="currentColor"
                    strokeWidth="1.7"
                />
                <rect x="4.5" y="4.5" width="15" height="4" rx="2" fill="#A855F7" />
                <path
                    d="M7.5 15.5L10.5 12.8L13.2 14.5L16.8 10.8"
                    stroke="#100D19"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </g>
            <circle
                cx="16.8"
                cy="10.8"
                r="1.7"
                fill="#FFB454"
                stroke="#100D19"
                strokeWidth="1.1"
                className="anim-sparkle"
            />
        </svg>
    );
}

// open editorial document icon for Course Blogs
export function NavBlogsIcon({ className = "h-5 w-5" }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <g className="anim-bob">
                <rect
                    x="4.5"
                    y="3.5"
                    width="15"
                    height="17"
                    rx="3"
                    fill="#FFF0DC"
                    stroke="currentColor"
                    strokeWidth="1.7"
                />
                <path
                    d="M8 8.5H16M8 12H16M8 15.5H13"
                    stroke="#100D19"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                />
            </g>
            <circle
                cx="18.2"
                cy="17.5"
                r="2.6"
                fill="#FFB454"
                stroke="currentColor"
                strokeWidth="1.3"
                className="anim-sparkle"
            />
        </svg>
    );
}
