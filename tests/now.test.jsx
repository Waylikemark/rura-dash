// The block "Nu": what is in it follows the reported states.
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { firstChoice, firstRain, formOf, isTrue, lampsOf, rowOf, rowsOf, statesOf, suggestionsOf, whenText } from "../src/hass/now.js";
import { NowView } from "../src/components/Now/NowBlock.jsx";
import { sanitize } from "../src/settings/store.js";
import { isNow, tileEntities, tileName } from "../src/settings/layout.js";

const make = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes: { friendly_name: entity_id.split(".")[1], ...attributes } });
const home = (...all) => ({ states: Object.fromEntries(all.map((e) => [e.entity_id, e])), entities: {}, devices: {}, areas: {} });
const NOW = new Date(2026, 11, 28, 14, 20);
const tabs = (...ids) => [{ id: "t", groups: [{ id: "g", tiles: ids.map((entity) => ({ id: entity, entity })) }] }];
const extra = (more = {}) => ({ now: NOW, tabs: [], hours: null, ...more });

describe("when something is in it", () => {
  const on = (e, item) => isTrue(e, item, NOW);
  it("a state you chose, a number, or a time that is still to come", () => {
    expect(on(make("vacuum.a", "cleaning"), { when: "states", states: ["cleaning", "returning"] })).toBe(true);
    expect(on(make("vacuum.a", "docked"), { when: "states", states: ["cleaning"] })).toBe(false);
    expect([on(make("sensor.a", "71"), { when: "above", value: 70 }), on(make("sensor.a", "70"), { when: "above", value: 70 }), on(make("sensor.a", "9"), { when: "below", value: 10 }), on(make("sensor.a", "9"), { when: "below" })]).toEqual([true, false, true, false]);
    const time = (min) => make("sensor.a", new Date(NOW.getTime() + min * 60000).toISOString(), { device_class: "timestamp" });
    expect([on(time(20), { when: "coming" }), on(time(-1), { when: "coming" })]).toEqual([true, false]);
  });
  it("never when the device does not report anything", () => {
    for (const s of ["unavailable", "unknown"]) for (const when of ["always", "states", "coming", "above"]) expect(on(make("sensor.a", s), { when, value: 0, states: [s] })).toBe(false);
    expect(on(undefined, { when: "always" })).toBe(false);
  });
  it("starts with a sensible choice", () => {
    expect(firstChoice(make("cover.a", "closed")).states).toEqual(["open", "opening", "closing"]);
    expect(firstChoice(make("binary_sensor.a", "off")).states).toEqual(["on"]);
    expect(firstChoice(make("sensor.a", "idle", { options: ["idle", "Run", "finished"] })).states).toEqual(["Run"]);
    expect(firstChoice(make("sensor.a", "standby")).states).toEqual([]); // which state matters is for you to say
    expect(firstChoice(make("sensor.a", "2026-12-28T15:00:00Z", { device_class: "timestamp" }))).toEqual({ when: "coming" });
    expect(firstChoice(make("sensor.a", "20", { unit_of_measurement: "°C" }))).toEqual({ when: "always" });
  });
  it("keeps a state you chose, also if the device no longer mentions it", () => expect(statesOf(make("sensor.a", "x"), ["old"])).toEqual(["x", "old"]));
  it("says it in words", () => {
    const e = make("sensor.a", "5", { unit_of_measurement: "%" });
    expect([whenText({}, e, { when: "below", value: 2.5 }), whenText({}, e, { when: "above" }), whenText({}, make("cover.a", "open"), { when: "states", states: [] })]).toEqual(["Lager dan 2,5 %", "Hoger dan …", "Kies wanneer"]);
  });
});

describe("the parts that are not one device", () => {
  it("lamps: only those on your tabs, and a group does not count its lamps twice", () => {
    const hass = home(make("light.a", "on"), make("light.b", "on"), make("light.all", "on", { entity_id: ["light.a", "light.b"] }), make("light.elsewhere", "on"), make("light.c", "off"));
    const all = tabs("light.a", "light.b", "light.all", "light.c");
    expect(lampsOf(hass, all).map((e) => e.entity_id)).toEqual(["light.a", "light.b", "light.c"]);
    expect(rowOf(hass, { id: "1", kind: "lights" }, extra({ tabs: all })).title).toBe("2 lampen aan");
    expect(rowOf(hass, { id: "1", kind: "lights" }, extra({ tabs: tabs("light.a", "light.c") }))).toMatchObject({ title: "a is aan", entity: "light.a" });
    expect(rowOf(hass, { id: "1", kind: "lights" }, extra({ tabs: tabs("light.c") }))).toBe(null);
  });
  it("doors and windows: one by its name, more as a number", () => {
    const door = make("binary_sensor.back", "on", { device_class: "door" }), window = make("binary_sensor.window", "on", { device_class: "window" });
    expect(rowOf(home(door), { id: "1", kind: "openings" }, extra())).toMatchObject({ title: "back", entity: "binary_sensor.back" });
    expect(rowOf(home(door, window), { id: "1", kind: "openings" }, extra()).title).toBe("2 deuren en ramen open");
    expect(rowOf(home({ ...door, state: "off" }), { id: "1", kind: "openings" }, extra())).toBe(null);
  });
  it("rain: the first hour that is likely, and nothing when it already rains", () => {
    const hour = (h, more) => ({ datetime: new Date(2026, 11, 28, h).toISOString(), ...more });
    const hours = [hour(14, { precipitation_probability: 90 }), hour(15, { precipitation_probability: 20 }), hour(16, { precipitation_probability: 76, precipitation: 0.4 })];
    const weather = (state) => home(make("weather.home", state, { supported_features: 2 }));
    expect(rowOf(weather("cloudy"), { id: "1", kind: "rain" }, extra({ hours }))).toMatchObject({ title: "Regen rond 16:00", sub: "Kans 76% · 0,4 mm" });
    expect(rowOf(weather("rainy"), { id: "1", kind: "rain" }, extra({ hours }))).toBe(null);
    expect(rowOf(weather("cloudy"), { id: "1", kind: "rain" }, extra())).toBe(null);
    expect(firstRain([hour(17, { precipitation: 0 }), hour(18, { precipitation: 1 })], NOW).precipitation).toBe(1);
  });
});

it("one part that goes wrong does not take the others along", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const bad = make("sensor.bad", "x");
  Object.defineProperty(bad, "attributes", { get: () => { throw new Error("no"); } });
  const rows = rowsOf(home(bad, make("switch.a", "on")), [{ id: "1", entity: "sensor.bad", when: "always" }, { id: "2", entity: "switch.a", when: "states", states: ["on"] }, { id: "3", kind: "future" }], extra());
  expect(rows.map((r) => r.id)).toEqual(["2"]);
});

it("suggests what this house has and is not in it yet", () => {
  const hass = home(make("vacuum.a", "docked"), make("sensor.wash", "idle", { options: ["idle", "run"] }), make("sensor.x", "1"), make("light.a", "off"));
  expect(suggestionsOf(hass, [], tabs("light.a"))).toEqual([{ kind: "lights" }, { entity: "vacuum.a" }, { entity: "sensor.wash" }]);
  expect(suggestionsOf(hass, [{ id: "1", kind: "lights" }, { id: "2", entity: "vacuum.a" }], tabs("light.a"))).toEqual([{ entity: "sensor.wash" }]);
});

describe("the block", () => {
  const icon = () => null;
  const rows = [{ id: "a", title: "First", sub: "x", icon, color: "blue", entity: "light.a", share: 40 }, { id: "b", title: "Second", icon, color: "red" }];
  it("is stored with its parts, without what is damaged", () => {
    const tile = { id: "n", now: "strip", items: [{ id: "a", kind: "lights" }, { id: "b" }, null, { id: "c", entity: "light.a" }] };
    const kept = sanitize({ tabs: [{ id: "t", groups: [{ id: "g", tiles: [tile, { id: "m", now: "x" }] }] }] }).tabs[0].groups[0].tiles;
    expect(kept.map((x) => x.items.map((y) => y.id))).toEqual([["a", "c"], []]);
    expect([isNow(kept[0]), formOf(kept[0]), formOf(kept[1]), tileName({}, kept[0]), tileEntities(kept[0])]).toEqual([true, "strip", "card", "Nu", []]);
  });
  it("has three forms, and is gone when there is nothing to say", () => {
    for (const form of ["card", "strip", "big"]) {
      const out = renderToStaticMarkup(<NowView form={form} rows={rows} onOpen={() => {}} />);
      expect(out).toContain(`is-${form}`);
      expect(out.indexOf("First")).toBeLessThan(out.indexOf("Second"));
      expect(out.match(/<button/g)).toHaveLength(1); // only what is one device can be opened
      expect(renderToStaticMarkup(<NowView form={form} rows={[]} />)).toBe("");
    }
  });
});
