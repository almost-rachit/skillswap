import { Menu } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { BallCursor } from "./components/ballCursor";
import {
    CoinSparkleIcon,
    SkillSwapLogo,
    ThemeToggleIcon,
} from "./components/cuteIcons";
import { ErrorBoundary } from "./components/errorBoundary";
import { FaviconSync } from "./components/faviconSync";
import { Footer } from "./components/footer";
import { RollBadge } from "./components/rollBadge";
import { Sidebar } from "./components/sidebar";
import { SiteTutorial } from "./components/siteTutorial";
import { ToastStack } from "./components/toastStack";
import { SkillSwapProvider, useSkillSwap } from "./context/skillSwapContext";
import { ThemeProvider, useTheme } from "./context/themeContext";
import { isWelcomed } from "./engine/onboarding";
import { BlogsView } from "./views/blogsView";
import { ConnectPortalView } from "./views/connectPortalView";
import { HistoryView } from "./views/historyView";
import { LeaderboardView } from "./views/leaderboardView";
import { MarketplaceView } from "./views/marketplaceView";
import { MentorDeskView } from "./views/mentorDeskView";
import { SessionsView } from "./views/sessionsView";
import { WalletView } from "./views/walletView";
import { WelcomeView } from "./views/welcomeView";

const ROUTE_LABELS: Record<string, string> = {
    "/": "Marketplace",
    "/welcome": "Welcome",
    "/wallet": "Credit Wallet",
    "/sessions": "My Sessions",
    "/mentor-desk": "Mentor Desk",
    "/leaderboard": "Top Mentors",
    "/blogs": "Course Blogs",
    "/history": "Study History",
};

function FirstVisitGate({ children }: { children: ReactNode }) {
    if (!isWelcomed()) {
        return <Navigate to="/welcome" replace />;
    }
    return <>{children}</>;
}

function AppLayout({
    onOpenTutorial,
}: {
    onOpenTutorial: () => void;
}) {
    const location = useLocation();
    const { activeBalance } = useSkillSwap();
    const { isDark, toggleTheme } = useTheme();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // reset scroll cleanly to top whenever active route changes
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    const routeLabel = location.pathname.startsWith("/connect/")
        ? "Session Room"
        : (ROUTE_LABELS[location.pathname] ?? "Marketplace");

    return (
        <div className="flex min-h-screen w-full overflow-x-clip text-[var(--ink-primary)]">
            <Sidebar
                mobileOpen={mobileOpen}
                onCloseMobile={() => setMobileOpen(false)}
                collapsed={sidebarCollapsed}
                onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
                onExpandSidebar={() => setSidebarCollapsed(false)}
                onOpenTutorial={onOpenTutorial}
            />

            <div className="flex min-w-0 flex-1 w-full flex-col overflow-x-hidden">
                {/* slim top utility header */}
                <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-sm">
                    <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => setMobileOpen(true)}
                                aria-label="Open navigation sidebar"
                                className="paper-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--ink-primary)] lg:hidden"
                            >
                                <Menu className="h-4 w-4" />
                            </button>

                            <Link
                                to="/welcome"
                                className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold tracking-tight text-[var(--ink-primary)] lg:hidden"
                            >
                                <SkillSwapLogo className="h-5 w-5" />
                                <span>SkillSwap</span>
                            </Link>

                            <div className="hidden items-center gap-2 text-xs text-[var(--ink-muted)] sm:flex">
                                <span className="opacity-65">SkillSwap</span>
                                <span aria-hidden="true">/</span>
                                <span className="font-semibold text-[var(--ink-primary)]">
                                    {routeLabel}
                                </span>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                            {/* usable credit balance pill strictly separated from roll badge */}
                            <Link
                                to="/wallet"
                                title="Open Credit Wallet"
                                className="paper-btn inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold tabular-nums text-[var(--amber-ink)] hover:border-[#F4A340]"
                            >
                                <CoinSparkleIcon className="h-3.5 w-3.5" />
                                <span>
                                    {activeBalance}{" "}
                                    {activeBalance === 1 ? "credit" : "credits"}
                                </span>
                            </Link>

                            <button
                                type="button"
                                onClick={toggleTheme}
                                aria-label={
                                    isDark
                                        ? "Switch to light mode"
                                        : "Switch to dark mode"
                                }
                                title={
                                    isDark
                                        ? "Switch to light mode"
                                        : "Switch to dark mode"
                                }
                                className="paper-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#F4A340]"
                            >
                                <ThemeToggleIcon
                                    isDark={isDark}
                                    className="h-4.5 w-4.5"
                                />
                            </button>

                            <RollBadge align="right" />
                        </div>
                    </div>
                </header>

                {/* min-h keeps Footer below initial fold until user scrolls */}
                <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-6xl flex-1 px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
                    <div key={location.pathname} className="motion-blur-page">
                        <Outlet />
                    </div>
                </main>

                <Footer />
            </div>
        </div>
    );
}

export function App() {
    const [tutorialOpen, setTutorialOpen] = useState(false);

    return (
        <ErrorBoundary>
            <ThemeProvider>
                <SkillSwapProvider>
                <FaviconSync />
                <BallCursor />
                <Routes>
                    <Route
                        element={
                            <AppLayout
                                onOpenTutorial={() => setTutorialOpen(true)}
                            />
                        }
                    >
                        <Route
                            path="/"
                            element={
                                <FirstVisitGate>
                                    <MarketplaceView />
                                </FirstVisitGate>
                            }
                        />
                        <Route
                            path="/welcome"
                            element={
                                <WelcomeView
                                    onStartTutorial={() =>
                                        setTutorialOpen(true)
                                    }
                                />
                            }
                        />
                        <Route path="/wallet" element={<WalletView />} />
                        <Route path="/sessions" element={<SessionsView />} />
                        <Route
                            path="/mentor-desk"
                            element={<MentorDeskView />}
                        />
                        <Route
                            path="/leaderboard"
                            element={<LeaderboardView />}
                        />
                        <Route path="/blogs" element={<BlogsView />} />
                        <Route path="/history" element={<HistoryView />} />
                        <Route
                            path="/connect/:bookingId"
                            element={<ConnectPortalView />}
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                </Routes>
                <SiteTutorial
                    isOpen={tutorialOpen}
                    onClose={() => setTutorialOpen(false)}
                />
                <ToastStack />
            </SkillSwapProvider>
        </ThemeProvider>
        </ErrorBoundary>
    );
}

export default App;
