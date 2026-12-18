export interface SparkPoint {
  /** Timestamp in ms */
  t: number;
  /** Value */
  v: number;
}

export interface SparkPaths {
  /** SVG path for the line */
  line: string;
  /** SVG path for the filled area below the line */
  area: string;
}

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * Builds SVG paths for a sparkline in a `width` × `height` viewBox.
 * The x axis spans [from, to] so gaps at the start stay visible.
 * Returns undefined for fewer than two points.
 */
export const sparkPaths = (
  points: SparkPoint[],
  from: number,
  to: number,
  width = 100,
  height = 24,
): SparkPaths | undefined => {
  const pts = points.filter((p) => Number.isFinite(p.v));
  if (pts.length < 2 || to <= from) return undefined;

  let min = Math.min(...pts.map((p) => p.v));
  let max = Math.max(...pts.map((p) => p.v));
  if (min === max) {
    // flat line in the middle
    min -= 1;
    max += 1;
  }
  const pad = 1.5; // keep the stroke inside the box
  const sx = (t: number) => ((t - from) / (to - from)) * width;
  const sy = (v: number) =>
    pad + (1 - (v - min) / (max - min)) * (height - 2 * pad);

  const coords = pts.map((p) => `${r(sx(p.t))},${r(sy(p.v))}`);
  const line = `M${coords.join('L')}`;
  const area = `${line}L${r(sx(pts.at(-1)!.t))},${height}L${r(sx(pts[0]!.t))},${height}Z`;
  return { line, area };
};
