import { describe, expect, it } from "vitest";
import { MAX_SCALE, START, fit, limit, zoomAt } from "../src/hass/mapview.js";

const tall = { width: 200, height: 400 };
describe("the map of a vacuum", () => {
  it("fills the width, and is not higher than allowed", () => {
    const wide = fit({ width: 300, height: 200 }, 0, 330, 460);
    expect(wide.boxWidth).toBeCloseTo(330);
    expect(wide.frameHeight).toBeCloseTo(220);
    expect(fit(tall, 0, 330, 460).frameHeight).toBeCloseTo(460);
  });
  it("turned a quarter it is as wide as it was high", () => {
    const size = fit(tall, 1, 330, 460);
    expect(size).toMatchObject({ boxWidth: 330, boxHeight: 165 });
    expect([size.width, size.height]).toEqual([165, 330]); // the picture itself, before turning
  });
  it("never leaves the frame", () => {
    const size = fit({ width: 300, height: 200 }, 0, 300, 460);
    expect(limit({ scale: 1, x: 50, y: 50 }, size, 300)).toEqual(START);
    expect(limit({ scale: 2, x: 999, y: -999 }, size, 300)).toEqual({ scale: 2, x: 150, y: -100 });
    expect(limit({ scale: 99, x: 0, y: 0 }, size, 300).scale).toBe(MAX_SCALE);
  });
  it("keeps the point under your fingers in place", () => {
    const v = zoomAt({ scale: 2, x: 10, y: 0 }, 4, 50, 20);
    expect((50 - v.x) / 4).toBeCloseTo((50 - 10) / 2);
    expect((20 - v.y) / 4).toBeCloseTo(20 / 2);
  });
});
