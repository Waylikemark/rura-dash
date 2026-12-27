import { describe, expect, it, vi } from "vitest";
import { cleanRooms, setSuction } from "../src/hass/actions.js";
import { allSelects, batteryText, canCleanRooms, cleanName, cleanProblem, canSpot, isBusy, listText, loadRooms, mapMoment, mapOf, mapUrl, mapsOf, NO_MAP, selectsOf, showsSuction, suctionText, withSheet } from "../src/hass/vacuum.js";
import { shortName } from "../src/hass/rooms.js";
import { sizeOf, kindOfTile } from "../src/components/Tile/size.js";
import { controlLayout } from "../src/components/Tile/controls.js";
import { actionsOf } from "../src/components/Tile/tapActions.js";
import { setMember, tabsFrom, tileName } from "../src/settings/layout.js";
import { settings } from "../src/settings/store.js";
import { loadSettings } from "./loaded.js";

const robot = { entity_id: "vacuum.r", state: "docked", attributes: { friendly_name: "Robbie", supported_features: 16384 | 32 } };
const hassWith = (list = [], options = {}) => ({
  states: Object.fromEntries([robot, ...list].map((x) => [x.entity_id, x])),
  entities: Object.fromEntries([robot, ...list].map((x) => [x.entity_id, { entity_id: x.entity_id, device_id: "d", ...x.reg }])),
  devices: { d: { name: "Robbie" } },
  areas: { gang: { area_id: "gang", name: "Gang" }, keuken: { area_id: "keuken", name: "Keuken" }, zolder: { area_id: "zolder", name: "Zolder" } },
  callWS: vi.fn(async () => ({ options })), callService: vi.fn(async () => {}),
});
const on = (entity_id, state, attributes = {}, reg = {}) => ({ entity_id, state, attributes, reg });

describe("rooms", () => {
  it("are the areas that are linked to a room, in the order of Home Assistant", async () => {
    const hass = hassWith([], { vacuum: { area_mapping: { keuken: ["2"], gang: ["1"], zolder: [], weg: ["9"] } } });
    expect(await loadRooms(hass, "vacuum.r")).toEqual([{ id: "gang", name: "Gang" }, { id: "keuken", name: "Keuken" }]);
    expect(await loadRooms(hassWith(), "vacuum.r")).toEqual([]);
  });
  it("are sent in the chosen order", async () => {
    const hass = hassWith();
    expect(await cleanRooms(hass, robot, ["keuken", "gang"])).toBe(true);
    expect(hass.callService).toHaveBeenCalledWith("vacuum", "clean_area", { entity_id: "vacuum.r", cleaning_area_id: ["keuken", "gang"] });
  });
  it("are fixed during a job, also while it is paused", () => {
    expect(["cleaning", "paused", "returning", "docked", "idle", "error"].filter((state) => isBusy({ state }))).toEqual(["cleaning", "paused"]);
    expect(isBusy({ state: "docked" }, ["keuken"])).toBe(true); // washes its mop halfway
    expect(isBusy({ state: "docked" }, null)).toBe(false);
  });
  it("depend on what the robot can do", () => {
    expect(canCleanRooms(robot)).toBe(true);
    expect(canCleanRooms({ attributes: { supported_features: 8192 } })).toBe(false);
  });
});

describe("a tile that cleans rooms", () => {
  const tile = { id: "x", entity: "vacuum.r", clean: ["keuken", "gang"] };
  it("is called after its rooms", () => {
    expect(cleanName(hassWith(), tile)).toBe("Keuken en Gang");
    expect(tileName(hassWith(), tile)).toBe("Keuken en Gang");
    expect(listText(["A", "B", "C"])).toBe("A, B en C");
  });
  it("says why it cannot start", () => {
    expect(cleanProblem(hassWith(), tile)).toBe(null);
    expect(cleanProblem(hassWith(), { ...tile, clean: [] })).toBe("Kies eerst een ruimte");
    expect(cleanProblem(hassWith(), { ...tile, clean: ["keuken", "weg"] })).toBe("Ruimte niet gevonden");
  });
  it("starts with one tap, and has no buttons for the whole house", () => {
    expect(kindOfTile(tile)).toBe("clean");
    expect(sizeOf(tile).columns).toBe(6);
    expect(actionsOf(tile)).toMatchObject({ tap: "toggle", hold: "detail" });
    expect(controlLayout({ ...tile, columns: 12, rows: 3 }, robot)).toEqual({ beside: null, below: [] });
  });
  it("stays when the vacuum itself moves into a bundle", () => {
    loadSettings({ format: 2, views: [{ id: "a", name: "A", tabs: [{ id: "t", name: "T", groups: [{ id: "g", tiles: [tile, { id: "own", entity: "vacuum.r" }, { id: "b", members: [] }] }] }] }] });
    setMember({ callWS: async () => {} }, "t", "g", "b", "vacuum.r", true);
    expect(tabsFrom(settings())[0].groups[0].tiles.map((x) => x.id)).toEqual(["x", "b"]);
  });
});

describe("the rest of the device", () => {
  it("finds the battery, the pick lists of Controls and the map", () => {
    const hass = hassWith([
      on("sensor.b", "93", { device_class: "battery" }), on("select.mode", "a"), on("select.carpet", "a", {}, { entity_category: "config" }),
      on("select.other", "a", {}, { device_id: "else" }), on("image.map", "2026-12-27T09:00:00Z", { entity_picture: "/api/x?token=1" }),
    ]);
    expect(batteryText(hass, robot)).toBe("accu 93%");
    expect(selectsOf(hass, robot).map((s) => s.entity_id)).toEqual(["select.mode"]);
    expect(mapUrl(mapOf(hass, robot))).toBe("/api/x?token=1&state=2026-12-27T09%3A00%3A00Z");
  });
  it("shows the water level too, and what you choose yourself", () => {
    const config = { entity_category: "config" };
    const hass = hassWith([
      on("select.mode", "a"), on("select.robbie_mopping_water_output", "a", {}, config), on("select.wasser", "a", {}, { ...config, translation_key: "mop_water_level" }),
      on("select.robbie_mop_cleaning_water_output", "a", {}, { ...config, translation_key: "mop_wash_water_mode" }), on("select.carpet", "a", {}, config),
    ]);
    const shown = (tile) => selectsOf(hass, robot, tile).map((s) => s.entity_id);
    expect(shown({})).toEqual(["select.mode", "select.robbie_mopping_water_output", "select.wasser"]);
    const find = (id) => allSelects(hass, robot).find((s) => s.entity_id === id);
    const chosen = withSheet(hass, withSheet(hass, { id: "x" }, find("select.carpet"), true), find("select.mode"), false);
    expect(shown(chosen)).toEqual(["select.robbie_mopping_water_output", "select.wasser", "select.carpet"]);
    expect(withSheet(hass, withSheet(hass, chosen, find("select.carpet"), false), find("select.mode"), true)).toEqual({ id: "x" });
  });
  it("hides the water level while it only vacuums", () => {
    const shown = (mode, options) => selectsOf(hassWith([
      on("select.mode", mode, { options }), on("select.robbie_water_level", "level_2", {}, { entity_category: "config" }),
    ]), robot, { sheet: { "select.robbie_water_level": true } }).map((s) => s.entity_id);
    const both = ["select.mode", "select.robbie_water_level"];
    const xiaomi = ["sweep", "mop", "sweep_mop", "sweep_before_mopping"];
    expect(shown("sweep", xiaomi)).toEqual(["select.mode"]);
    for (const mode of xiaomi.slice(1)) expect(shown(mode, xiaomi)).toEqual(both);
    expect(shown("vacuum", ["vacuum", "mop", "vac_and_mop"])).toEqual(["select.mode"]);
    expect(shown("Zuigen", ["Zuigen", "Zuigen en dweilen"])).toEqual(["select.mode"]);
    for (const mode of ["custom", "unknown", "unavailable"]) expect(shown(mode, ["custom", "vacuum", "mop"])).toContain("select.robbie_water_level");
    expect(shown("vacuum", ["vacuum", "zone"])).toEqual(both); // not a list about mopping
  });
  it("shows the map the robot uses, or the one you choose", () => {
    const image = (id, name, extra) => on(id, "2026-12-27T09:00:00Z", { friendly_name: `Robbie ${name}`, entity_picture: `/api/${id}?token=1`, ...extra });
    const floors = (state) => [image("image.down", "Beneden"), image("image.up", "Boven"), on("select.selected_map", state, { options: ["Beneden", "Boven"] }, { entity_category: "config" })];
    const shown = (list, tile) => mapOf(hassWith(list), robot, tile)?.entity_id;
    expect(shown(floors("Boven"))).toBe("image.up");
    expect(shown(floors("Beneden"))).toBe("image.down");
    expect(shown(floors("unknown"))).toBe("image.down"); // the first
    expect(shown(floors("Boven"), { map: "image.down" })).toBe("image.down");
    expect(shown(floors("Boven"), { map: "image.gone" })).toBe("image.up");
    expect(shown(floors("Boven"), { map: NO_MAP })).toBe(undefined);
    // Chosen, but out of reach: then not quietly another floor
    expect(shown([image("image.down", "Beneden"), on("image.up", "unavailable")], { map: "image.up" })).toBe(undefined);
    expect(shown([])).toBe(undefined);
  });
  it("also shows a map that is a camera, but not a real camera", () => {
    const camera = (id, reg) => on(id, "idle", { entity_picture: `/api/camera_proxy/${id}?token=1` }, reg);
    const front = camera("camera.robbie_front");
    const map = camera("camera.robbie_wissen", { translation_key: "cleaning_map" });
    const saved = camera("camera.robbie_map_1", { entity_category: "config" });
    expect(mapOf(hassWith([front]), robot)).toBe(null);
    const hass = hassWith([front, saved, map]);
    expect(mapsOf(hass, robot).map((s) => s.entity_id)).toEqual(["camera.robbie_map_1", "camera.robbie_wissen"]);
    expect(mapOf(hass, robot).entity_id).toBe("camera.robbie_wissen");
    expect(mapOf(hass, robot, { map: "camera.robbie_map_1" }).entity_id).toBe("camera.robbie_map_1");
    expect(mapUrl(map, 1)).not.toBe(mapUrl(map, 2));
    expect(mapMoment(map)).toBe(null); // it does not say when
  });
  it("cleans a spot only if the robot can", () => {
    expect(canSpot({ attributes: { supported_features: 1024 } })).toBe(true);
    expect(canSpot(robot)).toBe(false);
  });
  it("works out of the box with the names of other brands", () => {
    const config = (translation_key) => ({ entity_category: "config", translation_key });
    const brands = {
      roborock: [on("select.r_mop_intensity", "low", { options: ["off", "low"] }, config("mop_intensity")), on("select.r_mop_mode", "deep", { options: ["standard", "deep"] }, config("mop_mode")), ["vacuum", "vac_and_mop", "mop", "custom"], "cleaning_mode"],
      roborockQ7: [on("select.r_water_flow", "low", { options: ["low", "high"] }, config("water_flow")), on("select.r_route", "deep", { options: ["balanced", "deep"] }, config("cleaning_route")), ["vacuum", "vac_and_mop", "mop"], "cleaning_mode"],
      ecovacs: [on("select.r_wasser", "low", { options: ["low", "high"] }, config("water_amount")), on("select.r_efficiency", "standard_mode", { options: ["standard_mode"] }, config("efficiency_mode")), ["mop", "mop_after_vacuum", "vacuum", "vacuum_and_mop"], "work_mode"],
      samsung: [on("select.robot_cleaner_spray", "low", { options: ["low", "high"] }, config("robot_cleaner_water_spray_level")), on("select.r_drive", "area", { options: ["area", "walls"] }, config("robot_cleaner_driving_mode")), ["mop", "mop_after_vacuum", "vacuum", "vacuum_and_mop_together"], "robot_cleaner_cleaning_type"],
    };
    for (const [water, other, options, key] of Object.values(brands)) {
      const shown = (state) => selectsOf(hassWith([water, other, on("select.r_mode", state, { options }, config(key))]), robot).map((s) => s.entity_id);
      expect(shown("vacuum")).toEqual(["select.r_mode"]);
      expect(shown("mop")).toEqual(["select.r_mode", water.entity_id]); // the mode first
    }
    // Tuya: its mode does not choose between the two, so nothing disappears
    const tuya = hassWith([on("select.r_c", "low", { options: ["low"] }, config("vacuum_cistern")), on("select.r_mode", "mop", { options: ["mop", "zone"] }, config("vacuum_mode"))]);
    expect(selectsOf(tuya, robot).map((s) => s.entity_id)).toEqual(["select.r_c"]);
  });
  it("hides the suction while it only mops", () => {
    const strong = { ...robot, attributes: { supported_features: 32, fan_speed_list: ["Silent", "Turbo"] } };
    const shows = (mode, options, e = strong) => showsSuction(hassWith([on("select.mode", mode, { options })]), e);
    const xiaomi = ["sweep", "mop", "sweep_mop", "sweep_before_mopping"];
    expect(xiaomi.map((mode) => shows(mode, xiaomi))).toEqual([true, false, true, true]);
    expect(shows("Dweilen", ["Zuigen", "Dweilen"])).toBe(false);
    expect(shows("mop_after_vacuum", ["vacuum", "mop", "mop_after_vacuum"])).toBe(true);
    for (const mode of ["custom", "unknown", "unavailable"]) expect(shows(mode, xiaomi)).toBe(true);
    expect(shows("mop", ["mop", "zone"])).toBe(true); // not a list with vacuuming
    expect(shows("sweep", xiaomi, { ...strong, attributes: { supported_features: 0 } })).toBe(false);
  });
  it("never invents a battery level", () => {
    expect(batteryText(hassWith([on("sensor.b", "unavailable", { device_class: "battery" })]), robot)).toBe(null);
    expect(batteryText(hassWith([on("sensor.b", "unknown", { device_class: "battery" })]), robot)).toBe(null);
    expect(batteryText(hassWith(), robot)).toBe(null);
  });
  it("leaves the name of the robot out", () => {
    const mode = on("select.mode", "a", { friendly_name: "Robbie Cleanup mode" });
    expect(shortName(hassWith([mode]), mode)).toBe("Cleanup mode");
  });
  it("translates the suction and sends the original", async () => {
    const hass = hassWith();
    expect(["Silent", "Strong", "Eigen_stand"].map((x) => suctionText(hass, robot, x))).toEqual(["Stil", "Sterk", "Eigen stand"]);
    await setSuction(hass, robot, "Silent");
    expect(hass.callService).toHaveBeenCalledWith("vacuum", "set_fan_speed", { entity_id: "vacuum.r", fan_speed: "Silent" });
  });
});
