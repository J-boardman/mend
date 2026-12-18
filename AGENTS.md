# Mend: map for coding agents

Mend is a habit tracker where each check-in lays tiles of a monthly mosaic. A missed check-in leaves a gap; keeping that habit the next time it's due mends the gap in gold. The design doc is `docs/mend-design-doc.html`.

Keep this file short. It is a map, not a manual.

## Stack

| Layer     | Choice                                  |
| --------- | --------------------------------------- |
| Toolchain | Vite+ (`vp`) with pnpm. Never call npm. |
| UI        | React + TypeScript, single-page app     |
| Backend   | Convex (to be added)                    |
| Auth      | WorkOS AuthKit (to be added)            |
| Hosting   | Vercel, static files only               |

## Commands

```sh
vp install   # dependencies
vp dev       # frontend on http://localhost:5173
vp check     # format, lint and type check
vp test      # tests
vp build     # production build into dist/
```

## Rules that matter

1. **Docs are local HTML files in `docs/`.** Self-contained pages the owner opens in a browser. No Markdown docs, no hosted copies.
2. **`docs/internal/` is private.** It is git-ignored and holds reference material. Never commit it, and never mention its contents in committed files.
3. **Brand tokens live in `src/index.css`.** Cornflower `#3d5bd9`, butter gold `#f2b63f` (comebacks only), clay, oat, ink, gap grey. Headings in Young Serif, interface in Figtree.
4. **Honesty in the product.** Gaps stay visible, mends are gold, and mends are never sold.
5. **Voice.** Plain, warm, specific. British spelling, sentence case, no exclamation marks, no guilt.
6. **Licence.** AGPL-3.0-only.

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
