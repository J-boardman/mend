import { v, type Infer } from "convex/values";

// How a habit is logged. Shared by the server and the app, so an optimistic
// update and the stored check-in always agree on whether a habit is done.
export const control = v.union(
  v.literal("tap"), // one tap
  v.literal("hold"), // press and hold
  v.literal("count"), // one more each tap, up to a target
  v.literal("amount"), // a number from a ruler, at or above a target
  v.literal("parts"), // every part, such as morning and night
);
export type Control = Infer<typeof control>;

type Rule = { control: Control; target?: number; parts?: string[] };
type Log = { value?: number; parts?: boolean[]; skipped?: boolean };

export function isDone(habit: Rule, log: Log): boolean {
  if (log.skipped) return false;
  switch (habit.control) {
    case "tap":
    case "hold":
      return (log.value ?? 0) >= 1;
    case "count":
    case "amount":
      return (log.value ?? 0) >= (habit.target ?? 1);
    case "parts":
      return (
        (habit.parts?.length ?? 0) > 0 && habit.parts!.every((_, i) => log.parts?.[i] === true)
      );
  }
}

// What a full log looks like, for "swipe right: done".
export function fullLog(habit: Rule): Log {
  switch (habit.control) {
    case "tap":
    case "hold":
      return { value: 1 };
    case "count":
    case "amount":
      return { value: habit.target ?? 1 };
    case "parts":
      return { parts: (habit.parts ?? []).map(() => true) };
  }
}

export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
export const isMonth = (s: string) => /^\d{4}-\d{2}$/.test(s);

// The day after the last day of a month, "2026-12" → "2027-01-01"
export function monthEnd(month: string) {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}
