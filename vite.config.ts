import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

// https://vite.dev/config/
export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  // Vendored skills and Convex codegen stay exactly as their tools write them.
  fmt: { ignorePatterns: [".claude/skills/**", "convex/_generated/**", "src/routeTree.gen.ts"] },
  lint: {
    ignorePatterns: ["src/routeTree.gen.ts"],
    plugins: ["react", "typescript", "oxc"],
    rules: {
      "react/rules-of-hooks": "error",
      "react/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
          // TanStack Router route files export `Route`; shadcn exports variant helpers.
          allowExportNames: ["Route", "buttonVariants"],
        },
      ],
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    // Route files keep their page components beside `Route`; the router plugin
    // splits them and handles hot reload.
    overrides: [{ files: ["src/routes/**"], rules: { "react/only-export-components": "off" } }],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  // The router plugin must come before React: it generates src/routeTree.gen.ts.
  plugins: lazyPlugins(() => [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ]),
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Fixed port: the WorkOS redirect URIs in convex.json point at it.
  // `.ts.net` lets phones on the tailnet open it by MagicDNS name (run `vp run dev:host`).
  server: { port: 5174, strictPort: true, allowedHosts: [".ts.net"] },
});
