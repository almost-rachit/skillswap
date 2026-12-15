import {
    useEffect,
    useLayoutEffect,
    useRef,
    type CSSProperties,
    type ReactNode,
} from "react";
import { createPortal } from "react-dom";

export interface ModalClickOrigin {
    x: number;
    y: number;
}

interface ModalPortalProps {
    onClose: () => void;
    ariaLabelledBy?: string;
    clickOrigin?: ModalClickOrigin | null;
    maxWidthClass?: string;
    maxWidthPx?: number;
    children: ReactNode;
}

const EDGE_MARGIN = 16;

export function ModalPortal({
    onClose,
    ariaLabelledBy,
    clickOrigin = null,
    maxWidthClass = "max-w-lg",
    maxWidthPx = 512,
    children,
}: ModalPortalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);

    const hasAnchoredOrigin =
        typeof window !== "undefined" &&
        window.innerWidth >= 768 &&
        clickOrigin !== null &&
        (clickOrigin.x > 0 || clickOrigin.y > 0);

    // lock page background scroll while modal portal is open
    useEffect(() => {
        if (typeof document === "undefined") {
            return;
        }
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, []);

    // close on Escape key
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    // initial anchored geometry when desktop clickOrigin is present
    let initialStyle: CSSProperties | undefined;
    if (hasAnchoredOrigin && clickOrigin && typeof window !== "undefined") {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const width = Math.min(maxWidthPx, vw - EDGE_MARGIN * 2);
        const estimatedHeight = Math.min(540, vh - EDGE_MARGIN * 2);
        const left = Math.min(
            Math.max(EDGE_MARGIN, clickOrigin.x - width / 2),
            Math.max(EDGE_MARGIN, vw - width - EDGE_MARGIN),
        );
        const top = Math.min(
            Math.max(EDGE_MARGIN, clickOrigin.y - 120),
            Math.max(EDGE_MARGIN, vh - estimatedHeight - EDGE_MARGIN),
        );
        const originX = Math.max(0, Math.min(width, clickOrigin.x - left));
        const originY = Math.max(
            0,
            Math.min(estimatedHeight, clickOrigin.y - top),
        );

        initialStyle = {
            position: "fixed",
            left: `${left}px`,
            top: `${top}px`,
            width: `${width}px`,
            transformOrigin: `${originX}px ${originY}px`,
        };
    }

    // clamp rendered dialog strictly inside visible viewport bounds after layout
    useLayoutEffect(() => {
        const el = dialogRef.current;
        if (!el || !hasAnchoredOrigin || !clickOrigin) {
            return;
        }

        function clampToViewport() {
            if (!el || !clickOrigin) {
                return;
            }
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            if (vw < 768) {
                el.style.position = "";
                el.style.left = "";
                el.style.top = "";
                el.style.width = "";
                el.style.transformOrigin = "";
                return;
            }
            const rect = el.getBoundingClientRect();
            const width = Math.min(maxWidthPx, vw - EDGE_MARGIN * 2);
            const left = Math.min(
                Math.max(EDGE_MARGIN, clickOrigin.x - width / 2),
                Math.max(EDGE_MARGIN, vw - width - EDGE_MARGIN),
            );
            const top = Math.min(
                Math.max(EDGE_MARGIN, clickOrigin.y - 120),
                Math.max(EDGE_MARGIN, vh - rect.height - EDGE_MARGIN),
            );
            const originX = Math.max(0, Math.min(width, clickOrigin.x - left));
            const originY = Math.max(
                0,
                Math.min(rect.height, clickOrigin.y - top),
            );

            el.style.position = "fixed";
            el.style.left = `${left}px`;
            el.style.top = `${top}px`;
            el.style.width = `${width}px`;
            el.style.transformOrigin = `${originX}px ${originY}px`;
        }

        clampToViewport();
        window.addEventListener("resize", clampToViewport);
        return () => window.removeEventListener("resize", clampToViewport);
    }, [hasAnchoredOrigin, clickOrigin, maxWidthPx]);

    if (typeof document === "undefined") {
        return null;
    }

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={ariaLabelledBy}
            onClick={onClose}
            className={`fixed inset-0 z-50 bg-[#100D19]/65 backdrop-blur-[2px] ${
                hasAnchoredOrigin
                    ? "flex items-center justify-center p-4 md:block md:p-0"
                    : "flex items-center justify-center p-4"
            }`}
        >
            <div
                ref={dialogRef}
                onClick={(event) => event.stopPropagation()}
                style={initialStyle}
                className={`modal-blur-pop flex max-h-[calc(100dvh-2rem)] w-full ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-[var(--card-border)] bg-[var(--bg-surface)] shadow-2xl`}
            >
                {children}
            </div>
        </div>,
        document.body,
    );
}
