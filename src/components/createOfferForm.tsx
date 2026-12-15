import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Plus, X } from "lucide-react";
import { useSkillSwap } from "../context/skillSwapContext";
import type { SkillCategory, SkillLevel } from "../types";
import {
    formatCredits,
    formatDurationHuman,
    formatFriendlyDateTime,
} from "../utils/formatters";
import { NavMentorIcon } from "./cuteIcons";

const CATEGORIES: SkillCategory[] = [
    "Programming",
    "Design",
    "Music",
    "Academics",
    "Languages",
    "Productivity",
];

const LEVELS: SkillLevel[] = ["Beginner", "Intermediate", "Advanced"];

const CREDIT_COSTS = [1, 2, 3, 4, 5] as const;

function formatSlotChip(timestamp: number, now: number): string {
    return formatFriendlyDateTime(timestamp, now);
}

function getLocalPresetTimestamp(
    now: number,
    daysAhead: number,
    hour: number,
): number {
    const target = new Date(now);
    target.setDate(target.getDate() + daysAhead);
    target.setHours(hour, 0, 0, 0);
    return target.getTime();
}

function getPlusThreeHoursTimestamp(now: number): number {
    const target = new Date(now + 3 * 3_600_000);
    target.setSeconds(0, 0);
    return target.getTime();
}

export function CreateOfferForm() {
    const { now, isSubmitting, createOffer } = useSkillSwap();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState<SkillCategory>("Programming");
    const [level, setLevel] = useState<SkillLevel>("Beginner");
    const [durationMinutes, setDurationMinutes] = useState<30 | 60>(30);
    const [creditCost, setCreditCost] = useState<number>(2);
    const [slotInput, setSlotInput] = useState("");
    const [slotStartTimes, setSlotStartTimes] = useState<number[]>([]);
    const [formError, setFormError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    function addTimestamp(timestamp: number) {
        setFormError(null);
        setSuccessMessage(null);
        setSlotStartTimes((prev) => {
            if (prev.includes(timestamp)) {
                return prev;
            }
            return [...prev, timestamp].sort((a, b) => a - b);
        });
    }

    function handleAddPickedSlot() {
        if (!slotInput) {
            setFormError("Pick a date and time before clicking Add Slot.");
            return;
        }
        const parsed = new Date(slotInput).getTime();
        if (!Number.isFinite(parsed)) {
            setFormError("Please enter a valid date and time.");
            return;
        }
        if (slotStartTimes.includes(parsed)) {
            setFormError("That time slot is already added.");
            return;
        }
        addTimestamp(parsed);
        setSlotInput("");
    }

    function handleRemoveSlot(timestamp: number) {
        setSlotStartTimes((prev) => prev.filter((item) => item !== timestamp));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSubmitting) {
            return;
        }
        setSuccessMessage(null);

        const result = await createOffer({
            title,
            description,
            category,
            level,
            durationMinutes,
            creditCost,
            slotStartTimes,
        });

        if (!result.ok) {
            setFormError(result.error);
            return;
        }

        setFormError(null);
        setSuccessMessage(result.message);
        setTitle("");
        setDescription("");
        setCategory("Programming");
        setLevel("Beginner");
        setDurationMinutes(30);
        setCreditCost(2);
        setSlotInput("");
        setSlotStartTimes([]);
    }

    const presets = [
        {
            label: "+3 hrs",
            getTimestamp: () => getPlusThreeHoursTimestamp(now),
        },
        {
            label: "Tomorrow 5:00 PM",
            getTimestamp: () => getLocalPresetTimestamp(now, 1, 17),
        },
        {
            label: "+2 Days 6:00 PM",
            getTimestamp: () => getLocalPresetTimestamp(now, 2, 18),
        },
    ];

    return (
        <section className="paper-card p-5 sm:p-6">
            <div className="group flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                    <NavMentorIcon className="h-5 w-5" />
                </div>
                <div>
                    <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                        Publish a New Skill Offer
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        Share a 30 or 60 minute peer session with open slots in
                        the next 7 days.
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                        <label
                            htmlFor="offer-title"
                            className="block text-xs font-bold text-[var(--ink-primary)]"
                        >
                            Skill Title
                        </label>
                        <input
                            id="offer-title"
                            type="text"
                            value={title}
                            onChange={(event) => {
                                setTitle(event.target.value);
                                setFormError(null);
                            }}
                            placeholder="e.g., React Hooks Deep Dive"
                            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <label
                            htmlFor="offer-description"
                            className="block text-xs font-bold text-[var(--ink-primary)]"
                        >
                            Description
                        </label>
                        <textarea
                            id="offer-description"
                            rows={3}
                            value={description}
                            onChange={(event) => {
                                setDescription(event.target.value);
                                setFormError(null);
                            }}
                            placeholder="Describe what learners will practice or take away from this session..."
                            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="offer-category"
                            className="block text-xs font-bold text-[var(--ink-primary)]"
                        >
                            Category
                        </label>
                        <select
                            id="offer-category"
                            value={category}
                            onChange={(event) =>
                                setCategory(event.target.value as SkillCategory)
                            }
                            className="mt-1.5 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3 py-2 text-sm font-medium text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
                        >
                            {CATEGORIES.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="offer-level"
                            className="block text-xs font-bold text-[var(--ink-primary)]"
                        >
                            Level
                        </label>
                        <select
                            id="offer-level"
                            value={level}
                            onChange={(event) =>
                                setLevel(event.target.value as SkillLevel)
                            }
                            className="mt-1.5 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3 py-2 text-sm font-medium text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
                        >
                            {LEVELS.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <span
                            id="offer-duration-label"
                            className="block text-xs font-bold text-[var(--ink-primary)]"
                        >
                            Session Duration
                        </span>
                        <div
                            role="group"
                            aria-labelledby="offer-duration-label"
                            className="mt-1.5 grid grid-cols-2 gap-2"
                        >
                            {([30, 60] as const).map((minutes) => {
                                const isSelected = durationMinutes === minutes;
                                return (
                                    <button
                                        key={minutes}
                                        type="button"
                                        onClick={() =>
                                            setDurationMinutes(minutes)
                                        }
                                        aria-pressed={isSelected}
                                        className={`cursor-pointer rounded-xl border px-3 py-2 tabular-nums text-xs font-bold transition-all ${
                                            isSelected
                                                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-[2px_2px_0px_var(--ink-primary)]"
                                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                                        }`}
                                    >
                                        {formatDurationHuman(minutes)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between">
                            <span
                                id="offer-cost-label"
                                className="text-xs font-bold text-[var(--ink-primary)]"
                            >
                                Credit Cost
                            </span>
                            <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                                1 to 5 credits
                            </span>
                        </div>
                        <div
                            role="group"
                            aria-labelledby="offer-cost-label"
                            className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-5"
                        >
                            {CREDIT_COSTS.map((cost) => {
                                const isSelected = creditCost === cost;
                                return (
                                    <button
                                        key={cost}
                                        type="button"
                                        onClick={() => setCreditCost(cost)}
                                        aria-pressed={isSelected}
                                        className={`cursor-pointer rounded-xl border px-2 py-2 tabular-nums text-xs font-bold transition-all ${
                                            isSelected
                                                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-[2px_2px_0px_var(--ink-primary)]"
                                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                                        }`}
                                    >
                                        {formatCredits(cost)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* time slots builder */}
                <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                            htmlFor="offer-slot-datetime"
                            className="text-xs font-bold text-[var(--ink-primary)]"
                        >
                            Time Slots (within next 7 days)
                        </label>
                        <span className="tabular-nums text-[11px] font-semibold text-[var(--ink-muted)]">
                            {slotStartTimes.length} slot
                            {slotStartTimes.length === 1 ? "" : "s"} added
                        </span>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                            id="offer-slot-datetime"
                            type="datetime-local"
                            value={slotInput}
                            onChange={(event) =>
                                setSlotInput(event.target.value)
                            }
                            className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 tabular-nums text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
                        />
                        <button
                            type="button"
                            onClick={handleAddPickedSlot}
                            className="paper-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Add Slot
                        </button>
                    </div>

                    {/* quick 1-click slot presets */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                            Quick presets:
                        </span>
                        {presets.map((preset) => (
                            <button
                                key={preset.label}
                                type="button"
                                onClick={() =>
                                    addTimestamp(preset.getTimestamp())
                                }
                                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 tabular-nums text-[11px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
                            >
                                + {preset.label}
                            </button>
                        ))}
                    </div>

                    {slotStartTimes.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                            {slotStartTimes.map((timestamp) => (
                                <span
                                    key={timestamp}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/12 px-3 py-1 tabular-nums text-xs font-semibold text-[var(--ink-primary)]"
                                >
                                    <span>{formatSlotChip(timestamp, now)}</span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleRemoveSlot(timestamp)
                                        }
                                        aria-label={`Remove slot ${formatSlotChip(timestamp, now)}`}
                                        className="cursor-pointer rounded-full p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {formError && (
                    <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-xl border border-[var(--status-err)]/55 bg-[var(--status-err)]/10 px-3.5 py-3 text-xs text-[var(--status-err)]"
                    >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span className="font-semibold leading-relaxed">
                            {formError}
                        </span>
                    </div>
                )}

                {successMessage && (
                    <div
                        role="status"
                        className="flex items-start gap-2.5 rounded-xl border border-[var(--status-success)]/55 bg-[var(--status-success)]/12 px-3.5 py-3 text-xs text-[var(--status-success)]"
                    >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        <span className="font-semibold leading-relaxed">
                            {successMessage}
                        </span>
                    </div>
                )}

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="paper-btn cursor-pointer rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-bold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isSubmitting
                            ? "Publishing..."
                            : "Publish Skill Offer"}
                    </button>
                </div>
            </form>
        </section>
    );
}
