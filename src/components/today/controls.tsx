import { useEffect, useRef, useState, type Ref } from "react";
import { buzz } from "@/lib/haptics";

// The square logging controls that sit at the start of each habit row. Each is
// a tile in the habit's colour: empty, part-filled, or full when done.
// Pointer-down doesn't reach the row, so pressing a control never starts a swipe.
const stop = (e: React.PointerEvent) => e.stopPropagation();

const Check = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      fill="none"
      stroke="#fff"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

type Base = { colour: string; name: string; ref?: Ref<HTMLButtonElement> };

// One tap. The tile flips over.
export function TapTile({
  colour,
  name,
  done,
  onToggle,
  ref,
}: Base & { done: boolean; onToggle: () => void }) {
  return (
    <button
      ref={ref}
      type="button"
      className={`ctl flip ${done ? "on" : ""}`}
      style={{ "--h": colour } as React.CSSProperties}
      aria-pressed={done}
      aria-label={`${name}: ${done ? "done, tap to undo" : "tap when done"}`}
      onPointerDown={stop}
      onClick={() => {
        buzz(8);
        onToggle();
      }}
    >
      <span className="flip-in">
        <span className="face front" />
        <span className="face back">
          <Check />
        </span>
      </span>
    </button>
  );
}

// Press and hold: a line traces round the tile, then it fills. Holding a done
// tile drains it again.
export function HoldTile({
  colour,
  name,
  done,
  onDone,
  onUndo,
  ref,
}: Base & { done: boolean; onDone: () => void; onUndo: () => void }) {
  const [p, setP] = useState(done ? 1 : 0);
  const down = useRef(false);
  const raf = useRef(0);
  const prog = useRef(p);

  useEffect(() => {
    if (!down.current) {
      prog.current = done ? 1 : 0;
      setP(prog.current);
    }
  }, [done]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const run = () => {
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const target = down.current ? (done ? 0 : 1) : done ? 1 : 0;
      const speed = down.current ? 1 / 0.9 : 1 / 0.3;
      prog.current =
        prog.current < target
          ? Math.min(target, prog.current + dt * speed)
          : Math.max(target, prog.current - dt * speed);
      setP(prog.current);
      if (down.current && prog.current === target) {
        down.current = false;
        if (done) onUndo();
        else onDone();
        return;
      }
      if (prog.current !== target) raf.current = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  };

  const start = (e: React.PointerEvent | React.KeyboardEvent) => {
    if ("pointerId" in e) {
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic events have no pointer to capture.
      }
    }
    down.current = true;
    buzz(6);
    run();
  };
  const end = () => {
    if (!down.current) return;
    down.current = false;
    run();
  };

  const full = done && p >= 1;
  return (
    <button
      ref={ref}
      type="button"
      className={`ctl hold ${full ? "on" : ""}`}
      style={{ "--h": colour, "--p": p } as React.CSSProperties}
      aria-pressed={done}
      aria-label={`${name}: ${done ? "done, press and hold to undo" : "press and hold when done"}`}
      onPointerDown={start}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) =>
        (e.key === " " || e.key === "Enter") && !e.repeat && (e.preventDefault(), start(e))
      }
      onKeyUp={end}
    >
      <svg viewBox="0 0 52 52" aria-hidden>
        <rect
          className="hold-flood"
          x="3"
          y="3"
          width="46"
          height="46"
          rx="13"
          style={{
            transform: `scale(${full ? 1 : Math.pow(p, 2) * 0.8})`,
            opacity: full ? 1 : p * 0.6,
          }}
        />
        <rect
          className="hold-trace"
          x="3"
          y="3"
          width="46"
          height="46"
          rx="13"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - p)}
        />
      </svg>
      {full ? <Check /> : p === 0 && <span className="hold-dot" aria-hidden />}
    </button>
  );
}

// One more with each tap. The tile fills from the bottom toward the target.
export function CountTile({
  colour,
  name,
  value,
  target,
  onAdd,
  ref,
}: Base & { value: number; target: number; onAdd: () => void }) {
  const done = value >= target;
  return (
    <button
      ref={ref}
      type="button"
      className={`ctl fill ${done ? "on" : ""}`}
      style={{ "--h": colour, "--p": Math.min(1, value / target) } as React.CSSProperties}
      aria-label={`${name}: ${value} of ${target}, tap to add one`}
      onPointerDown={stop}
      onClick={() => {
        buzz(8);
        onAdd();
      }}
    >
      <span className="fill-level" />
      <b key={value} className="fill-num">
        {value}
      </b>
    </button>
  );
}

// A number set on a ruler; the tile opens the ruler.
export function AmountTile({
  colour,
  name,
  value,
  target,
  onOpen,
  ref,
}: Base & { value: number; target: number; onOpen: () => void }) {
  const done = value >= target;
  return (
    <button
      ref={ref}
      type="button"
      className={`ctl fill ${done ? "on" : ""}`}
      style={{ "--h": colour, "--p": Math.min(1, value / target) } as React.CSSProperties}
      aria-label={`${name}: ${value} of ${target}, open to set`}
      onPointerDown={stop}
      onClick={onOpen}
    >
      <span className="fill-level" />
      {done ? (
        <Check />
      ) : (
        <svg width="26" height="14" viewBox="0 0 26 14" aria-hidden className="ruler-glyph">
          <path
            d="M1 13h24M3 13V5M8 13V9M13 13V3M18 13V9M23 13V5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
}

// A square split into parts (morning and night on the diagonal, or three or
// four wedges). Tap each part; when all are done the pieces close up.
export function PartsTile({
  colour,
  name,
  labels,
  parts,
  onToggle,
  ref,
}: Base & { labels: string[]; parts: boolean[]; onToggle: (i: number) => void }) {
  const n = labels.length;
  const whole = labels.every((_, i) => parts[i]);
  // Two parts split on the diagonal, first part top left; more parts are wedges, first at the top.
  const start = n === 2 ? 135 : n === 3 ? -90 : -135;
  return (
    <span
      className={`ctl parts ${whole ? "on" : ""}`}
      style={{ "--h": colour } as React.CSSProperties}
    >
      <svg viewBox="-6 -6 64 64" aria-hidden={false} role="group" aria-label={name}>
        <defs>
          <clipPath id={`sq-${n}`}>
            <rect x="0" y="0" width="52" height="52" rx="13" />
          </clipPath>
        </defs>
        {labels.map((label, i) => {
          const a0 = start + (360 / n) * i,
            a1 = a0 + 360 / n,
            mid = ((a0 + a1) / 2) * (Math.PI / 180);
          const gap = whole ? 0 : 2.6;
          return (
            <g
              key={i}
              ref={i === 0 ? (ref as Ref<SVGGElement>) : undefined}
              className={`part ${parts[i] ? "on" : ""}`}
              role="button"
              tabIndex={0}
              aria-pressed={!!parts[i]}
              aria-label={`${label}: ${parts[i] ? "done" : "not done yet"}`}
              style={{ transform: `translate(${Math.cos(mid) * gap}px, ${Math.sin(mid) * gap}px)` }}
              onPointerDown={stop as unknown as React.PointerEventHandler<SVGGElement>}
              onClick={() => {
                buzz(8);
                onToggle(i);
              }}
              onKeyDown={(e) =>
                (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onToggle(i))
              }
            >
              <path d={wedge(a0, a1)} clipPath={`url(#sq-${n})`} />
            </g>
          );
        })}
      </svg>
    </span>
  );
}

// A wedge of the 52 x 52 square from its centre, between two angles (degrees).
function wedge(a0: number, a1: number) {
  const pts: string[] = ["26 26"];
  for (let a = a0; a <= a1 + 0.01; a += 3) {
    const r = (a * Math.PI) / 180,
      c = Math.cos(r),
      s = Math.sin(r);
    const k = 40 / Math.max(Math.abs(c), Math.abs(s));
    pts.push(`${(26 + c * k).toFixed(2)} ${(26 + s * k).toFixed(2)}`);
  }
  return `M${pts.join("L")}z`;
}
