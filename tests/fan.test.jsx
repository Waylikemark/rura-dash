import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { stateLabel } from "../src/components/Detail/Info.jsx";
import FanControls from "../src/components/Detail/FanControls.jsx";
import Tile from "../src/components/Tile/Tile.jsx";
import { possibleControls, visibleControls } from "../src/components/Tile/controls.js";
import { looksOf } from "../src/components/Tile/looks.js";
import { HassProvider } from "../src/hass/HassContext.jsx";
import { setDirection, setFanSpeed, setOscillating, setPreset } from "../src/hass/actions.js";
import { contentText, detailRows } from "../src/hass/content.js";
import { fanCan, fanSpeed, speedIndex, speedPct, speedText } from "../src/hass/fans.js";
import { withRequested } from "../src/hass/requested.js";
import { statusText } from "../src/hass/selectors.js";

const fan = (state, attributes = {}, entity_id = "fan.a") => ({ entity_id, state, attributes: { friendly_name: "Ventilator", ...attributes } });
const THREE = { supported_features: 1 | 4 | 48, percentage_step: 100 / 3 };
const UNIT = { supported_features: 1 | 8 | 48, percentage_step: 1, preset_modes: ["auto", "my_mode"] };
const house = (e) => ({ states: { [e.entity_id]: e }, callService: vi.fn(() => Promise.resolve()) });
const show = (e, element) => renderToStaticMarkup(<HassProvider value={{ hass: house(e) }}>{element}</HassProvider>);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.advanceTimersByTime(200000);
  vi.useRealTimers();
});

describe("speeds", () => {
  it("sends the percentage that belongs to each speed, rounded down like Home Assistant", () => {
    expect([0, 1, 2, 3].map((i) => speedPct(fan("on", THREE), i))).toEqual([0, 33, 66, 100]);
    for (const step of [100 / 3, 20, 100 / 6, 100 / 7, 1]) {
      const e = fan("on", { percentage_step: step });
      for (let i = 0; i <= Math.round(100 / step); i++) expect(speedIndex(e, speedPct(e, i))).toBe(i);
    }
  });
  it("names a few speeds, numbers more, and otherwise shows the percentage", () => {
    expect([0, 33, 66, 100].map((p) => speedText(fan("on", THREE), p))).toEqual(["Uit", "Laag", "Midden", "Hoog"]);
    expect(speedText(fan("on", { percentage_step: 20 }), 60)).toBe("Stand 3");
    expect(speedText(fan("on", { percentage_step: 1 }), 42)).toBe("42%");
  });
  it("has no speed to choose with only one speed", () => {
    expect(fanCan(fan("on", { supported_features: 1, percentage_step: 100 })).speed).toBe(false);
    expect(possibleControls(fan("on"))).toEqual([]);
  });
});

describe("only facts", () => {
  it("says what the fan reports", () => {
    expect(statusText({}, fan("on", { ...THREE, percentage: 66 }))).toBe("Midden");
    expect(statusText({}, fan("on", { ...UNIT, preset_mode: "auto", percentage: 40 }))).toBe("Automatisch · 40%");
    expect(statusText({}, fan("on", { ...UNIT, preset_mode: "my_mode", percentage: null }))).toBe("My mode");
    expect(statusText({}, fan("on"))).toBe("Aan");
    expect(statusText({}, fan("off", { ...THREE, percentage: 66 }))).toBe("Uit");
    expect(statusText({}, fan("unavailable"))).toBe("Niet bereikbaar");
  });
  it("does not invent a speed when the fan reports none", () => {
    expect([fanSpeed(fan("off", { percentage: 50 })), fanSpeed(fan("on", { percentage: null })), fanSpeed(fan("unknown"))]).toEqual([0, null, null]);
    expect(show(fan("on", UNIT), <FanControls e={fan("on", UNIT)} label="V" />)).toContain('aria-valuetext="Onbekend"');
  });
  it("does not project the speed of now onto the past", () => {
    expect(stateLabel({}, fan("on", { ...UNIT, percentage: 40, preset_mode: "auto" }), "on")).toBe("Aan");
  });
  it("sends the command and keeps showing the reported state until it is confirmed", async () => {
    const e = fan("on", { ...THREE, percentage: 33, direction: "forward", oscillating: false, preset_mode: null });
    const cases = [
      [setFanSpeed, 66, "set_percentage", { percentage: 66 }, { speed: 66 }, { percentage: 66 }],
      [setDirection, "reverse", "set_direction", { direction: "reverse" }, { direction: "reverse" }, { direction: "reverse" }],
      [setOscillating, true, "oscillate", { oscillating: true }, { oscillating: true }, { oscillating: true }],
      [setPreset, "auto", "set_preset_mode", { preset_mode: "auto" }, { preset: "auto" }, { preset_mode: "auto" }],
    ];
    for (const [i, [run, value, service, data, requested, done]] of cases.entries()) {
      const x = { ...e, entity_id: `fan.f${i}` };
      const h = house(x);
      run(h, x, value);
      const now = withRequested(h).states[x.entity_id];
      expect(now.attributes).toEqual(x.attributes);
      expect(now._requested).toEqual(requested);
      expect(withRequested(house({ ...x, attributes: { ...x.attributes, ...done } })).states[x.entity_id]._requested).toBeUndefined();
      await Promise.resolve();
      expect(h.callService).toHaveBeenCalledWith("fan", service, { entity_id: x.entity_id, ...data });
    }
  });
});

it("names the usual presets in Dutch", () => {
  expect(statusText({}, fan("on", { ...UNIT, preset_mode: "low", percentage: 8 }))).toBe("Laag · 8%");
});

describe("in a tile", () => {
  it("offers only what the fan can do", () => {
    expect(possibleControls(fan("on", THREE))).toEqual(["speed", "direction"]);
    expect(possibleControls(fan("on", UNIT))).toEqual(["speed", "preset"]);
    expect(looksOf(fan("on", THREE)).map((l) => l.label)).toEqual(["Compact", "Breed", "Snelheid ernaast", "Snelheid eronder"]);
    expect(looksOf(fan("on")).map((l) => l.label)).toEqual(["Compact", "Breed", "Hoog"]);
    expect(visibleControls({ entity: "fan.a", rows: 2 }, fan("on", UNIT))).toEqual(["speed"]);
  });
  it("shows buttons for a few speeds and a slider when they do not fit", () => {
    const tile = { id: "t", entity: "fan.a", rows: 2 };
    expect(show(fan("on", { ...THREE, percentage: 66 }), <Tile tile={tile} />)).toMatch(/aria-checked="true" aria-label="Midden"/);
    const five = fan("on", { ...THREE, percentage_step: 20, percentage: 60 });
    expect(show(five, <Tile tile={tile} />)).toContain('role="slider"');
    expect(show(five, <Tile tile={{ ...tile, columns: 12 }} />)).toMatch(/aria-checked="true" aria-label="Stand 3"/);
  });
  it("hides the speed of an unreachable fan", () => {
    const html = show(fan("unavailable", THREE), <Tile tile={{ id: "t", entity: "fan.a", columns: 12, inline: true, controls: ["speed"] }} />);
    expect(html).toContain("Niet bereikbaar");
    expect(html).not.toContain("radiogroup");
  });
});

it("translates the details", () => {
  const e = fan("on", { ...THREE, percentage: 33, direction: "reverse", oscillating: true });
  expect(contentText({}, e, ["attr:percentage", "attr:direction", "attr:oscillating"], "x")).toBe("Laag · Achteruit · Zwenkt");
  expect(detailRows({}, e).slice(0, 3)).toEqual([["Snelheid", "Laag"], ["Zwenken", "Zwenkt"], ["Draairichting", "Achteruit"]]);
});

describe("the turning icon", () => {
  const tile = (e, more) => show(e, <Tile tile={{ id: "t", entity: "fan.a", ...more }} />);
  it("turns only while the fan is reported on, and can be turned off", () => {
    expect(tile(fan("on"))).toContain("is-spinning");
    for (const state of ["off", "unknown", "unavailable"]) expect(tile(fan(state))).not.toContain("is-spinning");
    expect(tile(fan("on"), { noSpin: true })).not.toContain("is-spinning");
  });
  it("turns the other way in reverse, and never with another icon", () => {
    expect(tile(fan("on", { direction: "forward" }))).not.toContain("is-reversed");
    expect(tile(fan("on", { direction: "reverse" }))).toContain("is-reversed");
    expect(tile(fan("on"), { icon: "house" })).not.toContain("is-spinning");
  });
});
