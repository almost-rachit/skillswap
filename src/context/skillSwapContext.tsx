import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import {
    apiBookSession,
    apiCancelBooking,
    apiCompleteBooking,
    apiCreateOffer,
    apiRateBooking,
    apiResetDemo,
    createIdempotencyKey,
    fetchState,
    getApiConnectionState,
    getConfiguredBackendMode,
} from "../api/client";
import { resetStoredBlogs } from "../data/blogs";
import { clearStoredMeetData } from "../data/meetLinks";
import {
    auditSystemCredits,
    getActiveMember,
    getMemberBalance,
    getWalletSummary,
    switchActiveMember as engineSwitchActiveMember,
} from "../engine/engine";
import {
    isValidPersistedState,
    loadState,
    saveState,
    STORAGE_KEY,
} from "../engine/storage";
import type {
    BackendStatus,
    BookSessionResultData,
    CancelBookingResultData,
    CompleteBookingResultData,
    CreateOfferInput,
    CreateOfferResultData,
    EngineResult,
    Member,
    RateBookingResultData,
    SkillSwapState,
    SystemCreditAudit,
    WalletSummary,
} from "../types";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
    id: string;
    variant: ToastVariant;
    title?: string;
    message: string;
}

interface PushToastInput {
    variant: ToastVariant;
    title?: string;
    message: string;
}

interface SkillSwapContextValue {
    state: SkillSwapState;
    now: number;
    activeMember: Member;
    activeBalance: number;
    activeWalletSummary: WalletSummary;
    systemAudit: SystemCreditAudit;
    isSubmitting: boolean;
    pendingAction: string | null;
    backendStatus: BackendStatus;
    toasts: ToastItem[];
    pushToast: (toast: PushToastInput) => void;
    dismissToast: (id: string) => void;
    bookSession: (
        offerId: string,
        slotId: string,
    ) => Promise<EngineResult<BookSessionResultData>>;
    cancelBooking: (
        bookingId: string,
    ) => Promise<EngineResult<CancelBookingResultData>>;
    completeBooking: (
        bookingId: string,
    ) => Promise<EngineResult<CompleteBookingResultData>>;
    rateBooking: (
        bookingId: string,
        rating: number,
    ) => Promise<EngineResult<RateBookingResultData>>;
    createOffer: (
        input: CreateOfferInput,
    ) => Promise<EngineResult<CreateOfferResultData>>;
    switchMember: (memberId: string) => EngineResult;
    resetDemo: () => Promise<void>;
}

const CLOCK_REFRESH_MS = 15_000;
const TOAST_TTL_MS = 4_500;
const MAX_VISIBLE_TOASTS = 4;

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

export function SkillSwapProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<SkillSwapState>(() => loadState());
    const [now, setNow] = useState<number>(() => Date.now());
    const [pendingAction, setPendingAction] = useState<string | null>(null);
    const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() =>
        Date.now(),
    );
    const [apiConnected, setApiConnected] = useState<boolean>(() =>
        getApiConnectionState(),
    );
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    // keep latest state and pending lock accessible across async calls
    const stateRef = useRef<SkillSwapState>(state);
    const pendingActionRef = useRef<string | null>(null);
    const toastTimersRef = useRef<Map<string, number>>(new Map());
    const toastSeqRef = useRef(0);

    const commitState = useCallback((nextState: SkillSwapState) => {
        stateRef.current = nextState;
        setState(nextState);
        saveState(nextState);
        setLastSyncedAt(Date.now());
        setApiConnected(getApiConnectionState());
    }, []);

    // safeguard sync so any state transition stays persisted across reloads
    useEffect(() => {
        stateRef.current = state;
        saveState(state);
    }, [state]);

    // hydrate from /api/state when API mode is explicitly enabled
    useEffect(() => {
        if (getConfiguredBackendMode() !== "api") {
            return;
        }
        let cancelled = false;
        void fetchState().then((res) => {
            if (!cancelled && res.ok) {
                commitState(res.state);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [commitState]);

    // keep multiple browser tabs synchronized when localStorage changes externally
    useEffect(() => {
        function handleStorage(event: StorageEvent) {
            if (event.key !== STORAGE_KEY) {
                return;
            }
            if (event.newValue === null) {
                const fresh = loadState();
                stateRef.current = fresh;
                setState(fresh);
                return;
            }
            try {
                const parsed: unknown = JSON.parse(event.newValue);
                if (isValidPersistedState(parsed)) {
                    const normalized: SkillSwapState = {
                        ...parsed,
                        version: parsed.version ?? 1,
                    };
                    stateRef.current = normalized;
                    setState(normalized);
                }
            } catch {
                // ignore malformed storage payloads from external tabs
            }
        }

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    // refresh the live clock every 15s for past-slot, refund, and completion checks
    useEffect(() => {
        const intervalId = window.setInterval(() => {
            setNow(Date.now());
        }, CLOCK_REFRESH_MS);

        return () => window.clearInterval(intervalId);
    }, []);

    // clear all pending toast timers on unmount
    useEffect(() => {
        const timers = toastTimersRef.current;
        return () => {
            for (const timerId of timers.values()) {
                window.clearTimeout(timerId);
            }
            timers.clear();
        };
    }, []);

    const dismissToast = useCallback((id: string) => {
        const timerId = toastTimersRef.current.get(id);
        if (timerId !== undefined) {
            window.clearTimeout(timerId);
            toastTimersRef.current.delete(id);
        }
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const pushToast = useCallback(
        ({ variant, title, message }: PushToastInput) => {
            toastSeqRef.current += 1;
            const id = `toast-${Date.now()}-${toastSeqRef.current}`;

            const timerId = window.setTimeout(() => {
                dismissToast(id);
            }, TOAST_TTL_MS);
            toastTimersRef.current.set(id, timerId);

            setToasts((prev) => {
                const next = [...prev, { id, variant, title, message }];
                if (next.length <= MAX_VISIBLE_TOASTS) {
                    return next;
                }
                const overflow = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
                for (const evicted of overflow) {
                    const evictedTimer = toastTimersRef.current.get(evicted.id);
                    if (evictedTimer !== undefined) {
                        window.clearTimeout(evictedTimer);
                        toastTimersRef.current.delete(evicted.id);
                    }
                }
                return next.slice(-MAX_VISIBLE_TOASTS);
            });
        },
        [dismissToast],
    );

    const activeMember = useMemo(
        () => getActiveMember(state) ?? state.members[0],
        [state],
    );

    const activeBalance = useMemo(
        () => getMemberBalance(state, state.activeMemberId),
        [state],
    );

    const activeWalletSummary = useMemo(
        () => getWalletSummary(state, state.activeMemberId),
        [state],
    );

    const systemAudit = useMemo(() => auditSystemCredits(state), [state]);

    const backendStatus = useMemo<BackendStatus>(
        () => ({
            mode: getConfiguredBackendMode(),
            connected: apiConnected,
            lastSyncedAt,
            version: state.version ?? 1,
        }),
        [apiConnected, lastSyncedAt, state.version],
    );

    const bookSession = useCallback(
        async (
            offerId: string,
            slotId: string,
        ): Promise<EngineResult<BookSessionResultData>> => {
            if (pendingActionRef.current !== null) {
                return {
                    ok: false,
                    code: "INVALID_STATUS",
                    error: "Please wait for the current action to finish.",
                };
            }

            pendingActionRef.current = "bookSession";
            setPendingAction("bookSession");
            setNow(Date.now());

            try {
                const currentState = stateRef.current;
                const result = await apiBookSession({
                    memberId: currentState.activeMemberId,
                    offerId,
                    slotId,
                    idempotencyKey: createIdempotencyKey("book"),
                    expectedVersion: currentState.version ?? 1,
                });

                if (result.ok) {
                    commitState(result.state);
                    pushToast({
                        variant: "success",
                        title: "Session Booked",
                        message: result.message,
                    });
                } else {
                    setApiConnected(getApiConnectionState());
                    pushToast({
                        variant: "error",
                        title: "Booking Blocked",
                        message: result.error,
                    });
                }

                return result;
            } finally {
                pendingActionRef.current = null;
                setPendingAction(null);
            }
        },
        [commitState, pushToast],
    );

    const cancelBooking = useCallback(
        async (
            bookingId: string,
        ): Promise<EngineResult<CancelBookingResultData>> => {
            if (pendingActionRef.current !== null) {
                return {
                    ok: false,
                    code: "INVALID_STATUS",
                    error: "Please wait for the current action to finish.",
                };
            }

            pendingActionRef.current = "cancelBooking";
            setPendingAction("cancelBooking");
            setNow(Date.now());

            try {
                const currentState = stateRef.current;
                const result = await apiCancelBooking({
                    memberId: currentState.activeMemberId,
                    bookingId,
                    idempotencyKey: createIdempotencyKey("cancel"),
                    expectedVersion: currentState.version ?? 1,
                });

                if (result.ok) {
                    commitState(result.state);
                    pushToast({
                        variant: "success",
                        title: "Booking Cancelled",
                        message: result.message,
                    });
                } else {
                    setApiConnected(getApiConnectionState());
                    pushToast({
                        variant: "error",
                        title: "Cancellation Blocked",
                        message: result.error,
                    });
                }

                return result;
            } finally {
                pendingActionRef.current = null;
                setPendingAction(null);
            }
        },
        [commitState, pushToast],
    );

    const completeBooking = useCallback(
        async (
            bookingId: string,
        ): Promise<EngineResult<CompleteBookingResultData>> => {
            if (pendingActionRef.current !== null) {
                return {
                    ok: false,
                    code: "INVALID_STATUS",
                    error: "Please wait for the current action to finish.",
                };
            }

            pendingActionRef.current = "completeBooking";
            setPendingAction("completeBooking");
            setNow(Date.now());

            try {
                const currentState = stateRef.current;
                const result = await apiCompleteBooking({
                    memberId: currentState.activeMemberId,
                    bookingId,
                    idempotencyKey: createIdempotencyKey("complete"),
                    expectedVersion: currentState.version ?? 1,
                });

                if (result.ok) {
                    commitState(result.state);
                    pushToast({
                        variant: "success",
                        title: "Session Completed",
                        message: result.message,
                    });
                } else {
                    setApiConnected(getApiConnectionState());
                    pushToast({
                        variant: "error",
                        title: "Cannot Complete Yet",
                        message: result.error,
                    });
                }

                return result;
            } finally {
                pendingActionRef.current = null;
                setPendingAction(null);
            }
        },
        [commitState, pushToast],
    );

    const rateBooking = useCallback(
        async (
            bookingId: string,
            rating: number,
        ): Promise<EngineResult<RateBookingResultData>> => {
            if (pendingActionRef.current !== null) {
                return {
                    ok: false,
                    code: "INVALID_STATUS",
                    error: "Please wait for the current action to finish.",
                };
            }

            pendingActionRef.current = "rateBooking";
            setPendingAction("rateBooking");
            setNow(Date.now());

            try {
                const currentState = stateRef.current;
                const result = await apiRateBooking({
                    memberId: currentState.activeMemberId,
                    bookingId,
                    rating,
                    idempotencyKey: createIdempotencyKey("rate"),
                    expectedVersion: currentState.version ?? 1,
                });

                if (result.ok) {
                    commitState(result.state);
                    pushToast({
                        variant: "success",
                        title: "Rating Submitted",
                        message: result.message,
                    });
                } else {
                    setApiConnected(getApiConnectionState());
                    pushToast({
                        variant: "error",
                        title: "Rating Rejected",
                        message: result.error,
                    });
                }

                return result;
            } finally {
                pendingActionRef.current = null;
                setPendingAction(null);
            }
        },
        [commitState, pushToast],
    );

    const createOffer = useCallback(
        async (
            input: CreateOfferInput,
        ): Promise<EngineResult<CreateOfferResultData>> => {
            if (pendingActionRef.current !== null) {
                return {
                    ok: false,
                    code: "INVALID_STATUS",
                    error: "Please wait for the current action to finish.",
                };
            }

            pendingActionRef.current = "createOffer";
            setPendingAction("createOffer");
            setNow(Date.now());

            try {
                const currentState = stateRef.current;
                const result = await apiCreateOffer({
                    memberId: currentState.activeMemberId,
                    input,
                    idempotencyKey: createIdempotencyKey("offer"),
                    expectedVersion: currentState.version ?? 1,
                });

                if (result.ok) {
                    commitState(result.state);
                    pushToast({
                        variant: "success",
                        title: "Offer Published",
                        message: result.message,
                    });
                } else {
                    setApiConnected(getApiConnectionState());
                    pushToast({
                        variant: "error",
                        title: "Invalid Offer Details",
                        message: result.error,
                    });
                }

                return result;
            } finally {
                pendingActionRef.current = null;
                setPendingAction(null);
            }
        },
        [commitState, pushToast],
    );

    const switchMember = useCallback(
        (memberId: string): EngineResult => {
            const currentNow = Date.now();
            setNow(currentNow);
            const currentState = stateRef.current;

            const result = engineSwitchActiveMember(currentState, memberId);

            if (result.ok) {
                commitState(result.state);
                pushToast({
                    variant: "info",
                    title: "Active Member Changed",
                    message: result.message,
                });
            } else {
                pushToast({
                    variant: "error",
                    title: "Switch Failed",
                    message: result.error,
                });
            }

            return result;
        },
        [commitState, pushToast],
    );

    const resetDemo = useCallback(async (): Promise<void> => {
        if (pendingActionRef.current !== null) {
            return;
        }

        pendingActionRef.current = "resetDemo";
        setPendingAction("resetDemo");
        setNow(Date.now());

        try {
            const result = await apiResetDemo();
            resetStoredBlogs();
            clearStoredMeetData();
            if (result.ok) {
                commitState(result.state);
                pushToast({
                    variant: "info",
                    title: "Demo Reset",
                    message: result.message,
                });
            }
        } finally {
            pendingActionRef.current = null;
            setPendingAction(null);
        }
    }, [commitState, pushToast]);

    const value = useMemo<SkillSwapContextValue>(
        () => ({
            state,
            now,
            activeMember,
            activeBalance,
            activeWalletSummary,
            systemAudit,
            isSubmitting: pendingAction !== null,
            pendingAction,
            backendStatus,
            toasts,
            pushToast,
            dismissToast,
            bookSession,
            cancelBooking,
            completeBooking,
            rateBooking,
            createOffer,
            switchMember,
            resetDemo,
        }),
        [
            state,
            now,
            activeMember,
            activeBalance,
            activeWalletSummary,
            systemAudit,
            pendingAction,
            backendStatus,
            toasts,
            pushToast,
            dismissToast,
            bookSession,
            cancelBooking,
            completeBooking,
            rateBooking,
            createOffer,
            switchMember,
            resetDemo,
        ],
    );

    return (
        <SkillSwapContext.Provider value={value}>
            {children}
        </SkillSwapContext.Provider>
    );
}

// context provider and hook intentionally share one module
// oxlint-disable-next-line react/only-export-components
export function useSkillSwap(): SkillSwapContextValue {
    const context = useContext(SkillSwapContext);
    if (!context) {
        throw new Error(
            "useSkillSwap must be used inside a SkillSwapProvider.",
        );
    }
    return context;
}
