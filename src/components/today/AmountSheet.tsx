import { useRef, useState } from "react";
import { Sheet } from "@/components/Sheet";
import { Button } from "@/components/ui/button";
import { buzz, reducedMotion } from "@/lib/haptics";
import type { Habit } from "@/lib/piece";

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

// A step that keeps about ten big marks across the ruler: 8,000 steps → 1,000.
function niceStep(max: number) {
  const raw = max / 10;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
}

// Set an amount on a ruler you drag or flick. It coasts and settles.
export function AmountSheet({
  habit,
  value,
  open,
  onOpenChange,
  onSave,
}: {
  habit: Habit;
  value: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (value: number) => void;
}) {
  const target = habit.target ?? 1;
  // About ten big marks, running to a little over twice the target.
  const major = niceStep(target * 2.2);
  const max = major * Math.ceil((target * 2.2) / major);
  const minor = major / 10;
  const MAJOR_PX = 84;
  const px = MAJOR_PX / major; // pixels per unit

  // Remounted on each opening (see HabitRow), so it starts from the logged value.
  const [v, setV] = useState(value);
  const [typed, setTyped] = useState<string | null>(null);

  const drag = useRef({ on: false, x0: 0, v0: 0, lx: 0, lt: 0, vel: 0 });
  const raf = useRef(0);
  const lastMajor = useRef(Math.floor(value / major));
  const set = (n: number) => {
    const c = Math.max(0, Math.min(max, n));
    const m = Math.floor(c / major);
    if (m !== lastMajor.current) buzz(4);
    lastMajor.current = m;
    setV(c);
  };
  const settle = () => setV((x) => Math.round(x / minor) * minor);

  const done = v >= target;
  const unit = habit.unit || "";

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={habit.name}>
      <div className="grid justify-items-center gap-1 pt-2">
        <label className="amount-val">
          <input
            inputMode="decimal"
            aria-label={`${habit.name}, in ${unit || "units"}`}
            value={typed ?? fmt(v)}
            onFocus={(e) => {
              setTyped(String(Math.round(v)));
              requestAnimationFrame(() => e.target.select());
            }}
            onChange={(e) => {
              setTyped(e.target.value);
              const n = Number(e.target.value.replace(/[^\d.]/g, ""));
              if (Number.isFinite(n)) setV(Math.min(1e7, n));
            }}
            onBlur={() => setTyped(null)}
          />
        </label>
        <p className="m-0 text-[15px] text-muted-foreground">
          {unit ? `${unit}, ` : ""}
          {done ? "target reached" : `target ${fmt(target)}`}
        </p>
      </div>

      <div
        className="ruler"
        style={{ "--h": habit.colour } as React.CSSProperties}
        onPointerDown={(e) => {
          cancelAnimationFrame(raf.current);
          const d = drag.current;
          Object.assign(d, {
            on: true,
            x0: e.clientX,
            v0: v,
            lx: e.clientX,
            lt: performance.now(),
            vel: 0,
          });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.on) return;
          const now = performance.now();
          d.vel = d.vel * 0.4 + ((e.clientX - d.lx) / Math.max(1, now - d.lt)) * 0.6;
          d.lx = e.clientX;
          d.lt = now;
          set(d.v0 - (e.clientX - d.x0) / px);
        }}
        onPointerUp={() => {
          const d = drag.current;
          if (!d.on) return;
          d.on = false;
          let vel = -d.vel / px; // units per ms
          if (reducedMotion() || performance.now() - d.lt > 80 || Math.abs(d.vel) < 0.3)
            return settle();
          let t0 = performance.now();
          let cur = v;
          const coast = (t: number) => {
            const dt = t - t0;
            t0 = t;
            cur = Math.max(0, Math.min(max, cur + vel * dt));
            vel *= Math.pow(0.995, dt);
            set(cur);
            if (Math.abs(vel * px) > 0.03 && cur > 0 && cur < max)
              raf.current = requestAnimationFrame(coast);
            else settle();
          };
          raf.current = requestAnimationFrame(coast);
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: minor, ArrowUp: minor, ArrowLeft: -minor, ArrowDown: -minor }[
            e.key
          ];
          if (d) {
            e.preventDefault();
            set(Math.round((v + d) / minor) * minor);
          }
        }}
        tabIndex={0}
        role="slider"
        aria-label={`${habit.name} ruler`}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(v)}
      >
        <div
          className="ruler-strip"
          style={
            {
              width: max * px,
              transform: `translateX(${-v * px}px)`,
              "--major": `${MAJOR_PX}px`,
              "--minor": `${MAJOR_PX / 10}px`,
            } as React.CSSProperties
          }
        >
          <div className="ruler-band" style={{ left: target * px }} />
          {Array.from({ length: Math.floor(max / major) + 1 }, (_, k) => (
            <span key={k} style={{ left: k * MAJOR_PX }}>
              {short(k * major)}
            </span>
          ))}
        </div>
        <div className="ruler-needle" />
      </div>

      <div className="mt-6 grid grid-cols-[auto_1fr] gap-2.5">
        <Button size="touch" variant="secondary" onClick={() => setV(target)}>
          Set to {fmt(target)}
        </Button>
        <Button
          size="touch"
          onClick={() => {
            onSave(Math.round(v * 100) / 100);
            onOpenChange(false);
          }}
        >
          Save
        </Button>
      </div>
    </Sheet>
  );
}

const short = (n: number) =>
  n >= 1000 ? `${Number((n / 1000).toFixed(1))}k` : String(Number(n.toFixed(2)));
