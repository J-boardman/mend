import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { monthDates, weekday } from "./dates";

export type Habit = Doc<"habits">;
export type CheckIn = FunctionReturnType<typeof api.checkIns.month>[number];

// A simple first piece: a December night of 24 x 16 square tiles. The real
// scenes and tile cuts come in week 2; tile states will be derived the same way.
export const COLS = 24;
export const ROWS = 16;
const TOTAL = COLS * ROWS;

const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};

function scene(c: number, r: number) {
  const x = (c + 0.5) / COLS,
    y = (r + 0.5) / ROWS,
    n = hash(c, r);
  const moon = Math.hypot(c + 0.5 - 18.2, r + 0.5 - 3.6);
  if (moon < 2.2) return n > 0.5 ? "#f7efe2" : "#fbf8f3";
  if (y > 0.74 - 0.06 * Math.cos((x - 0.28) * 6)) return n > 0.55 ? "#e6dccb" : "#f7efe2";
  if (x > 0.58 && x < 0.73 && y > 0.6 && y < 0.76)
    return x > 0.64 && x < 0.67 && y > 0.64 && y < 0.7 ? "#f7efe2" : "#e07a5f";
  if (y > 0.48 && y <= 0.6 && Math.abs(x - 0.655) < (y - 0.48) * 0.9) return "#22264a";
  if (y > 0.3 && y < 0.74 && Math.abs(x - 0.22) < (y - 0.3) * 0.32)
    return n > 0.6 ? "#3d7a55" : "#2f6447";
  if (y > 0.6 + 0.05 * Math.sin(x * 7 + 1)) return n > 0.5 ? "#c9d3f4" : "#b5c2ef";
  if (moon < 3.3) return "#5d78e3";
  if (y < 0.5 && n > 0.94) return "#f7efe2";
  return mix("#22264a", "#3d5bd9", clamp(y / 0.62, 0, 1) * 0.85 + n * 0.08);
}

export const COLOURS = Array.from({ length: TOTAL }, (_, i) =>
  scene(i % COLS, Math.floor(i / COLS)),
);

// A fixed laying order, loosely from the ground up, so the scene emerges as the month goes.
const key = (i: number) => (ROWS - 1 - Math.floor(i / COLS)) * 0.45 + hash(i, 7) * 9;
const ORDER = Array.from({ length: TOTAL }, (_, i) => i).sort((a, b) => key(a) - key(b));

export const EMPTY = 0,
  LAID = 1,
  GAP = 2,
  MENDED = 3;

export type Piece = {
  tiles: Uint8Array; // state per tile
  slots: Map<string, number[]>; // "habitId:date" → its tiles
  laid: number;
  gaps: number;
  mended: number;
};

export const slotKey = (habitId: string, date: string) => `${habitId}:${date}`;

export function isDue(habit: Habit, date: string) {
  if (date < habit.startDate) return false;
  if (habit.endDate && date >= habit.endDate) return false;
  return habit.days.includes(weekday(date));
}

// Derives every tile's state from habits and check-ins. Nothing about tiles is stored.
export function derive(habits: Habit[], checkIns: CheckIn[], month: string, today: string): Piece {
  const dates = monthDates(month);
  const byKey = new Map(checkIns.map((c) => [slotKey(c.habitId, c.date), c]));

  // Tiles per check-in: the month's due days share the piece.
  const expected = habits.reduce((n, h) => n + dates.filter((d) => isDue(h, d)).length, 0);
  const per = clamp(Math.floor(TOTAL / Math.max(1, expected)), 2, 24);

  type Event = { key: string; done: boolean; mended?: boolean; sort: string };
  const events: Event[] = [];
  for (const h of habits) {
    const due = dates.filter((d) => d <= today && isDue(h, d));
    due.forEach((d, i) => {
      const c = byKey.get(slotKey(h._id, d));
      if (c?.done) {
        events.push({ key: slotKey(h._id, d), done: true, sort: `${d}:0:${c.at}` });
      } else if (d < today) {
        // A gap. Done the next time it's due, and it's mended.
        const next = due[i + 1];
        const mended = !!next && !!byKey.get(slotKey(h._id, next))?.done;
        events.push({ key: slotKey(h._id, d), done: false, mended, sort: `${d}:1:${h.order}` });
      }
    });
  }
  events.sort((a, b) => (a.sort < b.sort ? -1 : a.sort > b.sort ? 1 : 0));

  const tiles = new Uint8Array(TOTAL);
  const slots = new Map<string, number[]>();
  let next = 0,
    laid = 0,
    gaps = 0,
    mended = 0;
  for (const e of events) {
    const take = ORDER.slice(next, next + per);
    next += take.length;
    const state = e.done ? LAID : e.mended ? MENDED : GAP;
    take.forEach((t) => (tiles[t] = state));
    slots.set(e.key, take);
    if (state === GAP) gaps++;
    else laid += take.length;
    if (state === MENDED) mended++;
  }
  return { tiles, slots, laid, gaps, mended };
}
