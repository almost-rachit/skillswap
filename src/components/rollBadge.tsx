import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLocation } from "react-router-dom";
import {
    STUDENT_INFO,
    STUDENT_ROLL_HIGHLIGHT,
    STUDENT_ROLL_NUMBER,
    STUDENT_ROLL_PREFIX,
} from "../config";
import { useSkillSwap } from "../context/skillSwapContext";

interface RollBadgeProps {
    align?: "left" | "right";
}

const IDENTITY_ROWS = [
    { label: "Name", value: STUDENT_INFO.name },
    { label: "Batch", value: STUDENT_INFO.batch },
    { label: "College", value: STUDENT_INFO.college },
];

export function RollBadge({ align = "left" }: RollBadgeProps) {
    const { pathname } = useLocation();
    const { activeMember } = useSkillSwap();

    // track open context so route navigation or demo-member switch closes popover automatically
    const [openContext, setOpenContext] = useState<{
        pathname: string;
        memberId: string;
    } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const isOpen =
        openContext !== null &&
        openContext.pathname === pathname &&
        openContext.memberId === activeMember.id;

    // close glass popover on outside click or Escape key
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        function handlePointerDown(event: PointerEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpenContext(null);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setOpenContext(null);
            }
        }

        document.addEventListener("pointerdown", handlePointerDown);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    function handleToggle() {
        if (isOpen) {
            setOpenContext(null);
            return;
        }
        setOpenContext({ pathname, memberId: activeMember.id });
    }

    return (
        <div ref={containerRef} className="relative inline-block">
            <button
                type="button"
                onClick={handleToggle}
                aria-expanded={isOpen}
                aria-label={`Student roll number ${STUDENT_ROLL_NUMBER}, click for student details`}
                className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3 py-1 text-[var(--ink-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap"
            >
                <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#A855F7]"
                />
                <span className="inline-flex items-baseline gap-1 leading-none">
                    <span className="tabular-nums text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        Roll
                    </span>
                    <span className="tabular-nums text-[11px] font-medium text-[var(--ink-muted)]">
                        {STUDENT_ROLL_PREFIX}
                    </span>
                    <span className="font-sans text-sm font-extrabold tracking-tight tabular-nums text-[var(--violet-ink)] sm:text-base">
                        {STUDENT_ROLL_HIGHLIGHT}
                    </span>
                </span>
                <ChevronDown
                    className={`h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform duration-150 ${
                        isOpen ? "rotate-180" : ""
                    }`}
                />
            </button>

            {isOpen && (
                <div
                    role="region"
                    aria-label="Student identity card"
                    className={`modal-blur-pop absolute top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--card-border)] bg-[var(--bg-surface)] p-4 text-[var(--ink-primary)] shadow-xl ${
                        align === "right" ? "right-0" : "left-0"
                    }`}
                >
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                        <span className="tabular-nums text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
                            Student Roll No · {STUDENT_ROLL_NUMBER}
                        </span>
                        <span className="h-2 w-2 rounded-full bg-[#A855F7]" />
                    </div>

                    <dl className="mt-3 space-y-2 text-xs">
                        {IDENTITY_ROWS.map((row) => (
                            <div
                                key={row.label}
                                className="flex items-baseline gap-1"
                            >
                                <dt className="shrink-0 tabular-nums font-semibold text-[var(--ink-muted)]">
                                    {row.label}
                                </dt>
                                <span
                                    aria-hidden="true"
                                    className="dotted-leader"
                                />
                                <dd className="text-right tabular-nums font-bold text-[var(--ink-primary)]">
                                    {row.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            )}
        </div>
    );
}
