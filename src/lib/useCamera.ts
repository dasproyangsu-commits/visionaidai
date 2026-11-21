import { useCallback, useEffect, useRef, useState } from "react";

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<"off" | "starting" | "on" | "error">("off");
  const [error, setError] = useState("");

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setState("off");
  }, []);

  const start = useCallback(async () => {
    setState("starting"); setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 640 } }, audio: false });
      streamRef.current = s;
      if (videoRef.current) { videoRef.current.srcObject = s; await videoRef.current.play(); }
      setState("on");
    } catch (e) {
      const name = (e as Error).name;
      setError(name === "NotAllowedError" ? "Camera permission was denied. Allow camera access in your browser settings, then try again."
        : name === "NotFoundError" ? "No camera was found on this device."
        : "The camera could not start. Use Chrome on Android over a secure connection.");
      setState("error");
    }
  }, []);

  useEffect(() => stop, [stop]);
  return { videoRef, state, error, start, stop };
}
