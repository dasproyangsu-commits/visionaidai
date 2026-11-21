// Pure description rules (unit-tested). No images are stored.
export type Box = [number, number, number, number]; // x, y, w, h in px
export type Size = "small" | "medium" | "large";
export type Position = "left" | "slightly left" | "in front" | "slightly right" | "right";

export const CONFIDENT = 0.6;

export function sizeOf(box: Box, frameW: number, frameH: number): Size {
  const area = (box[2] * box[3]) / (frameW * frameH);
  if (area < 0.05) return "small";
  if (area < 0.25) return "medium";
  return "large";
}

export function positionOf(box: Box, frameW: number): Position {
  const cx = (box[0] + box[2] / 2) / frameW;
  if (cx < 0.2) return "left";
  if (cx < 0.4) return "slightly left";
  if (cx <= 0.6) return "in front";
  if (cx <= 0.8) return "slightly right";
  return "right";
}

export function colourName(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2 / 255;
  const s = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
  if (l < 0.18) return "dark";
  if (l > 0.85 && s < 0.25) return "white";
  if (s < 0.15) return l < 0.45 ? "dark grey" : "grey";
  let h = 0;
  const d = max - min;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 15 || h >= 340) return l < 0.35 ? "brown" : "red";
  if (h < 45) return l < 0.45 ? "brown" : "orange";
  if (h < 70) return "yellow";
  if (h < 170) return "green";
  if (h < 260) return "blue";
  if (h < 300) return "purple";
  return "pink";
}

function positionPhrase(p: Position) {
  if (p === "in front") return "is in front";
  if (p === "left" || p === "right") return `is to your ${p}`;
  return `is in front and ${p.replace("slightly", "slightly to your")}`;
}

export function describe(o: { label: string; score: number; colour: string; size: Size; position: Position }): string {
  if (o.score >= CONFIDENT) {
    const art = /^[aeiou]/.test(o.size) ? "An" : "A";
    return `${art} ${o.size} ${o.colour} object, likely a ${o.label}, ${positionPhrase(o.position)}.`;
  }
  const where = o.position === "in front" ? "ahead" : `to your ${o.position.replace("slightly ", "")}`;
  return `An unfamiliar object is ${where}; it appears ${o.size} and ${o.colour}.`;
}

/** Returns "approaching" when the last readings consistently drop. */
export function distanceTrend(readings: number[]): "approaching" | "receding" | "steady" | "unknown" {
  if (readings.length < 3) return "unknown";
  const r = readings.slice(-4);
  const first = r[0]!, last = r[r.length - 1]!;
  const monotonicDown = r.every((v, i) => i === 0 || v <= r[i - 1]! + 2);
  if (monotonicDown && first - last >= 10) return "approaching";
  if (last - first >= 10) return "receding";
  return "steady";
}
