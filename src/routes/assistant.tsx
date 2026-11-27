import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Page, Status } from "@/components/Nav";
import { askAssistant } from "@/lib/assistant.functions";
import { speak, stopSpeaking } from "@/lib/speech";
import { useOnline } from "@/lib/useOnline";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [
    { title: "VisionAid AI · Voice Assistant" },
    { name: "description", content: "Hands-free voice assistant activated by saying Hey VisionAid." },
    { property: "og:title", content: "VisionAid AI · Voice Assistant" },
    { property: "og:description", content: "Say Hey VisionAid and ask a question." },
  ] }),
  component: Assistant,
});

type Phase = "off" | "waiting" | "listening" | "processing" | "speaking" | "error";
const WAKE = /hey,?\s*vision\s*aid/i;
type Rec = { continuous: boolean; interimResults: boolean; lang: string; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };

function Assistant() {
  const ask = useServerFn(askAssistant);
  const online = useOnline();
  const [phase, setPhase] = useState<Phase>("off");
  const [heard, setHeard] = useState("");
  const [answer, setAnswer] = useState("");
  const [err, setErr] = useState("");
  const recRef = useRef<Rec | null>(null);
  const phaseRef = useRef<Phase>("off");
  const onlineRef = useRef(online); onlineRef.current = online;
  const set = (p: Phase) => { phaseRef.current = p; setPhase(p); };

  async function handleQuestion(q: string) {
    if (!q) { set("waiting"); return; }
    setHeard(q);
    if (!onlineRef.current) { const m = "You are offline. The assistant needs internet."; setAnswer(m); speak(m, { interrupt: true, minGapMs: 0 }); set("waiting"); return; }
    set("processing"); speak("Thinking.", { interrupt: true, minGapMs: 0 });
    try {
      const r = await ask({ data: { question: q } });
      const text = r.ok ? r.text : r.error;
      setAnswer(text); set("speaking");
      const u = new SpeechSynthesisUtterance(text);
      u.onend = () => { if (phaseRef.current === "speaking") set("waiting"); };
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { const m = "Network problem. Please try again."; setAnswer(m); speak(m, { interrupt: true, minGapMs: 0 }); set("waiting"); }
  }

  function start() {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) { setErr("Voice recognition is not supported in this browser. Use Chrome on Android."); set("error"); return; }
    const rec = new Ctor();
    rec.continuous = true; rec.interimResults = false; rec.lang = "en-US";
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]!; if (!r.isFinal) continue;
        const t = r[0].transcript.trim();
        const p = phaseRef.current;
        if (p === "waiting" || p === "speaking") {
          const m = t.match(WAKE);
          if (!m) continue;
          stopSpeaking();
          const rest = t.slice((m.index ?? 0) + m[0].length).replace(/^[,.\s]+/, "");
          if (rest) handleQuestion(rest);
          else { set("listening"); speak("Yes?", { interrupt: true, minGapMs: 0 }); }
        } else if (p === "listening") handleQuestion(t);
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { setErr("Microphone permission was denied. Allow microphone access in browser settings."); set("error"); speak("Microphone permission denied.", { interrupt: true }); }
      else if (e.error === "network") setErr("Speech recognition needs internet.");
    };
    rec.onend = () => { if (phaseRef.current !== "off" && phaseRef.current !== "error") { try { rec.start(); } catch { /* restarting */ } } };
    recRef.current = rec; setErr("");
    try { rec.start(); set("waiting"); speak("Say Hey VisionAid, then your question.", { interrupt: true, minGapMs: 0 }); }
    catch { setErr("Could not start the microphone."); set("error"); }
  }
  const [askMic, setAskMic] = useState(false);
  // auto-start: if mic already allowed, start immediately; otherwise show a permission popup
  useEffect(() => {
    (async () => {
      try {
        const st = await navigator.permissions.query({ name: "microphone" as PermissionName });
        if (st.state === "granted") { start(); return; }
      } catch { /* permissions API unavailable */ }
      setAskMic(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function allowMic() {
    setAskMic(false);
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); start(); }
    catch { setErr("Microphone permission was denied. Allow microphone access in browser settings."); set("error"); speak("Microphone permission denied.", { interrupt: true }); }
  }

  function stop() { set("off"); recRef.current?.stop(); recRef.current = null; stopSpeaking(); }
  useEffect(() => () => { phaseRef.current = "off"; recRef.current?.stop(); }, []);

  const label: Record<Phase, string> = { off: "Assistant is off.", waiting: "Waiting for “Hey VisionAid”…", listening: "Listening for your question…", processing: "Processing…", speaking: "Speaking answer.", error: err };

  return (
    <Page title="Assistant">
      {askMic && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="mic-title" className="fixed inset-0 z-50 grid place-items-center bg-background/90 p-6">
          <div className="grid w-full max-w-md gap-4 rounded-xl border-4 border-primary bg-card p-6">
            <h2 id="mic-title" className="text-2xl font-bold">Allow microphone</h2>
            <p className="text-xl">VisionAid needs the microphone to hear “Hey VisionAid”. Tap the button, then choose Allow.</p>
            <button autoFocus onClick={allowMic} className="btn-big border-primary bg-primary text-primary-foreground">Allow microphone and start</button>
            <button onClick={() => setAskMic(false)} className="btn-big border-foreground bg-secondary text-secondary-foreground">Not now</button>
          </div>
        </div>
      )}
      {!online && <Status tone="error">You are offline. Online answers are unavailable.</Status>}
      <div aria-hidden className={`mx-auto mt-2 grid h-40 w-40 place-items-center rounded-full border-4 text-5xl font-bold ${phase === "listening" ? "animate-pulse border-primary bg-primary text-primary-foreground" : phase === "processing" ? "animate-spin border-accent border-t-transparent" : "border-foreground"}`}>
        {phase === "listening" ? "●" : phase === "processing" ? "" : "🎙"}
      </div>
      <Status tone={phase === "error" ? "error" : phase === "off" ? "info" : "ok"}>{label[phase]}</Status>
      {heard && <section className="rounded-xl border-2 bg-card p-4"><h2 className="text-lg text-muted-foreground">You asked</h2><p className="text-xl">{heard}</p></section>}
      {answer && <section aria-live="polite" className="rounded-xl border-2 border-primary bg-card p-4"><h2 className="text-lg text-muted-foreground">Answer</h2><p className="text-2xl">{answer}</p></section>}
      <div className="mt-auto grid gap-3">
        {phase === "off" || phase === "error"
          ? <button onClick={start} className="btn-big border-primary bg-primary text-primary-foreground">Start hands-free assistant</button>
          : <>
              <button onClick={() => { stopSpeaking(); set("listening"); speak("Yes?", { interrupt: true, minGapMs: 0 }); }} className="btn-big border-accent bg-secondary text-secondary-foreground">Ask now (skip wake phrase)</button>
              <button onClick={stop} className="btn-big border-foreground bg-secondary text-secondary-foreground">Stop assistant</button>
            </>}
      </div>
    </Page>
  );
}
