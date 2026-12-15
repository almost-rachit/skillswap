import { useState } from "react";

interface ExplainerStep {
    id: string;
    label: string;
    accent: "violet" | "amber" | "sky";
    detail: string;
}

const STEPS: ExplainerStep[] = [
    {
        id: "learn",
        label: "Learn (spend credits)",
        accent: "violet",
        detail: "Book any peer session using 1 to 5 Violet credits from your 10 starting credits.",
    },
    {
        id: "exchange",
        label: "Exchange Time",
        accent: "sky",
        detail: "Every booking and refund is derived live on a balanced ledger with zero cash.",
    },
    {
        id: "teach",
        label: "Teach (earn credits)",
        accent: "amber",
        detail: "Host 30 or 60 minute classes to earn Warm Amber credits back after sessions start.",
    },
];

// compact physics loop illustrating Learn, Exchange Time, Teach
export function JumpingBallsExplainer() {
    const [activeStepId, setActiveStepId] = useState<string>("learn");
    const activeStep =
        STEPS.find((step) => step.id === activeStepId) ?? STEPS[0];

    return (
        <div className="space-y-3 pt-1">
            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2.5">
                <svg
                    viewBox="0 0 380 124"
                    className="h-auto w-full"
                    role="img"
                    aria-label="Time credit loop animation showing Violet learning credits flowing out and Amber teaching credits returning"
                >
                    <line
                        x1="20"
                        y1="104"
                        x2="360"
                        y2="104"
                        stroke="currentColor"
                        strokeOpacity="0.16"
                        strokeWidth="1"
                    />

                    {/* top arc: Learn */}
                    <path
                        id="welcome-violet-arc"
                        d="M 54 62 Q 190 10 326 62"
                        fill="none"
                        stroke="#A855F7"
                        strokeWidth="1.6"
                        strokeDasharray="4 4"
                        strokeOpacity="0.7"
                    />

                    {/* bottom arc: Teach */}
                    <path
                        id="welcome-amber-arc"
                        d="M 326 78 Q 190 120 54 78"
                        fill="none"
                        stroke="#F4A340"
                        strokeWidth="1.6"
                        strokeDasharray="4 4"
                        strokeOpacity="0.75"
                    />

                    <circle
                        cx="54"
                        cy="70"
                        r="6"
                        fill="#A855F7"
                        fillOpacity="0.25"
                        stroke="#A855F7"
                        strokeWidth="1.6"
                    />
                    <circle
                        cx="190"
                        cy="36"
                        r="5"
                        fill="#38BDF8"
                        fillOpacity="0.25"
                        stroke="#38BDF8"
                        strokeWidth="1.5"
                    />
                    <circle
                        cx="326"
                        cy="70"
                        r="6"
                        fill="#F4A340"
                        fillOpacity="0.25"
                        stroke="#F4A340"
                        strokeWidth="1.6"
                    />

                    <text
                        x="54"
                        y="93"
                        textAnchor="middle"
                        fill="currentColor"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                        Learn
                    </text>
                    <text
                        x="190"
                        y="22"
                        textAnchor="middle"
                        fill="#38BDF8"
                        fontSize="9.5"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                        Exchange Time
                    </text>
                    <text
                        x="326"
                        y="93"
                        textAnchor="middle"
                        fill="#F4A340"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                        Teach
                    </text>

                    <circle r="5.5" fill="#A855F7">
                        <animateMotion
                            dur="3.2s"
                            repeatCount="indefinite"
                            keyPoints="0;1;1"
                            keyTimes="0;0.55;1"
                            calcMode="spline"
                            keySplines="0.4 0 0.2 1;0 0 1 1"
                        >
                            <mpath href="#welcome-violet-arc" />
                        </animateMotion>
                    </circle>

                    <circle r="5.5" fill="#F4A340">
                        <animateMotion
                            dur="3.2s"
                            begin="1.5s"
                            repeatCount="indefinite"
                            keyPoints="0;1;1"
                            keyTimes="0;0.55;1"
                            calcMode="spline"
                            keySplines="0.4 0 0.2 1;0 0 1 1"
                        >
                            <mpath href="#welcome-amber-arc" />
                        </animateMotion>
                    </circle>
                </svg>
            </div>

            <div className="flex flex-wrap gap-1.5">
                {STEPS.map((step) => {
                    const isActive = step.id === activeStepId;
                    const colorClass =
                        step.accent === "violet"
                            ? "border-[#A855F7] bg-[#A855F7]/15 text-[var(--violet-ink)]"
                            : step.accent === "amber"
                              ? "border-[#F4A340] bg-[#F4A340]/16 text-[var(--amber-ink)]"
                              : "border-[#38BDF8] bg-[#38BDF8]/15 text-[var(--status-sky)]";

                    return (
                        <button
                            key={step.id}
                            type="button"
                            onMouseEnter={() => setActiveStepId(step.id)}
                            onClick={() => setActiveStepId(step.id)}
                            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                isActive
                                    ? colorClass
                                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                            }`}
                        >
                            {step.label}
                        </button>
                    );
                })}
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                {activeStep.detail}
            </p>
        </div>
    );
}
