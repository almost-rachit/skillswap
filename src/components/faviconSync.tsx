import { useEffect } from "react";

// simplified high-contrast 16x16 SkillSwap hourglass + amber/violet swap-arrows SVG
const SKILLSWAP_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="8" fill="#100D19"/><path d="M7 10.5C9.5 6.2 14 4.8 18.2 5.4C21.2 5.8 23.6 7.5 25 9.8" stroke="#FFB454" stroke-width="2.6" stroke-linecap="round"/><path d="M21.8 10.4L25.6 10.6L25.2 6.8" stroke="#FFB454" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 21.5C22.5 25.8 18 27.2 13.8 26.6C10.8 26.2 8.4 24.5 7 22.2" stroke="#A855F7" stroke-width="2.6" stroke-linecap="round"/><path d="M10.2 21.6L6.4 21.4L6.8 25.2" stroke="#A855F7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 10.5H20L17.4 15.2L16 16L17.4 16.8L20 21.5H12L14.6 16.8L16 16L14.6 15.2L12 10.5Z" fill="#C084FC" stroke="#FFF0DC" stroke-width="1.3" stroke-linejoin="round"/></svg>`;

export function FaviconSync() {
    useEffect(() => {
        document.title = "SkillSwap";

        const href = `data:image/svg+xml,${encodeURIComponent(SKILLSWAP_FAVICON_SVG)}`;
        let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
        if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
        }
        link.type = "image/svg+xml";
        link.href = href;
    }, []);

    return null;
}
