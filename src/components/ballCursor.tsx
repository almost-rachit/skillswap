import { useEffect, useRef } from "react";

// high-sensitivity glowing ball cursor + delicate outer ring for desktop fine pointers
export function BallCursor() {
    const dotRef = useRef<HTMLDivElement>(null);
    const ringRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) {
            return;
        }

        const finePointer = window.matchMedia("(pointer: fine)");
        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        );

        if (!finePointer.matches || reducedMotion.matches) {
            return;
        }

        document.body.classList.add("has-ball-cursor");

        let targetX = -100;
        let targetY = -100;
        let dotX = -100;
        let dotY = -100;
        let ringX = -100;
        let ringY = -100;
        let visible = false;
        let hovering = false;
        let rafId = 0;

        function updateVisibility(nextVisible: boolean) {
            visible = nextVisible;
            if (dotRef.current) {
                dotRef.current.style.opacity = nextVisible ? "1" : "0";
            }
            if (ringRef.current) {
                ringRef.current.style.opacity = nextVisible ? "1" : "0";
            }
        }

        function isInteractiveTarget(target: EventTarget | null): boolean {
            if (!(target instanceof Element)) {
                return false;
            }
            return Boolean(
                target.closest(
                    'a, button, input, select, textarea, [role="button"], article',
                ),
            );
        }

        function paintCursor() {
            // high sensitivity direct-feel tracking for the dot and fast follow for the ring
            dotX += (targetX - dotX) * 0.88;
            dotY += (targetY - dotY) * 0.88;
            ringX += (targetX - ringX) * 0.56;
            ringY += (targetY - ringY) * 0.56;

            if (dotRef.current) {
                const scale = hovering ? 1.35 : 1;
                dotRef.current.style.transform = `translate3d(${dotX - 5}px, ${dotY - 5}px, 0) scale(${scale})`;
                dotRef.current.style.backgroundColor = hovering
                    ? "#F4A340"
                    : "#A855F7";
                dotRef.current.style.boxShadow = hovering
                    ? "0 0 16px rgba(244, 163, 64, 0.85)"
                    : "0 0 14px rgba(168, 85, 247, 0.85)";
            }

            if (ringRef.current) {
                const ringScale = hovering ? 1.55 : 1;
                ringRef.current.style.transform = `translate3d(${ringX - 14}px, ${ringY - 14}px, 0) scale(${ringScale})`;
                ringRef.current.style.borderColor = hovering
                    ? "rgba(244, 163, 64, 0.8)"
                    : "rgba(168, 85, 247, 0.55)";
            }

            const stillMoving =
                Math.abs(targetX - ringX) > 0.2 ||
                Math.abs(targetY - ringY) > 0.2;

            if (visible && stillMoving) {
                rafId = window.requestAnimationFrame(paintCursor);
            } else {
                rafId = 0;
            }
        }

        function onMouseMove(event: MouseEvent) {
            targetX = event.clientX;
            targetY = event.clientY;
            hovering = isInteractiveTarget(event.target);

            if (!visible) {
                dotX = targetX;
                dotY = targetY;
                ringX = targetX;
                ringY = targetY;
                updateVisibility(true);
            }

            // update inner dot immediately on mousemove for zero input lag
            if (dotRef.current) {
                const scale = hovering ? 1.35 : 1;
                dotRef.current.style.transform = `translate3d(${targetX - 5}px, ${targetY - 5}px, 0) scale(${scale})`;
                dotRef.current.style.backgroundColor = hovering
                    ? "#F4A340"
                    : "#A855F7";
                dotRef.current.style.boxShadow = hovering
                    ? "0 0 16px rgba(244, 163, 64, 0.85)"
                    : "0 0 14px rgba(168, 85, 247, 0.85)";
            }

            if (rafId === 0) {
                rafId = window.requestAnimationFrame(paintCursor);
            }
        }

        function onMouseLeave() {
            updateVisibility(false);
        }

        window.addEventListener("mousemove", onMouseMove, { passive: true });
        document.addEventListener("mouseleave", onMouseLeave);
        window.addEventListener("blur", onMouseLeave);

        return () => {
            document.body.classList.remove("has-ball-cursor");
            window.removeEventListener("mousemove", onMouseMove);
            document.removeEventListener("mouseleave", onMouseLeave);
            window.removeEventListener("blur", onMouseLeave);
            if (rafId !== 0) {
                window.cancelAnimationFrame(rafId);
            }
        };
    }, []);

    return (
        <>
            <div
                ref={ringRef}
                aria-hidden="true"
                className="pointer-events-none fixed top-0 left-0 z-[9998] h-[28px] w-[28px] rounded-full border border-[#A855F7]/55 opacity-0 transition-opacity duration-100"
            />
            <div
                ref={dotRef}
                aria-hidden="true"
                className="pointer-events-none fixed top-0 left-0 z-[9999] h-[10px] w-[10px] rounded-full bg-[#A855F7] opacity-0 transition-opacity duration-100"
            />
        </>
    );
}
