import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AlarmBar from "../src/components/AlarmBar/AlarmBar.jsx";
import { tone } from "../src/components/Detail/history.js";
import { alarmName, alarmsOf } from "../src/hass/alarms.js";
import { HassProvider } from "../src/hass/HassContext.jsx";

const sensor = (id, device_class, state = "on", more = {}) => ({ entity_id: `binary_sensor.${id}`, state, last_changed: "2026-12-27T00:00:00Z", attributes: { friendly_name: id, device_class }, ...more });
const house = (...list) => ({ states: Object.fromEntries(list.map((e) => [e.entity_id, e])) });
const tile = (id) => ({ id, entity: `binary_sensor.${id}` });
const tabs = (...groups) => groups.map((tiles, i) => ({ id: `t${i}`, name: `T${i}`, groups: [{ id: "g", tiles }] }));
const ids = (list) => list.map((a) => a.e.entity_id.split(".")[1]);
const show = (hass, all) => renderToStaticMarkup(<HassProvider value={{ hass }}><AlarmBar alarms={alarmsOf(hass, all)} /></HassProvider>);

describe("which alarms there are", () => {
  it("finds them on every tab, in a bundle and behind a condition, each once", () => {
    const hass = house(sensor("smoke", "smoke"), sensor("water", "moisture"), sensor("gas", "gas"));
    const all = tabs([tile("smoke"), { id: "h", heading: "Titel" }, { id: "l", link: "" }, { id: "f", f1: "next_race" }], [{ id: "b", members: [tile("water")] }, tile("smoke"), { ...tile("gas"), showIf: { entity: "sensor.x", state: "y" } }]);
    expect(ids(alarmsOf(hass, all))).toEqual(["smoke", "gas", "water"]);
  });
  it("puts the most dangerous first", () => {
    const hass = house(sensor("a", "problem"), sensor("b", "moisture"), sensor("c", "smoke"), sensor("d", "carbon_monoxide"));
    expect(ids(alarmsOf(hass, tabs([tile("a"), tile("b"), tile("c"), tile("d")])))).toEqual(["d", "c", "b", "a"]);
  });
  it("only counts what is reported now", () => {
    const hass = house(sensor("a", "smoke", "off"), sensor("b", "smoke", "unavailable"), sensor("c", "smoke", "unknown"), sensor("d", "motion"));
    expect(alarmsOf(hass, tabs([tile("a"), tile("b"), tile("c"), tile("d"), tile("gone")]))).toEqual([]);
  });
  it("does not let a broken sensor hide another alarm", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const hass = house({ entity_id: "binary_sensor.broken", state: "on" }, sensor("smoke", "smoke"));
    expect(ids(alarmsOf(hass, tabs([tile("broken"), tile("smoke")])))).toEqual(["smoke"]);
    error.mockRestore();
  });
});

describe("a tile that stays out of the bar", () => {
  it("counts for the tile and for everything in a bundle", () => {
    const hass = house(sensor("a", "problem"), sensor("b", "smoke"));
    expect(alarmsOf(hass, tabs([{ ...tile("a"), noAlarm: true }, { id: "x", noAlarm: true, members: [tile("b")] }]))).toEqual([]);
  });
  it("does not silence another tile of the same sensor", () => {
    expect(ids(alarmsOf(house(sensor("a", "smoke")), tabs([{ ...tile("a"), noAlarm: true }], [tile("a")])))).toEqual(["a"]);
  });
});

describe("the bar", () => {
  it("is orange for a problem, and red as soon as there is danger", () => {
    const bar = (html) => html.match(/alarm-bar" style="--alarm:var\(--(\w+)\)/)[1];
    const hass = house(sensor("a", "problem"), sensor("b", "smoke"));
    expect(bar(show(hass, tabs([tile("a")])))).toBe("orange");
    expect(bar(show(hass, tabs([tile("a"), tile("b")])))).toBe("red");
  });
  it("is not there without an alarm", () => {
    expect(show(house(), tabs([]))).not.toContain("alarm-bar");
  });
  it("says what, where and since when; the name of the tile counts", () => {
    const html = show(house(sensor("smoke", "smoke")), tabs([{ ...tile("smoke"), name: "Gang" }]));
    expect(html).toContain("Rook gedetecteerd");
    expect(html).toMatch(/Gang · sinds /);
  });
  it("does not say the same word twice", () => {
    expect(show(house(sensor("Kelder", "moisture")), tabs([{ ...tile("Kelder"), name: "Lekkage" }]))).toMatch(/Kelder · sinds /);
  });
  it("sums up several", () => {
    const html = show(house(sensor("smoke", "smoke"), sensor("water", "moisture")), tabs([tile("smoke"), tile("water")]));
    expect(html).toContain("2 meldingen");
    expect(html).toContain("Rook · Lekkage");
    expect(html).toContain('aria-expanded="false"');
  });
});

it("has a name for every kind, and is red in the history", () => {
  for (const kind of ["smoke", "gas", "moisture", "carbon_monoxide", "safety", "problem"]) expect(alarmName(sensor("x", kind))).toBeTruthy();
  expect([tone("on", "alarm"), tone("off", "alarm"), tone("on", "warning"), tone("on", "binary_sensor")]).toEqual(["red", "gray", "orange", "blue"]);
});
