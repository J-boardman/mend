# Mend: map for coding agents

Mend is a habit tracker where each check-in lays tiles of a monthly mosaic. A missed check-in leaves a gap; doing that habit the next time it's due mends the gap in gold. The design doc is `docs/mend-design-doc.html`.

Keep this file short. It is a map, not a manual.

## Stack

| Layer     | Choice                                               |
| --------- | ---------------------------------------------------- |
| Toolchain | Vite+ (`vp`) with pnpm. Never call npm.              |
| UI        | React + TypeScript, single-page app, installable PWA |
| Routing   | TanStack Router, file-based (`src/routes/`)          |
| Data      | TanStack Query via `@convex-dev/react-query`         |
| Styling   | Tailwind v4 + shadcn/ui (`src/components/ui/`)       |
| Backend   | Convex (`convex/`)                                   |
| Auth      | WorkOS AuthKit via `@convex-dev/workos`              |
| Hosting   | Convex static hosting (`@convex-dev/static-hosting`) |

## Commands

```sh
vp install           # dependencies
vp dev               # frontend on http://localhost:5174 (fixed: WorkOS redirects point at it)
vp run dev:host      # the same, reachable from other devices on the tailnet
vp run dev:backend   # Convex: pushes functions and watches convex/
vp check             # format, lint and type check
vp test              # tests
vp build             # production build into dist/
vp run deploy        # deploy the backend to production and upload the site
```

## Layout

- `src/`: React app. `main.tsx` wires AuthKit, Convex, TanStack Query and the router; `router.tsx` builds the router and query clients; `routes/` holds one file per page (`routeTree.gen.ts` is generated, never edit it).
- `src/components/ui/`: shadcn components. Add more with `vp dlx shadcn@latest add <name>`, then check the `cn` import points at `@/lib/utils`.
- `public/`: PWA manifest, icons and `sw.js` (registered in production builds only).
- `convex/`: schema, functions and auth config. `convex/lib/` holds shared helpers.
- `convex.json`: tells Convex how to set up WorkOS for each deployment.
- `.env.production`: public build settings for the live site (production WorkOS client ID and redirect URI).

## Local backend and sign-in

- Without a Convex login, `vp run dev:backend` runs an anonymous local backend named `anonymous-mend` (URL in `.env.local`). Never use `CONVEX_AGENT_MODE=anonymous` here: it reuses a backend shared with other projects.
- The anonymous backend needs a placeholder for the auth config: `vp exec convex env set WORKOS_CLIENT_ID client_local_placeholder`. Sign-in can't work until WorkOS is connected; the app says so instead.
- To connect WorkOS: `vp exec convex login`, then `vp exec convex dev --once --configure existing --team <team> --project mend --dev-deployment cloud`. WorkOS is only provisioned for cloud deployments; a local dev deployment skips it. Convex then writes `VITE_WORKOS_CLIENT_ID` and `VITE_WORKOS_REDIRECT_URI` to `.env.local`.

## Rules that matter

1. **Docs are local HTML files in `docs/`.** Self-contained pages the owner opens in a browser. No Markdown docs, no hosted copies.
2. **`docs/internal/` is private.** It is git-ignored and holds reference material. Never commit it, and never mention its contents in committed files.
3. **Brand tokens live in `src/index.css`.** Cornflower `#3d5bd9`, butter gold `#f2b63f` (comebacks only), clay, oat, ink, gap grey. Headings in Young Serif, interface in Figtree.
4. **Honesty in the product.** Gaps stay visible, mends are gold, and mends are never sold.
5. **Voice.** Plain, warm, specific. British spelling, sentence case, no exclamation marks, no guilt.
6. **Words.** A habit is _done_, never "kept". A _check-in_ counts it; a missed day is a _gap_; a deliberate skip is _not today_; a gap made up is _mended_.
7. **Licence.** AGPL-3.0-only.
8. **Every mutation has an optimistic update.** Call mutations through `useConvexMutation(...).withOptimisticUpdate(...)`, memoised with `useMemo` (it returns a new function each render). The UI changes on tap; Convex rolls it back if the mutation fails.
9. **Routes preload their data.** A route's `loader` starts its Convex queries with `context.queryClient.prefetchQuery(convexQuery(...))`, so hovering or touching a link warms the page (`defaultPreload: "intent"`; use `preload="viewport"` on links that should warm when visible). Don't await auth-dependent queries in a loader: they wait on sign-in and would hold the page.
10. **No first-person names.** `users.current`, not `users.me`; `user`, not `me`.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
