import type { ObjectDetection } from "@tensorflow-models/coco-ssd";
import { colourName, describe, positionOf, sizeOf, type Box, type Position, type Size } from "./describe";

let modelPromise: Promise<ObjectDetection> | null = null;
export function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      await import("@tensorflow/tfjs");
      const coco = await import("@tensorflow-models/coco-ssd");
      return coco.load({ base: "lite_mobilenet_v2" });
    })();
    modelPromise.catch(() => { modelPromise = null; });
  }
  return modelPromise;
}

export type Tracked = {
  id: number; label: string; score: number; box: Box; colour: string;
  size: Size; position: Position; text: string; seen: number; lastSeen: number;
};

let sample: HTMLCanvasElement | null = null;
function dominantColour(video: HTMLVideoElement, box: Box) {
  sample ??= document.createElement("canvas");
  const ctx = sample.getContext("2d", { willReadFrequently: true })!;
  sample.width = 24; sample.height = 24;
  // centre 60% of the box, avoids background edges
  const [x, y, w, h] = box;
  ctx.drawImage(video, x + w * 0.2, y + h * 0.2, w * 0.6, h * 0.6, 0, 0, 24, 24);
  const px = ctx.getImageData(0, 0, 24, 24).data;
  const buckets = new Map<string, number>();
  for (let i = 0; i < px.length; i += 4) {
    const c = colourName(px[i]!, px[i + 1]!, px[i + 2]!);
    buckets.set(c, (buckets.get(c) ?? 0) + 1);
  }
  return [...buckets.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "unknown colour";
}

let nextId = 1;
function iou(a: Box, b: Box) {
  const x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]);
  const x2 = Math.min(a[0] + a[2], b[0] + b[2]), y2 = Math.min(a[1] + a[3], b[1] + b[3]);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return inter / (a[2] * a[3] + b[2] * b[3] - inter || 1);
}

/** Detect + match to previous tracks by overlap so the same object is not re-announced every frame. */
export async function detectFrame(model: ObjectDetection, video: HTMLVideoElement, prev: Tracked[]): Promise<Tracked[]> {
  const W = video.videoWidth, H = video.videoHeight;
  if (!W || !H) return prev;
  const preds = await model.detect(video, 6, 0.3);
  const now = Date.now();
  const out: Tracked[] = [];
  for (const p of preds) {
    const box = p.bbox as Box;
    const match = prev.find((t) => !out.includes(t) && iou(t.box, box) > 0.3);
    const colour = dominantColour(video, box);
    const size = sizeOf(box, W, H), position = positionOf(box, W);
    const t: Tracked = {
      id: match?.id ?? nextId++, label: p.class, score: p.score, box, colour, size, position,
      text: describe({ label: p.class, score: p.score, colour, size, position }),
      seen: (match?.seen ?? 0) + 1, lastSeen: now,
    };
    out.push(t);
  }
  // keep briefly-lost tracks for 1s to smooth flicker
  for (const t of prev) if (!out.some((o) => o.id === t.id) && now - t.lastSeen < 1000) out.push(t);
  return out;
}
