import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Page, Status } from "@/components/Nav";
import { useCamera } from "@/lib/useCamera";
import { speak, stopSpeaking } from "@/lib/speech";
import { distanceTrend } from "@/lib/describe";
import { connectKnownSensor, connectSensor, onSensorPlugged, serialSupported } from "@/lib/sensor";
import type { Tracked } from "@/lib/vision";

export const Route = createFileRoute("/guidance")({
  head: () => ({ meta: [
    { title: "VisionAid AI · Live Guidance" },
    { name: "description", content: "Live spoken descriptions of nearby objects with colour, size, position and obstacle distance." },
    { property: "og:title", content: "VisionAid AI · Live Guidance" },
    { property: "og:description", content: "Live spoken object and obstacle guidance." },
  ] }),
  component: Guidance,
});

type SensorState = { status: "disconnected" | "connected" | "unsupported"; cm: number | null; at: number; history: number[]; note: string };

function Guidance() {
  const cam = useCamera();
  const [objects, setObjects] = useState<Tracked[]>([]);
  const [modelErr, setModelErr] = useState("");
  const [muted, setMuted] = useState(false);
  const [sensor, setSensor] = useState<SensorState>({ status: "disconnected", cm: null, at: 0, history: [], note: "" });
  const disconnectRef = useRef<null | (() => Promise<void>)>(null);
  const announced = useRef(new Map<number, number>());
  const mutedRef = useRef(muted); mutedRef.current = muted;

  useEffect(() => { cam.start(); if (!serialSupported()) setSensor((s) => ({ ...s, status: "unsupported" })); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (cam.state !== "on") return;
    let alive = true, tracks: Tracked[] = [];
    (async () => {
      const v = await import("@/lib/vision");
      let model;
      try { model = await v.loadModel(); }
      catch { setModelErr("Object detection failed to load. Check internet and reload."); speak("Object detection failed to load.", { interrupt: true }); return; }
      speak("Live guidance started.", { interrupt: true });
      while (alive) {
        try {
          tracks = await v.detectFrame(model, cam.videoRef.current!, tracks);
          setObjects(tracks);
          // announce the most relevant (largest, stable for 2+ frames) object, not every frame
          const best = [...tracks].filter((t) => t.seen >= 2).sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3])[0];
          const last = best ? announced.current.get(best.id) ?? 0 : 0;
          if (best && !mutedRef.current && Date.now() - last > 8000) { speak(best.text); announced.current.set(best.id, Date.now()); }
        } catch { setModelErr("Detection error on this frame. Retrying."); }
        await new Promise((r) => setTimeout(r, 400));
      }
    })();
    return () => { alive = false; };
  }, [cam.state]); // eslint-disable-line react-hooks/exhaustive-deps

  // stale = no reading for 3s → never present as live
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  const live = sensor.status === "connected" && sensor.cm !== null && Date.now() - sensor.at < 3000;
  const trend = live ? distanceTrend(sensor.history) : "unknown";

  useEffect(() => {
    if (!live || mutedRef.current || sensor.cm === null) return;
    if (sensor.cm < 50) speak(`Stop. Obstacle very close, ${Math.round(sensor.cm)} centimetres.`, { interrupt: true, minGapMs: 3000 });
    else if (trend === "approaching" && sensor.cm < 150) speak(`Obstacle approaching, ${Math.round(sensor.cm)} centimetres ahead.`, { minGapMs: 5000 });
  }, [sensor.cm, trend, live]);

  const readingCb = (cm: number) => setSensor((s) => ({ status: "connected", cm, at: Date.now(), history: [...s.history, cm].slice(-8), note: "" }));
  const closeCb = (reason: string) => { disconnectRef.current = null; setSensor({ status: "disconnected", cm: null, at: 0, history: [], note: reason }); speak(reason, { interrupt: true }); };

  // auto-connect: on open and whenever a previously-approved Arduino is plugged in
  useEffect(() => {
    if (!serialSupported()) return;
    const tryAuto = async () => {
      if (disconnectRef.current) return;
      try {
        const d = await connectKnownSensor(readingCb, closeCb);
        if (d) { disconnectRef.current = d; setSensor((s) => ({ ...s, status: "connected", note: "Connected automatically. Waiting for readings…" })); speak("Distance sensor connected.", { interrupt: true }); }
      } catch { /* port busy; user can connect manually */ }
    };
    tryAuto();
    return onSensorPlugged(() => setTimeout(tryAuto, 500));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleSensor() {
    if (disconnectRef.current) { await disconnectRef.current(); disconnectRef.current = null; setSensor((s) => ({ ...s, status: "disconnected", cm: null, history: [], note: "Sensor disconnected." })); return; }
    try {
      disconnectRef.current = await connectSensor(readingCb, closeCb);
      setSensor((s) => ({ ...s, status: "connected", note: "Connected. Waiting for readings…" }));
      speak("Distance sensor connected.");
    } catch { setSensor((s) => ({ ...s, note: "Could not connect to the Arduino. Check the USB OTG cable." })); }
  }

  useEffect(() => () => { disconnectRef.current?.(); stopSpeaking(); }, []);

  return (
    <Page title="Guidance">
      <div className="relative aspect-video overflow-hidden rounded-xl border-2 bg-card">
        <video ref={cam.videoRef} playsInline muted aria-hidden className="h-full w-full object-cover" />
      </div>
      {cam.state === "error" && <Status tone="error">{cam.error}</Status>}
      {modelErr && <Status tone="error">{modelErr}</Status>}

      <section aria-label="Distance sensor" className="rounded-xl border-2 bg-card p-4">
        <h2 className="text-xl font-bold">Obstacle distance</h2>
        {sensor.status === "unsupported" ? <p className="mt-1 text-lg text-muted-foreground">USB sensor not supported in this browser. Use Chrome on Android. No distance readings available.</p>
          : live ? <p className="mt-1 text-4xl font-bold text-primary" aria-live="polite">{Math.round(sensor.cm!)} cm <span className="text-xl text-foreground">· {trend === "approaching" ? "approaching" : trend === "receding" ? "moving away" : "steady"}</span></p>
          : <p className="mt-1 text-lg text-muted-foreground">{sensor.status === "connected" ? "Connected, no recent reading — distance not live." : "Sensor not connected — no live distance. After you connect once, plugging in the Arduino connects automatically."} {sensor.note}</p>}
        {sensor.status !== "unsupported" && <button onClick={toggleSensor} className="btn-big mt-3 border-accent bg-secondary text-secondary-foreground">{disconnectRef.current ? "Disconnect sensor" : "Connect Arduino sensor"}</button>}
      </section>

      <section aria-label="Detected objects">
        <h2 className="mb-2 text-xl font-bold">Detected objects ({objects.length})</h2>
        {objects.length === 0 ? <p className="text-lg text-muted-foreground">{cam.state === "on" ? "Nothing detected yet." : "Camera starting…"}</p>
          : <ul className="grid gap-2">{objects.map((o) => (
              <li key={o.id}><button onClick={() => speak(o.text, { interrupt: true, minGapMs: 0 })} className="w-full rounded-xl border-2 bg-card p-3 text-left text-lg">{o.text}</button></li>
            ))}</ul>}
      </section>
      <button onClick={() => { setMuted((m) => !m); stopSpeaking(); }} aria-pressed={muted} className="btn-big border-foreground bg-secondary text-secondary-foreground">{muted ? "Unmute guidance" : "Mute guidance"}</button>
    </Page>
  );
}
