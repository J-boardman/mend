# Hackathon log

- **Project:** Mend
- **Event:** Build Break
- **What it does:** A habit tracker where each check-in lays tiles of a monthly mosaic, and a missed habit done the next time it's due is mended in gold.
- **Live app:** https://trustworthy-pika-649.ap-southeast-2.convex.site
- **Repo:** https://github.com/J-boardman/mend
- **Frontend:** Convex static hosting
- **Convex deployment:** https://trustworthy-pika-649.ap-southeast-2.convex.cloud
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, workos, sentry
- **Convex features:** schema, indexes, queries, mutations, optimistic updates, realtime queries, static hosting
- **Auth:** WorkOS
- **AI models:** none
- **Started:** 2026-12-18T23:34:37Z
- **Last updated:** 2026-12-19T10:17:54Z

## Partner evidence

- **Convex:** users, habits and check-ins tables with indexes; queries for habits and a month of check-ins; mutations to create, edit and stop habits and to log days; serves the site through the static hosting component (`convex/schema.ts`, `convex/users.ts`, `convex/habits.ts`, `convex/checkIns.ts`, `convex/convex.config.ts`)
- **WorkOS:** AuthKit sign-in, with Convex verifying its tokens (`src/main.tsx`, `convex/auth.config.ts`, `convex.json`)
- **Sentry:** `@sentry/react` reports errors through React 19's error hooks and traces page loads by route, with the WorkOS user id as the only user field; the build uploads source maps with `@sentry/vite-plugin` when an upload token is present (`src/lib/sentry.ts`, `src/main.tsx`, `src/routes/__root.tsx`, `src/routes/index.tsx`, `vite.config.ts`)

## Log

### 2026-12-18 - 66cd9b8

Scaffolded the app with Vite+, React and TypeScript on pnpm, under AGPL-3.0. A
first landing screen shows the Mend mark, a bowl mended with gold, on the
cornflower brand colour, with matching favicons (`src/App.tsx`,
`src/BowlMark.tsx`, `src/index.css`, `public/favicon.svg`).

### 2026-12-19 - cfdb30a

Added WorkOS AuthKit sign-in backed by Convex. Signing in creates a user
record and the landing screen greets you by name. Convex verifies AuthKit
tokens, and the CLI provisions AuthKit for dev and production from
`convex.json`. Went live on Convex static hosting at the production
`.convex.site` URL, deployed with `vp run deploy`. Convex features: schema,
index, query, mutation, realtime query, static hosting component
(`convex/schema.ts`, `convex/users.ts`, `convex/auth.config.ts`,
`convex/convex.config.ts`, `src/App.tsx`, `src/main.tsx`).

### 2026-12-19 - 177fbee

Kept the sign-in session across page refreshes on the live site. AuthKit now
stores the session in local storage, because its cookie on the WorkOS domain
was blocked as third-party on `.convex.site` (`src/main.tsx`).

### 2026-12-19 - 710b73e

Made Mend an installable PWA: a web app manifest, app icons including a
maskable one, iOS home-screen tags, and a service worker that opens the app
offline without touching Convex or WorkOS traffic. The layout respects phone
safe areas (`public/manifest.webmanifest`, `public/sw.js`, `index.html`,
`src/main.tsx`, `src/index.css`).

### 2026-12-19 - a12787c

Moved the app onto TanStack Router and TanStack Query. Convex queries run
through `@convex-dev/react-query`, so a page's data starts loading when its
link is hovered or touched, and the sign-in mutation updates the UI
optimistically. Restyled with Tailwind v4 and shadcn/ui themed to the Mend
palette (`src/router.tsx`, `src/routes/`, `src/main.tsx`, `src/index.css`,
`src/components/ui/button.tsx`).

### 2026-12-19 - c2f0821

Added habits, check-ins and the Today screen. A habit has a name, colour,
days and one of five ways to log it: tap, press and hold, count, an amount
set on a ruler, or a routine split into parts. Check-ins are stored one per
habit per day, and a rule shared by Convex and the app decides when a habit
is done. Today shows the month's piece, worked out from check-ins with gaps
and gold mends; swiping a row right marks it done and left marks it not
today, and tiles fly into the piece. Every write updates the screen
optimistically (`convex/habits.ts`, `convex/checkIns.ts`,
`convex/lib/rules.ts`, `src/components/today/`, `src/lib/piece.ts`,
`src/lib/actions.ts`).

### 2026-12-19 - 470c822, d0737b6

Added Sentry to the live app. Crashes, failed page loads and unhandled errors
are reported with readable stack traces: deploys upload hidden source maps to
Sentry and delete them before the site goes up. Page loads are traced by route.
No session replay, cookies, headers or request bodies are sent, and people see
a calm error page instead of a raw one (`src/lib/sentry.ts`, `src/main.tsx`,
`src/routes/__root.tsx`, `vite.config.ts`).
