import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "skillswap_theme_v1";

interface ThemeContextValue {
    theme: ThemeMode;
    isDark: boolean;
    toggleTheme: () => void;
    setTheme: (next: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): ThemeMode {
    if (typeof window === "undefined") {
        return "dark";
    }
    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        return stored === "light" ? "light" : "dark";
    } catch {
        return "dark";
    }
}

function writeStoredTheme(theme: ThemeMode) {
    if (typeof window === "undefined") {
        return;
    }
    try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
        // ignore storage write failures in private browsing modes
    }
}

function applyThemeClass(theme: ThemeMode) {
    if (typeof document === "undefined") {
        return;
    }
    document.documentElement.classList.toggle("dark", theme === "dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setThemeState] = useState<ThemeMode>(() => {
        const initial = readStoredTheme();
        applyThemeClass(initial);
        return initial;
    });

    useEffect(() => {
        applyThemeClass(theme);
        writeStoredTheme(theme);
    }, [theme]);

    const setTheme = useCallback((next: ThemeMode) => {
        setThemeState(next);
        applyThemeClass(next);
        writeStoredTheme(next);
    }, []);

    const toggleTheme = useCallback(() => {
        setThemeState((prev) => {
            const next: ThemeMode = prev === "dark" ? "light" : "dark";
            applyThemeClass(next);
            writeStoredTheme(next);
            return next;
        });
    }, []);

    const value = useMemo<ThemeContextValue>(
        () => ({
            theme,
            isDark: theme === "dark",
            toggleTheme,
            setTheme,
        }),
        [theme, toggleTheme, setTheme],
    );

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

// context provider and hook intentionally share one module
// oxlint-disable-next-line react/only-export-components
export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used inside a ThemeProvider.");
    }
    return context;
}
