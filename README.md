# SkillSwap

**SkillSwap** is a responsive Peer Skill Exchange and Time Credit web application built with React, TypeScript, Vite, Tailwind CSS v4, and React Router. Students teach skills to earn time credits and spend credits to learn from peers ("Teach an hour, learn an hour").

---

## Core Modules

- **Welcome & Onboarding (`/welcome`):** First-visit landing showcase featuring featured live skills (`Know more`), available peer mentors, a live time credit economy summary, `Teach a skill & earn`, and an interactive 5-step site tour.
- **Skill Marketplace (`/`):** Search by skill title or mentor name, tap category chips or expandable Level and Sort controls, view personalized `Recommended for you` sessions, inspect all 8 key offer metrics in clean equal-height cards, and preview **`Know more`** pictorial and typographic course overviews.
- **Interactive Session Booking Modal:** Viewport-anchored slot picker grouped by day with live eligibility pills (`Available`, `Taken`, `Past Slot`, `Overlaps Session`, `3/3 Limit Reached`, `Need X credits`, `Your Offer`), pre-booking balance preview, unique `BK-100X` booking ticket confirmation, and quick navigation to My Sessions or Credit Wallet.
- **Credit Wallet (`/wallet`):** Live balance KPIs (`Current Balance`, `Total Earned`, `Total Spent`, `Total Refunded`), real-time ledger reconciliation stamp, filterable plain-English transaction ledger, and RFC-4180 CSV export.
- **My Sessions (`/sessions`) & Live Calendar:** Filterable learner sessions (`Booked`, `Completed`, `Cancelled`), live 2-hour refund preview inside `CancelSessionModal` (2+ hours full refund vs. under 2 hours 50% rounded down with automatic slot reopening), one-time 1 to 5 star ratings, and a sticky real-time interactive monthly mini-calendar alongside day-grouped cards.
- **Google Meet Session Room (`/connect/:bookingId`):** Live ticking countdown clock, mentor Google Meet room editor (`Create Instant Google Meet` + URL normalization + `Copy Link`), persistent pre-call readiness checklist, private scratchpad notes, credit escrow status, and quick completion or cancellation actions.
- **Mentor Desk (`/mentor-desk`):** Direct **`+ Teach a Skill`** flow (`?create=1`), chronological incoming bookings, post-start `Mark Completed` credit payouts (blocked before start time or on cancelled sessions), validated offer publisher with conflict detection and 1-click slot presets, and live listed offer summaries.
- **Insights (`Course Blogs`, `Study History`, `Top Mentors`):** Peer blog reader and publisher (`/blogs`), per-student and cohort study/teaching analytics (`/history`), and live mentor standings leaderboard (`/leaderboard`).
- **Platform Policies & Demo Controls:** Tabbed footer guide modal (`Refund Policy`, `How Credits Work`, `Booking Rules`, `Teaching Guide`), `Cmd+K` / `Ctrl+K` quick course search dropping straight into the course overview, persistent Light Cream and Dark Midnight theme toggle, interactive student roll badge (`2601030034`), 5-member demo switcher, and two-step Reset Demo.

---

## Architecture & Optional Backend

- **Single Pure Rules Engine (`src/engine/engine.ts`):** All credit math, interval overlap detection, 3-booking caps, 2-hour refund rules, completion/rating guards, and marketplace queries run as pure deterministic functions.
- **Derived Ledger Balances:** Balances are never cached on `Member`; every balance is computed directly from `10 + sum(ledger entries)` and audited via `auditSystemCredits`.
- **Persistence & Optional Upstash Redis API (`src/engine/storage.ts`, `src/api/client.ts`, `api/`):** Defaults to safe `localStorage` (`skillswap_state_v1`, `skillswap_blogs_v1`, `skillswap_meet_links_v1`, `skillswap_room_notes_v1`) with cross-tab synchronization and optional Vercel serverless `/api/*` + Upstash Redis persistence when configured (`VITE_USE_API_BACKEND=true`).

---

## Local Development & Verification

```bash
npm install
npm run dev
npm run lint
npm run build
```

Run the automated 16-scenario engine verification suite:

```bash
./node_modules/.bin/jiti scripts/verifyEngine.ts
```

## AI Tools Used

- Built with **Antigravity** and **Gemini**.
