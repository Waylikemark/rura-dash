// Tiles that move along, and the background that follows the day.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { bundleIcon, bundleMotion, isRunning, machineRuns, motionOf, movingIcon, openOf, rolls } from "../src/components/Tile/motion.jsx";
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
    for (const k of ["garage", "gate", "curtain", "awning", "window", "door"]) expect(kind("cover.a", {}, { device_class: k })).toBe(k);
    expect(kind("cover.a", { icon: "plant" }, { device_class: "garage" })).toBe("pop");
    expect([kind("binary_sensor.a", {}, { device_class: "window" }), kind("lock.a"), kind("climate.a"), kind("climate.a", { icon: "airco" }), kind("climate.a", { icon: "radiator" })]).toEqual(["window", "lock", "burn", "air", "digits"]);
    expect([kind("switch.a", { icon: "dishwasher" }), kind("fan.a", { icon: "hood" })]).toEqual(["spray", "air"]);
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

describe("what only moves while the device says it is busy", () => {
  const moves = (e, tile = {}) => movingIcon({ states: {} }, e, tile).className;
  it("a thermostat and an air conditioner follow what they do, not how they are set", () => {
    const climate = (hvac_action, state = "heat") => make("climate.a", state, { hvac_action });
    expect([moves(climate("heating")), moves(climate("idle")), moves(climate("cooling", "cool")), moves(climate(undefined))]).toEqual(["is-burning", "", "", ""]);
    expect([moves(climate("cooling", "cool"), { icon: "airco" }), moves(climate("idle", "cool"), { icon: "airco" }), moves(climate(undefined, "cool"), { icon: "airco" })]).toEqual(["is-running", "", ""]);
  });
  it("a plug of a dishwasher or cooker hood says nothing, a fan does", () => {
    expect([moves(make("switch.a", "on"), { icon: "dishwasher" }), moves(make("switch.a", "on"), { icon: "hood" }), moves(make("fan.a", "on"), { icon: "hood" }), moves(make("fan.a", "off"), { icon: "hood" })]).toEqual(["", "", "is-running", ""]);
  });
});
it("a lock is only drawn open when it says so", () => {
  const drawn = (state) => renderToStaticMarkup(movingIcon({ states: {} }, make("lock.a", state), {}).icon).includes("rotate");
  expect(["unlocked", "open", "locked", "unlocking", "jammed"].map(drawn)).toEqual([true, true, false, false, false]);
});
it("every part follows the position", () => {
  for (const device_class of ["curtain", "awning", "garage", "gate"]) {
    const draw = (current_position) => renderToStaticMarkup(movingIcon({ states: {} }, make("cover.a", "open", { device_class, current_position }), {}).icon);
    expect(new Set([draw(0), draw(50), draw(100)]).size).toBe(3);
  }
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

describe("a grouped card", () => {
  const cover = (id, device_class, current_position) => make(`cover.${id}`, current_position ? "open" : "closed", { device_class, current_position });
  const card = (...list) => [{ states: Object.fromEntries(list.map((e) => [e.entity_id, e])) }, { members: list.map((e) => ({ id: e.entity_id, entity: e.entity_id })) }];
  it("moves if everything in it moves in the same way", () => {
    for (const [kind, motion] of [["shutter", "slats"], ["curtain", "curtain"], ["awning", "awning"], ["garage", "garage"], ["gate", "gate"]]) expect(bundleMotion(...card(cover("a", kind, 0), cover("b", kind, 100)))).toBe(motion);
    expect(bundleMotion(...card(make("light.a", "on"), make("light.b", "off")))).toBe("glow");
    expect(bundleMotion(...card(cover("a", "curtain", 0), cover("b", "awning", 0)))).toBe(null);
    expect(bundleMotion(...card(make("light.a", "on"), cover("b", "curtain", 0)))).toBe(null);
    expect(bundleMotion(...card(make("switch.a", "on"), make("switch.b", "on")))).toBe(null);
    expect(bundleMotion({ states: {} }, { members: [] })).toBe(null);
    const [hass, tile] = card(cover("a", "curtain", 0));
    expect(bundleMotion(hass, { ...tile, icon: "plant" })).toBe(null);
  });
  it("shows the middle of what can be reached", () => {
    const draw = (...list) => renderToStaticMarkup(bundleIcon(...card(...list)));
    expect(draw(cover("a", "curtain", 0), cover("b", "curtain", 100))).toBe(draw(cover("a", "curtain", 50)));
    expect(draw(cover("a", "curtain", 100), { ...cover("b", "curtain", 0), state: "unavailable" })).toBe(draw(cover("a", "curtain", 100)));
    expect(bundleIcon(...card(make("light.a", "on")))).toBe(undefined);
  });
});
