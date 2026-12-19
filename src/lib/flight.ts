// When a habit is done, its row says where its tiles should fly from. The piece
// picks this up when the new tiles appear. One flight at a time is plenty.
type Flight = { key: string; rect: DOMRect; at: number };
let pending: Flight | null = null;

export function launch(key: string, from: Element | null) {
  if (!from) return;
  pending = { key, rect: from.getBoundingClientRect(), at: performance.now() };
}

// The flight for a check-in, if it was launched in the last couple of seconds.
export function takeFlight(key: string) {
  const f = pending;
  if (!f || f.key !== key || performance.now() - f.at > 2500) return null;
  pending = null;
  return f.rect;
}

export const pendingKey = () => pending?.key;
