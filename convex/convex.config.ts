import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    // Set by Convex's WorkOS integration once you're logged in to Convex.
    // The anonymous local backend uses a placeholder: see AGENTS.md.
    WORKOS_CLIENT_ID: v.string(),
  },
});

export default app;
