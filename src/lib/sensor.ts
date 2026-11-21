// Arduino UNO + HC-SR04 over USB OTG via Web Serial. Expects lines like "123" or "D:123" (cm), 9600 baud.
type Port = { open(o: { baudRate: number }): Promise<void>; close(): Promise<void>; readable: ReadableStream<Uint8Array> | null };

export function serialSupported() {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

export async function connectSensor(onReading: (cm: number) => void, onClose: (reason: string) => void) {
  const serial = (navigator as unknown as { serial: { requestPort(): Promise<Port> } }).serial;
  const port = await serial.requestPort();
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
      onClose("Sensor stream ended.");
    } catch {
      onClose("Sensor disconnected.");
    }
  })();
  return async () => { stopped = true; try { await reader.cancel(); await port.close(); } catch { /* already closed */ } };
}
