import { memo, useLayoutEffect, useRef } from "react";
import { COLOURS, EMPTY, GAP, LAID, MENDED, type Piece } from "@/lib/piece";
import { pendingKey, takeFlight } from "@/lib/flight";
import { reducedMotion } from "@/lib/haptics";

const CLASS = { [EMPTY]: "", [LAID]: "on", [GAP]: "gap", [MENDED]: "mend" } as const;

// The month's piece. Tiles fly in from the row that was just done; any other
// change just settles into place with a small pop.
export const PieceView = memo(function PieceView({ piece }: { piece: Piece }) {
  const ref = useRef<HTMLDivElement>(null);
  const prev = useRef<Uint8Array | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const before = prev.current;
    prev.current = piece.tiles;
    if (!el || !before) return;

    const key = pendingKey();
    const flying = key ? piece.slots.get(key) : undefined;
    const rect = flying && piece.tiles[flying[0]] !== GAP ? takeFlight(key!) : null;
    const flyingSet = new Set(rect ? flying : []);

    piece.tiles.forEach((state, i) => {
      if (state === before[i] || state === EMPTY || state === GAP) return;
      const tile = el.children[i] as HTMLElement;
      if (flyingSet.has(i)) return;
      tile.classList.remove("pop");
      void tile.offsetWidth;
      tile.classList.add("pop");
    });

    if (rect && flying) fly(rect, flying, el);
  }, [piece]);

  return (
    <div ref={ref} className="piece" role="img" aria-label={label(piece)}>
      {COLOURS.map((c, i) => (
        <i
          key={i}
          className={CLASS[piece.tiles[i] as 0 | 1 | 2 | 3]}
          style={{ "--c": c } as React.CSSProperties}
        />
      ))}
    </div>
  );
});

function label(p: Piece) {
  return `This month's mosaic: ${p.laid} tiles laid, ${p.gaps} ${p.gaps === 1 ? "gap" : "gaps"}, ${p.mended} mended`;
}

function fly(from: DOMRect, slots: number[], grid: HTMLElement) {
  if (reducedMotion()) return;
  slots.forEach((s, k) => {
    const tile = grid.children[s] as HTMLElement;
    const to = tile.getBoundingClientRect();
    if (!to.width) return;
    tile.dataset.incoming = "";
    const d = document.createElement("i");
    d.className = "tile-flight";
    d.style.background = COLOURS[s];
    const sx = from.left + from.width / 2 + (Math.random() - 0.5) * from.width * 0.6;
    const sy = from.top + from.height / 2 + (Math.random() - 0.5) * from.height * 0.6;
    d.style.left = `${sx - 7}px`;
    d.style.top = `${sy - 7}px`;
    document.body.appendChild(d);
    const ex = to.left + to.width / 2 - sx,
      ey = to.top + to.height / 2 - sy;
    const mx = ex * 0.35 + (Math.random() - 0.5) * 120,
      my = Math.min(0, ey) * 0.5 - 50 - Math.random() * 80;
    const rot = (Math.random() - 0.5) * 220;
    const anim = d.animate(
      [
        { transform: "translate(0,0) scale(.4)", opacity: 0 },
        { transform: "translate(0,0) scale(1.15)", opacity: 1, offset: 0.12 },
        { transform: `translate(${mx}px,${my}px) scale(1.25) rotate(${rot}deg)`, offset: 0.5 },
        { transform: `translate(${ex}px,${ey}px) scale(${Math.max(0.3, to.width / 14)})` },
      ],
      { duration: 780, delay: k * 34, easing: "cubic-bezier(.4,.1,.25,1)", fill: "forwards" },
    );
    const land = () => {
      d.remove();
      delete tile.dataset.incoming;
      tile.classList.remove("pop");
      void tile.offsetWidth;
      tile.classList.add("pop");
    };
    anim.onfinish = land;
    anim.oncancel = land;
  });
}
