let lastSpoken = "";
let lastAt = 0;

/** Speak text; drops identical repeats within `minGapMs` to keep guidance short. */
export function speak(text: string, opts: { interrupt?: boolean; minGapMs?: number } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const now = Date.now();
  if (text === lastSpoken && now - lastAt < (opts.minGapMs ?? 6000)) return;
  if (opts.interrupt) window.speechSynthesis.cancel();
  else if (window.speechSynthesis.speaking) return;
  lastSpoken = text;
  lastAt = now;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.05;
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}
