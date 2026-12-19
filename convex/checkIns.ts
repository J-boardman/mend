import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { currentUser, userIdForWrite } from "./lib/auth";
import { isDate, isDone, isMonth, monthEnd } from "./lib/rules";

// Every check-in in a month, "2026-12". Small: at most habits × days.
export const month = query({
  args: { month: v.string() },
  handler: async (ctx, { month }) => {
    if (!isMonth(month)) throw new ConvexError("Bad month");
    const user = await currentUser(ctx);
    if (!user) return [];
    const rows = await ctx.db
      .query("checkIns")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", user._id).gte("date", `${month}-01`).lt("date", monthEnd(month)),
      )
      .take(2000);
    // `at` orders the day's check-ins, so tiles already laid never move.
    return rows.map(({ _creationTime, habitId, date, value, parts, skipped, done }) => ({
      at: _creationTime,
      habitId,
      date,
      value,
      parts,
      skipped,
      done,
    }));
  },
});

async function ownHabit(ctx: MutationCtx, userId: Id<"users">, id: Id<"habits">) {
  const habit = await ctx.db.get("habits", id);
  if (!habit || habit.userId !== userId) throw new ConvexError("Habit not found");
  return habit;
}

// Logs a habit for a day. Pass the whole state for that day: it replaces what
// was there. Done is worked out here from the habit's rule.
export const log = mutation({
  args: {
    habitId: v.id("habits"),
    date: v.string(),
    value: v.optional(v.number()),
    parts: v.optional(v.array(v.boolean())),
    skipped: v.optional(v.boolean()),
  },
  handler: async (ctx, { habitId, date, value, parts, skipped }) => {
    if (!isDate(date)) throw new ConvexError("Bad date");
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1e7))
      throw new ConvexError("That number is out of range");
    const userId = await userIdForWrite(ctx);
    const habit = await ownHabit(ctx, userId, habitId);
    const done = isDone(habit, { value, parts, skipped });
    const existing = await ctx.db
      .query("checkIns")
      .withIndex("by_habit_date", (q) => q.eq("habitId", habitId).eq("date", date))
      .unique();
    const entry = { value, parts, skipped, done };
    if (existing) await ctx.db.patch("checkIns", existing._id, entry);
    else await ctx.db.insert("checkIns", { userId, habitId, date, ...entry });
  },
});

// Clears a day back to nothing logged.
export const clear = mutation({
  args: { habitId: v.id("habits"), date: v.string() },
  handler: async (ctx, { habitId, date }) => {
    const user = await currentUser(ctx);
    if (!user) return;
    await ownHabit(ctx, user._id, habitId);
    const existing = await ctx.db
      .query("checkIns")
      .withIndex("by_habit_date", (q) => q.eq("habitId", habitId).eq("date", date))
      .unique();
    if (existing) await ctx.db.delete("checkIns", existing._id);
  },
});
