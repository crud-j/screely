// The visible seam and the library clip share the exact same two Bézier edges.
export function seamGeometry(
  { width, height, start }: { width: number; height: number; start: number },
  progress: number,
  lag: number,
) {
  const y = height / 2;
  const p = Math.min(1, Math.max(0, progress));
  // Let the last bit of travel carry the entire fold clear of the far edge.
  const release = Math.max(0, (p - 0.8) * 5) ** 2;
  const x = start + (width - start) * p + width * 0.16 * release;
  const tension = Math.sin(p * Math.PI);
  const tug = Math.max(-1, Math.min(1, lag * 6)) * tension;
  const spread = Math.min(x + 2, start + width * 0.37 * (1 - (1 - p) ** 5));
  const span = spread * (1 - 0.84 * release);
  const left = x - span;
  const rise = Math.min(y + 16, start * 0.88 + p * height * 1.75);
  const bend = Math.min(1, p * 3);
  const near = (0.05 + 0.34 * bend - 0.09 * tug) * rise;
  const far = (0.65 + 0.18 * bend - 0.06 * tug) * rise;
  const a = x - span * 0.32;
  const b = left + span * 0.34;
  const edge = `M${left} ${y - rise} C${b} ${y - far} ${a} ${y - near} ${x} ${y} C${a} ${y + near} ${b} ${y + far} ${left} ${y + rise}`;

  return {
    x,
    edge,
    clip: p === 1 ? "none" : `path("${edge} H-2 V${y - rise} Z")`,
    // Short, tapered pleats fan out from the slider. The hems trail the
    // pointer on a fast drag, and spring back when it pauses or reverses.
    gather: 0.45 + 0.55 * tension + 0.18 * tug,
    angle:
      (Math.atan2(near, span * 0.32) * 180) / Math.PI +
      5 +
      32 * (1 - bend) ** 4,
  };
}
