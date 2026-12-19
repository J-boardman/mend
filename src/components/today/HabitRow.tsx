import { useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ChevronRight } from "lucide-react";
import { fullLog, isDone } from "../../../convex/lib/rules";
import type { Actions } from "@/lib/actions";
import { launch } from "@/lib/flight";
import { buzz } from "@/lib/haptics";
import { slotKey, type CheckIn, type Habit } from "@/lib/piece";
import { AmountSheet } from "./AmountSheet";
import { AmountTile, CountTile, HoldTile, PartsTile, TapTile } from "./controls";

type Log = { value?: number; parts?: boolean[]; skipped?: boolean };
const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");
const THRESHOLD = 88;

// One habit on Today. Swipe right for done, left for not today; or use its control.
export function HabitRow({
  habit,
  checkIn,
  date,
  actions,
  editing,
  onEdit,
}: {
  habit: Habit;
  checkIn: CheckIn | undefined;
  date: string;
  actions: Actions;
  editing: boolean;
  onEdit: () => void;
}) {
  const control = useRef<HTMLElement>(null);
  const [amountOpen, setAmountOpen] = useState(false);
  const [amountKey, setAmountKey] = useState(0);
  const x = useMotionValue(0);
  const doneUnder = useTransform(x, [0, THRESHOLD], [0, 1]);
  const skipUnder = useTransform(x, [-THRESHOLD, 0], [1, 0]);
  const crossed = useRef(0);

  const done = !!checkIn?.done;
  const skipped = !!checkIn?.skipped;
  const value = checkIn?.value ?? 0;
  const parts = checkIn?.parts ?? [];
  const key = slotKey(habit._id, date);

  // Every change goes through here: tiles fly when this makes the habit done.
  const commit = (log: Log | null) => {
    if (log && isDone(habit, log) && !done) {
      launch(key, control.current);
      buzz(14);
    }
    if (log) void actions.log({ habitId: habit._id, date, ...log });
    else void actions.clear({ habitId: habit._id, date });
  };

  const status = (() => {
    if (skipped) return "Not today";
    switch (habit.control) {
      case "tap":
        return done ? "Done" : "Tap when done";
      case "hold":
        return done ? "Done" : "Press and hold";
      case "count":
        return `${value} of ${habit.target} ${habit.unit || "times"}`;
      case "amount":
        return `${fmt(value)} of ${fmt(habit.target ?? 0)} ${habit.unit ?? ""}`.trim();
      case "parts": {
        const labels = habit.parts ?? [];
        if (done) return "Done";
        const left = labels.filter((_, i) => !parts[i]);
        return left.length === labels.length ? labels.join(" and ") : `${left.join(" and ")} to go`;
      }
    }
  })();

  const tile = (() => {
    const base = { colour: habit.colour, name: habit.name };
    switch (habit.control) {
      case "tap":
        return (
          <TapTile
            {...base}
            ref={control as React.Ref<HTMLButtonElement>}
            done={done}
            onToggle={() => commit(done ? null : { value: 1 })}
          />
        );
      case "hold":
        return (
          <HoldTile
            {...base}
            ref={control as React.Ref<HTMLButtonElement>}
            done={done}
            onDone={() => commit({ value: 1 })}
            onUndo={() => commit(null)}
          />
        );
      case "count":
        return (
          <CountTile
            {...base}
            ref={control as React.Ref<HTMLButtonElement>}
            value={value}
            target={habit.target ?? 1}
            onAdd={() => commit({ value: value + 1 })}
          />
        );
      case "amount":
        return (
          <AmountTile
            {...base}
            ref={control as React.Ref<HTMLButtonElement>}
            value={value}
            target={habit.target ?? 1}
            onOpen={() => {
              setAmountKey((k) => k + 1);
              setAmountOpen(true);
            }}
          />
        );
      case "parts": {
        const labels = habit.parts ?? [];
        return (
          <PartsTile
            {...base}
            ref={control as React.Ref<HTMLButtonElement>}
            labels={labels}
            parts={parts}
            onToggle={(i) => {
              const next = labels.map((_, k) => (k === i ? !parts[k] : !!parts[k]));
              commit(next.some(Boolean) ? { parts: next } : null);
            }}
          />
        );
      }
    }
  })();

  const swipe = (dir: 1 | -1) => {
    if (dir > 0) commit(done ? null : fullLog(habit));
    else commit(skipped ? null : { skipped: true });
  };

  return (
    <li
      className={`row ${done ? "is-done" : ""} ${skipped ? "is-skipped" : ""}`}
      style={{ "--h": habit.colour } as React.CSSProperties}
    >
      <motion.span className="row-under row-under-done" style={{ opacity: doneUnder }} aria-hidden>
        {done ? "Undo" : "Done"}
      </motion.span>
      <motion.span className="row-under row-under-skip" style={{ opacity: skipUnder }} aria-hidden>
        {skipped ? "Undo" : "Not today"}
      </motion.span>
      <motion.div
        className="row-face"
        style={{ x }}
        drag={editing ? false : "x"}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.55}
        dragSnapToOrigin
        onDrag={(_, info) => {
          const c = info.offset.x > THRESHOLD ? 1 : info.offset.x < -THRESHOLD ? -1 : 0;
          if (c !== crossed.current && c !== 0) buzz(8);
          crossed.current = c;
        }}
        onDragEnd={(_, info) => {
          crossed.current = 0;
          if (info.offset.x > THRESHOLD) swipe(1);
          else if (info.offset.x < -THRESHOLD) swipe(-1);
          animate(x, 0, { type: "spring", stiffness: 500, damping: 34 });
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "ArrowRight") swipe(1);
          if (e.key === "ArrowLeft") swipe(-1);
        }}
        tabIndex={editing ? -1 : 0}
        aria-label={`${habit.name}, ${status}. Right arrow for done, left arrow for not today.`}
      >
        <span className="row-ctl">{tile}</span>
        <span className="row-text">
          <b>{habit.name}</b>
          <span>{status}</span>
        </span>
        {!editing && habit.control === "count" && value > 0 && (
          <button
            type="button"
            className="row-minus"
            aria-label={`Take one off ${habit.name}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => commit(value - 1 > 0 ? { value: value - 1 } : null)}
          >
            −
          </button>
        )}
        {editing && (
          <button
            type="button"
            className="row-edit"
            onClick={onEdit}
            aria-label={`Edit ${habit.name}`}
          >
            <ChevronRight size={20} />
          </button>
        )}
      </motion.div>
      {habit.control === "amount" && (
        <AmountSheet
          key={amountKey}
          habit={habit}
          value={value}
          open={amountOpen}
          onOpenChange={setAmountOpen}
          onSave={(v) => commit(v > 0 ? { value: v } : null)}
        />
      )}
    </li>
  );
}
