import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Tile from "../src/components/Tile/Tile.jsx";
import { HassProvider } from "../src/hass/HassContext.jsx";
import { contentChoice, contentText, sameDevice } from "../src/hass/content.js";

const make = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
const plug = make("switch.plug", "on", { friendly_name: "Stekker" });
const power = make("sensor.plug_power", "42.5", { friendly_name: "Stekker vermogen", unit_of_measurement: "W" });
const house = (...list) => ({
  states: Object.fromEntries(list.map((e) => [e.entity_id, e])),
  entities: {
    "switch.plug": { device_id: "d" }, "sensor.plug_power": { device_id: "d" }, "sensor.signal": { device_id: "d", entity_category: "diagnostic" },
    "switch.led": { device_id: "d" }, "sensor.elsewhere": { device_id: "x" }, "sensor.loose": {},
  },
});
const BOTH = ["state", "entity:sensor.plug_power"];

describe("another entity in the text below the name", () => {
  it("shows what that entity reports, in your order", () => {
    expect(contentText(house(plug, power), plug, BOTH, "x")).toBe("Aan · 42,5 W");
    expect(contentText(house(plug, power), plug, [...BOTH].reverse(), "x")).toBe("42,5 W · Aan");
    expect(renderToStaticMarkup(<HassProvider value={{ hass: house(plug, power) }}><Tile tile={{ id: "t", entity: "switch.plug", content: BOTH }} /></HassProvider>)).toContain("Aan · 42,5 W");
  });
  it("shows a dash when it reports nothing: never an old value, never as if it is about the device", () => {
    for (const state of ["unavailable", "unknown"]) expect(contentText(house(plug, { ...power, state }), plug, BOTH, "x")).toBe("Aan · –");
    expect(contentText(house(plug), plug, BOTH, "x")).toBe("Aan · –"); // removed
  });
  it("says only that the device is unreachable when it is", () => {
    expect(contentText(house(plug, power), { ...plug, state: "unavailable" }, BOTH, "Niet bereikbaar")).toBe("Niet bereikbaar");
  });
  it("suggests the measurements of the same device that are not chosen yet", () => {
    const hass = house(plug, power, make("sensor.signal", "-60"), make("switch.led", "on"), make("sensor.elsewhere", "1"), make("sensor.loose", "1"));
    expect(sameDevice(hass, plug, ["state"])).toEqual([{ id: "entity:sensor.plug_power", label: "Stekker vermogen" }]);
    expect(sameDevice(hass, plug, BOTH)).toEqual([]);
    expect(sameDevice(hass, make("sensor.loose", "1"), [])).toEqual([]);
    expect(sameDevice({ states: {} }, plug, [])).toEqual([]);
  });
  it("keeps what you chose in the list, also when that entity is gone", () => {
    expect(contentChoice(house(plug, power), plug, BOTH).chosen.map((o) => o.label)).toEqual(["Stand", "Stekker vermogen"]);
    expect(contentChoice(house(plug), plug, BOTH).chosen[1]).toEqual({ id: "entity:sensor.plug_power", label: "sensor.plug_power" });
  });
});
