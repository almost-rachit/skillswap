import { useEffect, useRef, type RefObject } from "react";

// pulls interactive buttons/links slightly toward the pointer on fine-pointer desktops
export function useMagnetic<T extends HTMLElement = HTMLElement>(
    strength: number = 0.25,
): RefObject<T | null> {
    const ref = useRef<T | null>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || typeof window === "undefined") {
            return;
        }

        const prefersReduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;
        const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

        if (prefersReduced || !hasFinePointer) {
            return;
        }

        let rafId = 0;

        function handleMouseMove(event: MouseEvent) {
            const target = ref.current;
            if (!target) {
                return;
            }
            const rect = target.getBoundingClientRect();
            const offsetX =
                (event.clientX - (rect.left + rect.width / 2)) * strength;
            const offsetY =
                (event.clientY - (rect.top + rect.height / 2)) * strength;

            window.cancelAnimationFrame(rafId);
            rafId = window.requestAnimationFrame(() => {
                target.style.transition = "transform 90ms ease-out";
                target.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;
            });
        }

        function handleMouseLeave() {
            const target = ref.current;
            if (!target) {
                return;
            }
            window.cancelAnimationFrame(rafId);
            target.style.transition =
                "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)";
            target.style.transform = "translate3d(0px, 0px, 0)";
        }

        element.addEventListener("mousemove", handleMouseMove);
        element.addEventListener("mouseleave", handleMouseLeave);

        return () => {
            window.cancelAnimationFrame(rafId);
            element.removeEventListener("mousemove", handleMouseMove);
            element.removeEventListener("mouseleave", handleMouseLeave);
            element.style.transform = "";
            element.style.transition = "";
        };
    }, [strength]);

    return ref;
}
