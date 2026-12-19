import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

// https://vite.dev/config/
export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  // Vendored skills and Convex codegen stay exactly as their tools write them.
  fmt: { ignorePatterns: [".claude/skills/**", "convex/_generated/**"] },
  lint: {
    plugins: ["react", "typescript", "oxc"],
    rules: {
      "react/rules-of-hooks": "error",
      "react/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
        },
      ],
      "vite-plus/prefer-vite-plus-imports": "error",
    },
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
  plugins: lazyPlugins(() => [react()]),
  // Fixed port: the WorkOS redirect URIs in convex.json point at it.
  // `.ts.net` lets phones on the tailnet open it by MagicDNS name (run `vp run dev:host`).
  server: { port: 5174, strictPort: true, allowedHosts: [".ts.net"] },
});
