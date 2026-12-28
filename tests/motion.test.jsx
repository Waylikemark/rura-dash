// Tiles that move along, and the background that follows the day.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { isRunning, machineRuns, motionOf, movingIcon, openOf, rolls } from "../src/components/Tile/motion.jsx";
import { dayColors, dayExamples, phases } from "../src/components/Background/day.js";
import { cssColor } from "../src/components/Background/layers.js";
import { sanitize } from "../src/settings/store.js";

const make = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
const NOW = Date.parse("2026-12-28T12:00:00Z");

describe("which way a tile moves", () => {
  it("depends on the device and on its icon", () => {
    const kind = (id, tile = {}, a = {}) => motionOf(make(id, "on", a), tile);
    expect(kind("light.a")).toBe("glow");
    expect(kind("fan.a")).toBe("spin");
    expect(kind("fan.a", { icon: "wind" })).toBe("pop");
    expect(kind("switch.a", { icon: "washer" })).toBe("drum");
    expect(kind("cover.a")).toBe("slats");
    expect(kind("cover.a", {}, { device_class: "garage" })).toBe("pop");
    expect(kind("binary_sensor.a", {}, { device_class: "door" })).toBe("door");
    expect(kind("vacuum.a")).toBe("roam");
    expect(kind("sensor.a")).toBe("digits");
    expect(kind("script.a")).toBe(null);
  });
});

describe("a machine is busy", () => {
  it("only when something says so: having power is not enough", () => {
    expect(isRunning(make("switch.a", "on"), NOW)).toBe(false);
    expect(isRunning(make("sensor.a", "Run"), NOW)).toBe(true);
    expect(isRunning(make("binary_sensor.a", "on", { device_class: "running" }), NOW)).toBe(true);
    for (const [at, busy] of [["2026-12-28T12:40:00Z", true], ["2026-12-28T11:40:00Z", false], ["unknown", false], ["unavailable", false]]) expect(isRunning(make("sensor.a", at, { device_class: "timestamp" }), NOW)).toBe(busy);
  });
  it("also through the time it is ready, if you put that in the tile", () => {
    const ready = make("sensor.ready", "2026-12-28T12:40:00Z", { device_class: "timestamp" });
    const hass = { states: { "sensor.ready": ready } }, plug = make("switch.a", "on");
    expect(machineRuns(hass, plug, { content: ["state", "entity:sensor.ready"] }, NOW)).toBe(true);
    expect(machineRuns(hass, plug, {}, NOW)).toBe(false);
  });
});

describe("the icon", () => {
  it("of a shutter is as far down as it says", () => {
    expect([openOf(make("cover.a", "open", { current_position: 40 })), openOf(make("cover.a", "closed")), openOf(make("cover.a", "open"))]).toEqual([40, 0, 100]);
    expect(renderToStaticMarkup(movingIcon({ states: {} }, make("cover.a", "open", { current_position: 50 }), {}).icon)).toContain("translateY(-7.1px)");
  });
  it("of a vacuum only moves while it cleans", () => {
    expect(movingIcon({}, make("vacuum.a", "cleaning"), {}).className).toBe("is-roaming");
    expect(movingIcon({}, make("vacuum.a", "docked"), {}).className).toBe("");
  });
});

it("digits only roll when the text keeps its shape", () => {
  expect([rolls("20,4 °C", "20,5 °C"), rolls("9,9 °C", "10,0 °C"), rolls("20,4 °C", "Niet bereikbaar"), rolls("20", "20")]).toEqual([true, false, false, false]);
});

describe("the background of the day", () => {
  const at = (h, m = 0) => new Date(2026, 11, 28, h, m);
  const sun = { rise: at(8, 40).getTime(), set: at(16, 40).getTime() };
  it("is dark at night, warm when the sun rises and sets", () => {
    expect(dayColors(at(3), sun)[0]).toContain("--indigo");
    expect(dayColors(at(8, 50), sun)).toEqual(["var(--orange)", "var(--pink)"]);
    expect(dayColors(at(16, 40), sun)).toEqual(["var(--orange)", "var(--pink)"]);
    expect(dayColors(at(23, 30), sun)).toEqual(dayColors(at(3), sun));
  });
  it("goes through the day in small steps, in order, without a gap", () => {
    const all = phases(sun).map(([m]) => m);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
    for (let m = 0; m < 24 * 60; m += 7) for (const c of dayColors(at(0, m), sun)) expect(c).toMatch(/^(var|color-mix)\(.+\)$/);
  });
  it("works for a long summer evening past midnight, for hardly any day, and without a sun", () => {
    const summer = { rise: new Date(2026, 5, 21, 4, 0).getTime(), set: new Date(2026, 5, 21, 22, 30).getTime() };
    expect(dayColors(new Date(2026, 5, 21, 0, 30), summer)).not.toEqual(dayColors(new Date(2026, 5, 21, 2, 30), summer));
    expect(phases({ rise: at(12).getTime(), set: at(13).getTime() })).toHaveLength(1);
    expect(dayExamples({ rise: at(12).getTime(), set: at(13).getTime() })).toHaveLength(3);
    expect(dayColors(at(12), null)).toHaveLength(2);
  });
  it("a color is a name or CSS", () => expect([cssColor("blue"), cssColor("var(--red)")]).toEqual(["var(--blue)", "var(--red)"]));
});

it("moving is on unless you turn it off", () => expect([sanitize({}).appearance.motion, sanitize({ appearance: { motion: false } }).appearance.motion]).toEqual([true, false]));
