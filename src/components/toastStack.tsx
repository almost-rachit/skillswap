import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useSkillSwap, type ToastVariant } from "../context/skillSwapContext";

const VARIANT_STYLES: Record<
    ToastVariant,
    {
        badgeBg: string;
        titleColor: string;
        Icon: typeof CheckCircle2;
    }
> = {
    success: {
        badgeBg: "bg-[var(--status-success)]/15 text-[var(--status-success)]",
        titleColor: "text-[var(--status-success)]",
        Icon: CheckCircle2,
    },
    error: {
        badgeBg: "bg-[var(--status-err)]/15 text-[var(--status-err)]",
        titleColor: "text-[var(--status-err)]",
        Icon: AlertCircle,
    },
    info: {
        badgeBg: "bg-[var(--accent-secondary)]/15 text-[var(--accent-secondary)]",
        titleColor: "text-[var(--ink-primary)]",
        Icon: Info,
    },
};

export function ToastStack() {
    const { toasts, dismissToast } = useSkillSwap();

    return (
        <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col gap-2.5 sm:right-5 sm:bottom-5 sm:left-auto sm:w-96"
        >
            {toasts.map((toast) => {
                const style = VARIANT_STYLES[toast.variant];
                const Icon = style.Icon;

                return (
                    <div
                        key={toast.id}
                        role="status"
                        className="modal-blur-pop pointer-events-auto flex items-start gap-3.5 rounded-2xl border border-[var(--card-border)] bg-[var(--bg-surface)] px-5 py-4 shadow-[var(--card-shadow)]"
                    >
                        <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] ${style.badgeBg}`}
                        >
                            <Icon className="h-4.5 w-4.5" />
                        </div>

                        <div className="min-w-0 flex-1">
                            {toast.title && (
                                <p
                                    className={`font-display text-xs font-bold tracking-tight ${style.titleColor}`}
                                >
                                    {toast.title}
                                </p>
                            )}
                            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                                {toast.message}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => dismissToast(toast.id)}
                            aria-label="Dismiss notification"
                            className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent text-[var(--ink-muted)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
