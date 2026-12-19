import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { Control } from "../../../convex/lib/rules";
import { Sheet } from "@/components/Sheet";
import { Button } from "@/components/ui/button";
import type { Actions } from "@/lib/actions";
import { EVERY_DAY, SWATCHES, TEMPLATES, WEEKDAYS, type Form } from "@/lib/templates";
import { DAY_LETTERS, DAY_NAMES } from "@/lib/dates";
import type { Habit } from "@/lib/piece";

const CONTROLS: { id: Control; name: string; hint: string }[] = [
  { id: "tap", name: "Tap", hint: "One tap and it's done" },
  { id: "hold", name: "Hold", hint: "Press and hold, for things that took effort" },
  { id: "count", name: "Count", hint: "Tap once for each, up to a target" },
  { id: "amount", name: "Amount", hint: "Set a number on a ruler" },
  { id: "parts", name: "Routine", hint: "Two to four parts, such as morning and night" },
];

const blank = (): Form => ({
  name: "",
  colour: SWATCHES[0],
  control: "tap",
  target: "",
  unit: "",
  parts: ["Morning", "Night"],
  days: EVERY_DAY,
});

const fromHabit = (h: Habit): Form => ({
  name: h.name,
  colour: h.colour,
  control: h.control,
  target: h.target ? String(h.target) : "",
  unit: h.unit ?? "",
  parts: h.parts ?? ["Morning", "Night"],
  days: h.days,
});

function problem(f: Form) {
  if (!f.name.trim()) return "Give the habit a name";
  if ((f.control === "count" || f.control === "amount") && !(Number(f.target) > 0))
    return "Set a target above zero";
  if (f.control === "parts" && f.parts.some((p) => !p.trim())) return "Name each part";
  if (!f.days.length) return "Pick at least one day";
  return null;
}

// Add a habit, or change one. Templates fill the form; everything stays editable.
export function HabitSheet({
  open,
  onOpenChange,
  habit,
  preset,
  today,
  actions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit: Habit | null;
  preset?: string;
  today: string;
  actions: Actions;
}) {
  // The sheet is remounted each time it opens (see Today), so this starts fresh.
  const [form, setForm] = useState<Form>(() => {
    const t = TEMPLATES.find((x) => x.label === preset);
    return habit ? fromHabit(habit) : { ...blank(), ...t?.form };
  });
  const [tried, setTried] = useState(false);

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const issue = problem(form);

  const save = () => {
    setTried(true);
    if (issue) return;
    const needsTarget = form.control === "count" || form.control === "amount";
    const fields = {
      name: form.name.trim(),
      colour: form.colour,
      control: form.control,
      target: needsTarget ? Number(form.target) : undefined,
      unit: needsTarget && form.unit.trim() ? form.unit.trim() : undefined,
      parts: form.control === "parts" ? form.parts.map((p) => p.trim()) : undefined,
      days: [...form.days].sort((a, b) => a - b),
    };
    if (habit) void actions.update({ id: habit._id, ...fields });
    else void actions.create({ ...fields, startDate: today });
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={habit ? "Edit habit" : "New habit"}>
      {!habit && (
        <div className="chips" role="group" aria-label="Start from">
          {TEMPLATES.map((t) => (
            <button
              key={t.label}
              type="button"
              className="chip"
              style={{ "--h": t.form.colour } as React.CSSProperties}
              onClick={() => setForm({ ...blank(), ...t.form })}
            >
              <i />
              {t.label}
            </button>
          ))}
        </div>
      )}

      <label className="field">
        <span>Name</span>
        <input
          value={form.name}
          maxLength={60}
          placeholder="Floss, call home, stretch"
          onChange={(e) => set({ name: e.target.value })}
          enterKeyHint="done"
        />
      </label>

      <fieldset className="field">
        <legend>How you log it</legend>
        <div className="controls-pick">
          {CONTROLS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={form.control === c.id}
              onClick={() => set({ control: c.id })}
              style={{ "--h": form.colour } as React.CSSProperties}
            >
              <ControlGlyph id={c.id} />
              <b>{c.name}</b>
              <span>{c.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {(form.control === "count" || form.control === "amount") && (
        <div className="grid grid-cols-[7rem_1fr] gap-2.5">
          <label className="field">
            <span>Target</span>
            <input
              inputMode="decimal"
              value={form.target}
              placeholder={form.control === "count" ? "6" : "8000"}
              onChange={(e) => set({ target: e.target.value.replace(/[^\d.]/g, "") })}
            />
          </label>
          <label className="field">
            <span>Unit</span>
            <input
              value={form.unit}
              maxLength={20}
              placeholder={form.control === "count" ? "glasses" : "steps"}
              onChange={(e) => set({ unit: e.target.value })}
            />
          </label>
        </div>
      )}

      {form.control === "parts" && (
        <fieldset className="field">
          <legend>Parts</legend>
          <div className="grid gap-2">
            {form.parts.map((p, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className="flex-1"
                  value={p}
                  maxLength={24}
                  aria-label={`Part ${i + 1}`}
                  onChange={(e) =>
                    set({ parts: form.parts.map((q, k) => (k === i ? e.target.value : q)) })
                  }
                />
                {form.parts.length > 2 && (
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${p || `part ${i + 1}`}`}
                    onClick={() => set({ parts: form.parts.filter((_, k) => k !== i) })}
                  >
                    <Minus size={18} />
                  </button>
                )}
              </div>
            ))}
            {form.parts.length < 4 && (
              <button
                type="button"
                className="add-part"
                onClick={() => set({ parts: [...form.parts, ""] })}
              >
                <Plus size={16} /> Add a part
              </button>
            )}
          </div>
        </fieldset>
      )}

      <fieldset className="field">
        <legend>Days</legend>
        <div className="days">
          {DAY_LETTERS.map((d, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={form.days.includes(i)}
              aria-label={DAY_NAMES[i]}
              style={{ "--h": form.colour } as React.CSSProperties}
              onClick={() =>
                set({
                  days: form.days.includes(i)
                    ? form.days.filter((x) => x !== i)
                    : [...form.days, i],
                })
              }
            >
              {d}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <button type="button" className="mini" onClick={() => set({ days: EVERY_DAY })}>
            Every day
          </button>
          <button type="button" className="mini" onClick={() => set({ days: WEEKDAYS })}>
            Weekdays
          </button>
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>Colour</legend>
        <div className="swatches">
          {SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={form.colour === c}
              aria-label={`Colour ${SWATCHES.indexOf(c) + 1}`}
              style={{ background: c }}
              onClick={() => set({ colour: c })}
            />
          ))}
        </div>
      </fieldset>

      {tried && issue && (
        <p className="form-issue" role="alert">
          {issue}
        </p>
      )}

      <Button size="touch" className="mt-2 w-full" onClick={save}>
        {habit ? "Save changes" : "Add habit"}
      </Button>

      {habit && (
        <button
          type="button"
          className="stop-btn"
          onClick={() => {
            void actions.stop({ id: habit._id, date: today });
            onOpenChange(false);
          }}
        >
          Stop tracking
        </button>
      )}
      {habit && <p className="stop-note">Its tiles stay in this month's piece.</p>}
    </Sheet>
  );
}

function ControlGlyph({ id }: { id: Control }) {
  const common = { width: 30, height: 30, viewBox: "0 0 30 30", "aria-hidden": true } as const;
  switch (id) {
    case "tap":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="24" height="24" rx="7" className="g-fill" />
          <path d="M9.5 15.5l4 4 7-8" className="g-tick" />
        </svg>
      );
    case "hold":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="24" height="24" rx="7" className="g-soft" />
          <path d="M10 3h10a7 7 0 0 1 7 7v10" className="g-line" />
        </svg>
      );
    case "count":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="24" height="24" rx="7" className="g-soft" />
          <path d="M3 17h24v3a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7z" className="g-fill" />
        </svg>
      );
    case "amount":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="24" height="24" rx="7" className="g-soft" />
          <path d="M8 21V15M12 21v-3M15 21V11M18 21v-3M22 21V15" className="g-line" />
        </svg>
      );
    case "parts":
      return (
        <svg {...common}>
          <path d="M3 10a7 7 0 0 1 7-7h14L3 24z" className="g-fill" />
          <path d="M27 6v14a7 7 0 0 1-7 7H6z" className="g-soft" />
        </svg>
      );
  }
}
