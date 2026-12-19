import { defineApp } from "convex/server";
import { v } from "convex/values";
import staticHosting from "@convex-dev/static-hosting/convex.config";

const app = defineApp({
  // The static site owns `/`; any HTTP routes of our own live under /api.
  httpPrefix: "/api",
  env: {
    // Set by Convex's WorkOS integration once you're logged in to Convex.
    // The anonymous local backend uses a placeholder: see AGENTS.md.
    WORKOS_CLIENT_ID: v.string(),
  },
});

// Serves the built frontend from this deployment's .convex.site URL.
app.use(staticHosting, { httpPrefix: "/" });

export default app;
