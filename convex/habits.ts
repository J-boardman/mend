import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { currentUser, userIdForWrite } from "./lib/auth";
import { control, isDate } from "./lib/rules";

const MAX_HABITS = 40;

const fields = {
  name: v.string(),
  colour: v.string(),
  control,
  target: v.optional(v.number()),
  unit: v.optional(v.string()),
  parts: v.optional(v.array(v.string())),
  days: v.array(v.number()),
};

type Fields = {
  name: string;
  control: string;
  target?: number;
  parts?: string[];
  days: number[];
  colour: string;
};

function check(f: Fields) {
  const name = f.name.trim();
  if (!name || name.length > 60) throw new ConvexError("Give the habit a name up to 60 letters");
  if (!f.days.length || f.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6))
    throw new ConvexError("Pick at least one day");
  if ((f.control === "count" || f.control === "amount") && !(f.target && f.target > 0))
    throw new ConvexError("Set a target above zero");
  if (f.control === "parts" && !(f.parts && f.parts.length >= 2 && f.parts.length <= 4))
    throw new ConvexError("A routine has two to four parts");
  if (!/^#[0-9a-f]{6}$/i.test(f.colour)) throw new ConvexError("Pick a colour");
  return name;
}

async function ownHabit(ctx: MutationCtx, id: Id<"habits">) {
  const user = await currentUser(ctx);
  const habit = await ctx.db.get("habits", id);
  if (!user || !habit || habit.userId !== user._id) throw new ConvexError("Habit not found");
  return habit;
}

// Every habit, in the person's order, including stopped ones (their tiles stay
// in the piece). The app shows only those without an end date on Today.
export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    if (!user) return [];
    const habits = await ctx.db
      .query("habits")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(200);
    return habits.sort((a, b) => a.order - b.order);
  },
});

export const create = mutation({
  args: { ...fields, startDate: v.string() },
  handler: async (ctx, args) => {
    const name = check(args);
    if (!isDate(args.startDate)) throw new ConvexError("Bad date");
    const userId = await userIdForWrite(ctx);
    const existing = await ctx.db
      .query("habits")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .take(200);
    if (existing.filter((h) => !h.endDate).length >= MAX_HABITS)
      throw new ConvexError(`Mend tracks up to ${MAX_HABITS} habits`);
    const order = existing.reduce((m, h) => Math.max(m, h.order), 0) + 1;
    return await ctx.db.insert("habits", { ...args, name, userId, order });
  },
});

export const update = mutation({
  args: { id: v.id("habits"), ...fields },
  handler: async (ctx, { id, ...f }) => {
    await ownHabit(ctx, id);
    const name = check(f);
    await ctx.db.patch("habits", id, { ...f, name });
  },
});

// "Stop tracking": hidden from Today, but its past tiles stay in the piece.
export const stop = mutation({
  args: { id: v.id("habits"), date: v.string() },
  handler: async (ctx, { id, date }) => {
    if (!isDate(date)) throw new ConvexError("Bad date");
    await ownHabit(ctx, id);
    await ctx.db.patch("habits", id, { endDate: date });
  },
});
