import { describe as d, expect, it } from "vitest";
import { describe, distanceTrend, positionOf, sizeOf, colourName } from "./describe";

d("guidance rules", () => {
  it("confident chair phrase", () => {
    expect(describe({ label: "chair", score: 0.8, colour: "brown", size: "medium", position: "slightly left" }))
      .toBe("A medium brown object, likely a chair, is in front and slightly to your left.");
  });
  it("uncertain object is not named", () => {
    const s = describe({ label: "chair", score: 0.4, colour: "dark", size: "small", position: "in front" });
    expect(s).toBe("An unfamiliar object is ahead; it appears small and dark.");
  });
  it("size thresholds", () => {
    expect(sizeOf([0, 0, 10, 10], 100, 100)).toBe("small");
    expect(sizeOf([0, 0, 40, 40], 100, 100)).toBe("medium");
    expect(sizeOf([0, 0, 60, 60], 100, 100)).toBe("large");
  });
  it("position", () => {
    expect(positionOf([0, 0, 10, 10], 100)).toBe("left");
    expect(positionOf([45, 0, 10, 10], 100)).toBe("in front");
    expect(positionOf([88, 0, 10, 10], 100)).toBe("right");
  });
  it("approaching detection", () => {
    expect(distanceTrend([120, 100, 85, 70])).toBe("approaching");
    expect(distanceTrend([100, 101, 99])).toBe("steady");
    expect(distanceTrend([100])).toBe("unknown");
  });
  it("colour", () => { expect(colourName(120, 70, 30)).toBe("brown"); });
});
