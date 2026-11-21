import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Page, Status } from "@/components/Nav";
import { useCamera } from "@/lib/useCamera";
import { speak } from "@/lib/speech";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "VisionAid AI · Camera" },
    { name: "description", content: "Start the camera for spoken object guidance for blind and visually impaired users." },
    { property: "og:title", content: "VisionAid AI · Camera" },
    { property: "og:description", content: "Accessible camera-based object detection with spoken guidance." },
  ] }),
  component: Home,
});

function Home() {
  const cam = useCamera();
  const [model, setModel] = useState<"idle" | "loading" | "ready" | "error">("idle");

  useEffect(() => {
    if (cam.state !== "on" || model !== "idle") return;
    setModel("loading");
    import("@/lib/vision").then((v) => v.loadModel())
      .then(() => { setModel("ready"); speak("Camera on. Object detection ready. Open Guidance for live descriptions.", { interrupt: true }); })
      .catch(() => { setModel("error"); speak("Object detection could not load. Check your internet connection.", { interrupt: true }); });
  }, [cam.state, model]);

  useEffect(() => { if (cam.error) speak(cam.error, { interrupt: true }); }, [cam.error]);

  return (
    <Page title="Camera">
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border-2 bg-card">
        <video ref={cam.videoRef} playsInline muted aria-label="Camera preview" className="h-full w-full object-cover" />
        {cam.state !== "on" && <p className="absolute inset-0 grid place-items-center text-xl text-muted-foreground">Camera is off</p>}
      </div>
      {cam.state === "error" ? <Status tone="error">{cam.error}</Status>
        : <Status tone={model === "ready" ? "ok" : model === "error" ? "error" : "info"}>
            {cam.state === "off" ? "Press Start Camera to begin."
              : cam.state === "starting" ? "Starting camera…"
              : model === "loading" ? "Loading object detection…"
              : model === "ready" ? "Object detection ready."
              : model === "error" ? "Object detection failed to load. Check internet and try again." : ""}
          </Status>}
      {cam.state === "on"
        ? <div className="grid gap-3">
            <Link to="/guidance" className="btn-big border-primary bg-primary text-primary-foreground">Start live guidance</Link>
            <button onClick={() => { cam.stop(); setModel("idle"); speak("Camera off.", { interrupt: true }); }} className="btn-big border-foreground bg-secondary text-secondary-foreground">Stop camera</button>
          </div>
        : <button onClick={cam.start} disabled={cam.state === "starting"} className="btn-big border-primary bg-primary text-primary-foreground">Start Camera</button>}
    </Page>
  );
}
