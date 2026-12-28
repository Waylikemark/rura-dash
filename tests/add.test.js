import { describe, expect, it } from "vitest";
import { hasLook, looksOf, withLook } from "../src/components/Tile/looks.js";
import { visibleControls } from "../src/components/Tile/controls.js";
import { sizeOf } from "../src/components/Tile/size.js";
import { roomIcon, roomOf, roomTree, shortName } from "../src/hass/rooms.js";
import { iconById } from "../src/icons/index.js";
import { initialStates } from "../src/dev/demoHome.js";
import { matches } from "../src/pages/PickPage.jsx";

const labels = (id) => looksOf(initialStates[id]).map((l) => l.label);

describe("looks to choose from", () => {
  it("only what the device can do", () => {
    expect(labels("light.demo_tv_meubel")).toEqual(["Compact", "Breed", "Dimmer ernaast", "Dimmer eronder", "Dimmer en kleuren"]);
    expect(labels("switch.demo_oven_power")).toEqual(["Compact", "Breed", "Hoog"]);
    expect(labels("sensor.demo_oven_huidige_temperatuur_in_de_oven")).toContain("Grote grafiek");
  });
  it("are all different, start with the standard tile, and show the controls they promise", () => {
    for (const e of Object.values(initialStates)) {
      const looks = looksOf(e);
      expect(looks[0].options, e.entity_id).toEqual({});
      expect(looks.every((l) => l.label), e.entity_id).toBe(true);
      const seen = looks.map((l) => { const t = { entity: e.entity_id, ...l.options }; return JSON.stringify([sizeOf(t), visibleControls(t, e), t.forecast]); });
      expect(new Set(seen).size, `${e.entity_id} ${seen}`).toBe(seen.length);
      for (const l of looks) if (/eronder|kleuren|wit|grafiek|ernaast/i.test(l.label)) expect(visibleControls({ entity: e.entity_id, ...l.options }, e).length, `${e.entity_id}: ${l.label}`).toBeGreaterThan(0);
    }
  });
  it("changing the look keeps everything else", () => {
    const tile = { id: "1", entity: "light.demo_tv_meubel", name: "Tv", color: "red", columns: 12, rows: 1, inline: true, controls: ["brightness"] };
    const [compact, , beside] = looksOf(initialStates[tile.entity]);
    expect(hasLook(tile, beside)).toBe(true);
    const next = withLook(tile, compact.options);
    expect(next).toEqual({ id: "1", entity: tile.entity, name: "Tv", color: "red" });
    expect(hasLook(next, compact)).toBe(true);
  });
});

describe("rooms", () => {
  const s = (id, name) => ({ entity_id: id, attributes: { friendly_name: name } });
  const hass = {
    areas: { living: { name: "Woonkamer" }, empty: { name: "Leeg" }, kitchen: { name: "Keuken" } },
    devices: { d: { area_id: "kitchen" } },
    entities: { "sensor.a": { area_id: "living" }, "light.b": { area_id: "living" }, "switch.c": { device_id: "d" }, "light.gone": { area_id: "removed" } },
  };
  it("uses the room of the entity, otherwise of its device", () => {
    expect(["light.b", "switch.c", "light.gone", "x.y"].map((id) => roomOf(hass, id))).toEqual(["living", "kitchen", null, null]);
    expect(roomOf({}, "x.y")).toBeNull();
  });
  const tree = (list, more) => {
    const states = Object.fromEntries(list.map((e) => [e.entity_id, e]));
    return roomTree({ ...hass, ...more, states }).map((r) => [r.name, r.devices.map((d) => [d.name, d.main.map((e) => e.entity_id), d.more.map((e) => e.entity_id)]), r.loose.map((e) => e.entity_id)]);
  };
  it("leaves out empty rooms, puts what you operate first and what has no room last", () => {
    expect(tree([s("sensor.a", "A"), s("light.b", "B"), s("switch.c", "C"), s("light.gone", "G")])).toEqual([
      ["Woonkamer", [], ["light.b", "sensor.a"]], ["Keuken", [["C", ["switch.c"], []]], []], ["Zonder ruimte", [], ["light.gone"]],
    ]);
  });
  it("puts entities under their device, settings and diagnostics apart, hidden ones nowhere", () => {
    const more = {
      devices: { plug: { name: "Stekker", name_by_user: "Lamp raam", area_id: "living" }, app: { name: "App" }, hub: { name: "Hub", area_id: "living" } },
      entities: {
        "sensor.power": { device_id: "plug" }, "switch.plug": { device_id: "plug" }, "sensor.signal": { device_id: "plug", entity_category: "diagnostic" }, "switch.secret": { device_id: "plug", hidden: true },
        "sensor.moved": { device_id: "plug", area_id: "kitchen" }, "update.app": { device_id: "app", entity_category: "config" }, "update.hub": { device_id: "hub", entity_category: "config" },
      },
    };
    const ids = ["sensor.power", "switch.plug", "sensor.signal", "switch.secret", "sensor.moved", "update.app", "update.hub"];
    expect(tree(ids.map((id) => s(id, id)), more)).toEqual([
      ["Woonkamer", [["Hub", [], ["update.hub"]], ["Lamp raam", ["switch.plug", "sensor.power"], ["sensor.signal"]]], []],
      ["Keuken", [], ["sensor.moved"]], // put in another room by hand
    ]); // the app has no room and nothing to operate: only by searching
  });
  it("leaves the name of the device out of the name of the entity", () => {
    const more = { devices: { d: { name: "Oven" } }, entities: { "sensor.t": { device_id: "d" }, "switch.o": { device_id: "d" } } };
    expect([s("sensor.t", "Oven Temperatuur"), s("switch.o", "Oven")].map((e) => shortName(more, e))).toEqual(["Temperatuur", "Oven"]);
  });
  it("has an icon for every room", () => {
    for (const name of ["Bijkeuken", "Keuken", "Badkamer", "Balkon", "WC beneden", "Hobbyhok"]) expect(iconById(roomIcon(name)), name).toBeTruthy();
    expect(roomIcon("Bijkeuken")).toBe("washer");
  });
});

it("search needs every word, in any order", () => {
  expect([matches("lamp hang", "Hanglamp light.x"), matches("lamp deur", "Hanglamp"), matches("", "x")]).toEqual([true, false, true]);
});
