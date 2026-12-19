# Hackathon log

- **Project:** Mend
- **Event:** Build Break
- **What it does:** A habit tracker where each check-in lays tiles of a monthly mosaic, and a missed habit kept the next time it's due is mended in gold.
- **Live app:** https://trustworthy-pika-649.ap-southeast-2.convex.site
- **Repo:** https://github.com/J-boardman/mend
- **Frontend:** Convex static hosting
- **Convex deployment:** https://trustworthy-pika-649.ap-southeast-2.convex.cloud
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, workos
- **Convex features:** schema, indexes, queries, mutations, realtime queries, static hosting
- **Auth:** WorkOS
- **AI models:** none
- **Started:** 2026-12-18T23:34:37Z
- **Last updated:** 2026-12-19T05:18:50Z

## Partner evidence

- **Convex:** users table, current-user query and first-sign-in mutation; serves the site through the static hosting component (`convex/schema.ts`, `convex/users.ts`, `convex/convex.config.ts`)
- **WorkOS:** AuthKit sign-in, with Convex verifying its tokens (`src/main.tsx`, `convex/auth.config.ts`, `convex.json`)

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
