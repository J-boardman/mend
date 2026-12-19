// A short buzz where the device supports it (Android). iPhone ignores it.
export function buzz(pattern: number | number[] = 10) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not supported: nothing to do.
  }
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
