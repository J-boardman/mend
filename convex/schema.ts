import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { control } from "./lib/rules";

// Flat records with parent pointers. Pieces come next.
export default defineSchema({
  users: defineTable({
    // Convex's stable id for the signed-in WorkOS identity
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
  }).index("by_token", ["tokenIdentifier"]),

  habits: defineTable({
    userId: v.id("users"),
    name: v.string(),
    // A brand colour as hex; the tiles a habit lays keep the piece's own colours.
    colour: v.string(),
    // How it's logged; also decides when it's done (see lib/rules.ts).
    control,
    // count and amount: done at or above this
    target: v.optional(v.number()),
    // amount: "steps", "pages", "minutes"
    unit: v.optional(v.string()),
    // parts: the names of each part, such as ["Morning", "Night"]
    parts: v.optional(v.array(v.string())),
    // Days it's due, Monday = 0
    days: v.array(v.number()),
    // The first day it counts, so a habit added mid-month leaves no earlier gaps
    startDate: v.string(),
    order: v.number(),
    // Set by "Stop tracking": no longer due from this day, but its tiles stay.
    endDate: v.optional(v.string()),
  }).index("by_user", ["userId"]),

  // One per habit per day it was logged. A missing day that was due is a gap.
  checkIns: defineTable({
    userId: v.id("users"),
    habitId: v.id("habits"),
    // The person's local date, "2026-12-19"
    date: v.string(),
    value: v.optional(v.number()),
    parts: v.optional(v.array(v.boolean())),
    // "Not today": a deliberate skip
    skipped: v.optional(v.boolean()),
    // Worked out from the habit's rule when written
    done: v.boolean(),
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_habit_date", ["habitId", "date"]),
});
