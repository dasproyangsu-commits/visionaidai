// Arduino UNO + HC-SR04 over USB OTG via Web Serial. Expects lines like "123" or "D:123" (cm), 9600 baud.
type Port = { open(o: { baudRate: number }): Promise<void>; close(): Promise<void>; readable: ReadableStream<Uint8Array> | null };
type Serial = { requestPort(): Promise<Port>; getPorts(): Promise<Port[]>; addEventListener(t: string, f: (e: { target: Port; port?: Port }) => void): void; removeEventListener(t: string, f: (e: { target: Port; port?: Port }) => void): void };
const serial = () => (navigator as unknown as { serial: Serial }).serial;

export function serialSupported() {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

async function openPort(port: Port, onReading: (cm: number) => void, onClose: (reason: string) => void) {
  await port.open({ baudRate: 9600 });
  let stopped = false;
  const reader = port.readable!.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).getReader();
  (async () => {
    let buf = "";
    try {
      while (!stopped) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split(/\r?\n/);
        buf = lines.pop() ?? "";
        for (const l of lines) {
          const m = l.match(/(\d+(\.\d+)?)/);
          if (m) { const cm = parseFloat(m[1]!); if (cm > 0 && cm < 500) onReading(cm); }
        }
      }
      if (!stopped) onClose("Sensor stream ended.");
    } catch {
      if (!stopped) onClose("Sensor disconnected.");
    }
  })();
  return async () => { stopped = true; try { await reader.cancel(); await port.close(); } catch { /* already closed */ } };
}

export async function connectSensor(onReading: (cm: number) => void, onClose: (reason: string) => void) {
  return openPort(await serial().requestPort(), onReading, onClose);
}

/** Opens an already-permitted Arduino if present. Returns null when none is plugged in. */
export async function connectKnownSensor(onReading: (cm: number) => void, onClose: (reason: string) => void) {
  const [port] = await serial().getPorts();
  return port ? openPort(port, onReading, onClose) : null;
}

/** Calls cb whenever a previously-permitted USB serial device is plugged in. Returns unsubscribe. */
export function onSensorPlugged(cb: () => void) {
  const h = () => cb();
  serial().addEventListener("connect", h);
  return () => serial().removeEventListener("connect", h);
}
