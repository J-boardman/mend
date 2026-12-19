import { describe, expect, it } from "vite-plus/test";
import type { Id } from "../../convex/_generated/dataModel";
import { fullLog, isDone } from "../../convex/lib/rules";
import { derive, GAP, LAID, MENDED, slotKey, type CheckIn, type Habit } from "./piece";

const habit = (h: Partial<Habit> = {}): Habit =>
  ({
    _id: "h1" as Id<"habits">,
    _creationTime: 0,
    userId: "u" as Id<"users">,
    name: "Read",
    colour: "#3d5bd9",
    control: "tap",
    days: [0, 1, 2, 3, 4, 5, 6],
    startDate: "2026-12-01",
    order: 1,
    ...h,
  }) as Habit;
const done = (date: string, at = 1): CheckIn => ({
  at,
  habitId: "h1" as Id<"habits">,
  date,
  value: 1,
  parts: undefined,
  skipped: undefined,
  done: true,
});

describe("rules", () => {
  it("counts and amounts are done at the target", () => {
    expect(isDone({ control: "count", target: 6 }, { value: 5 })).toBe(false);
    expect(isDone({ control: "count", target: 6 }, { value: 6 })).toBe(true);
  });
  it("a routine needs every part", () => {
    const h = { control: "parts" as const, parts: ["Morning", "Night"] };
    expect(isDone(h, { parts: [true, false] })).toBe(false);
    expect(isDone(h, fullLog(h))).toBe(true);
  });
  it("not today is never done", () => {
    expect(isDone({ control: "tap" }, { value: 1, skipped: true })).toBe(false);
  });
});

describe("piece", () => {
  it("lays tiles for each done day", () => {
    const p = derive([habit()], [done("2026-12-01"), done("2026-12-02")], "2026-12", "2026-12-03");
    expect(p.gaps).toBe(0);
    expect(p.slots.get(slotKey("h1", "2026-12-01"))!.every((t) => p.tiles[t] === LAID)).toBe(true);
  });
  it("leaves a gap for a missed day, and mends it when the next due day is done", () => {
    const missed = derive([habit()], [done("2026-12-01")], "2026-12", "2026-12-03");
    const gap = missed.slots.get(slotKey("h1", "2026-12-02"))!;
    expect(gap.every((t) => missed.tiles[t] === GAP)).toBe(true);

    const mended = derive(
      [habit()],
      [done("2026-12-01"), done("2026-12-03", 2)],
      "2026-12",
      "2026-12-03",
    );
    expect(mended.mended).toBe(1);
    expect(gap.every((t) => mended.tiles[t] === MENDED)).toBe(true);
  });
  it("today is never a gap, and days before a habit started don't count", () => {
    const p = derive([habit({ startDate: "2026-12-10" })], [], "2026-12", "2026-12-10");
    expect(p.gaps).toBe(0);
    expect(p.laid).toBe(0);
  });
  it("tiles already laid don't move when another habit is done later today", () => {
    const a = habit();
    const b = habit({ _id: "h2" as Id<"habits">, order: 2 });
    const first = derive([a, b], [done("2026-12-01", 5)], "2026-12", "2026-12-01");
    const both = derive(
      [a, b],
      [done("2026-12-01", 5), { ...done("2026-12-01", 9), habitId: b._id }],
      "2026-12",
      "2026-12-01",
    );
    expect(both.slots.get(slotKey("h1", "2026-12-01"))).toEqual(
      first.slots.get(slotKey("h1", "2026-12-01")),
    );
  });
});
