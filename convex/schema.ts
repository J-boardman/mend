import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Flat records with parent pointers. Habits, entries and pieces come next.
export default defineSchema({
  users: defineTable({
    // Convex's stable id for the signed-in WorkOS identity
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
  }).index("by_token", ["tokenIdentifier"]),
});
