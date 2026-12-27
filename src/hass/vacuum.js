// Robot vacuums: rooms, suction, and what else belongs to the same device (battery, pick lists, map).
// Cleaning rooms is a standard part of Home Assistant (vacuum.clean_area): an administrator links the rooms of the robot to areas once.
import { useEffect, useState } from "react";
import { attributeText } from "./fans.js";
import { shortName } from "./rooms.js";
import { domainOf, isUnavailable } from "./selectors.js";

const can = (e, bit) => ((e.attributes.supported_features ?? 0) & bit) !== 0;
export const canSuction = (e) => can(e, 32) && e.attributes.fan_speed_list?.length > 0;
export const canSpot = (e) => can(e, 1024);
export const canLocate = (e) => can(e, 512);
export const canCleanRooms = (e) => can(e, 16384);

// The areas that are linked to a room of this robot, in the order of Home Assistant: [{ id, name }]. Every account may read this.
export async function loadRooms(hass, entityId) {
  const entry = await hass.callWS({ type: "config/entity_registry/get", entity_id: entityId });
  const linked = entry?.options?.vacuum?.area_mapping ?? {};
  return Object.values(hass.areas ?? {}).filter((a) => linked[a.area_id]?.length > 0).map((a) => ({ id: a.area_id, name: a.name }));
}

// The rooms (area ids) of the job that runs now, in the order of the command; null if there is none or nobody knows. Our integration hears
// every command Home Assistant gives (custom_components/rura_dash/jobs.py). Without it, or before a restart, there is just never a job.
export function useVacuumJob(hass, entityId) {
  const { connection } = hass;
  const [jobs, setJobs] = useState({});
  useEffect(() => {
    let stop, cancelled = false;
    Promise.resolve()
      .then(() => connection.subscribeMessage((all) => !cancelled && setJobs(all ?? {}), { type: "rura_dash/vacuum_jobs" }))
      .then((unsub) => (cancelled ? unsub?.() : (stop = unsub)))
      .catch(() => {});
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [connection]);
  return jobs[entityId] ?? null;
}

// While a job runs, also when it is paused or (known by the job) washes its mop in the dock, no other rooms can be chosen. Robots do not change a job half-way: tried on a Xiaomi S40 Pro, which
// accepts the new list and then just finishes the old one. Its own app does not allow it either.
export const isBusy = (e, job) => ["cleaning", "paused"].includes(e.state) || job?.length > 0;

// ---- A tile that cleans rooms: { id, entity, clean: [area ids], name?, icon?, color?, confirm? } ----
export const isClean = (x) => Array.isArray(x?.clean);
export const roomNames = (hass, ids) => ids.map((id) => hass.areas?.[id]?.name).filter(Boolean);
// "Keuken", "Keuken en Gang", "Keuken, Gang en Hal"
export const listText = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} en ${names.at(-1)}` : names[0] ?? "");
export const cleanName = (hass, tile) => listText(roomNames(hass, tile.clean)) || "Ruimtes schoonmaken";
// Why it cannot start, or null.
export function cleanProblem(hass, tile) {
  if (!tile.clean.length) return "Kies eerst een ruimte";
  return roomNames(hass, tile.clean).length < tile.clean.length ? "Ruimte niet gevonden" : null;
}

// ---- The same device ----
const sameDevice = (hass, e, domain) => {
  const device = hass.entities?.[e.entity_id]?.device_id;
  if (!device) return [];
  return Object.values(hass.entities)
    .filter((r) => r.device_id === device && !r.hidden && domainOf(r.entity_id) === domain)
    .map((r) => hass.states[r.entity_id]).filter(Boolean);
};
// The battery as the robot reports it, as a text; null if there is none.
export function batteryText(hass, e) {
  const sensor = sameDevice(hass, e, "sensor").find((s) => s.attributes.device_class === "battery");
  const level = Number(sensor ? (isUnavailable(sensor) ? NaN : sensor.state) : e.attributes.battery_level ?? NaN);
  return isNaN(level) ? null : `accu ${Math.round(level)}%`;
}
// What a pick list is about, by the names integrations use: "vacuum" or "sweep", "vac_and_mop", "sweep_before_mopping".
const VACUUMS = /vac|sweep|zuig/i;
const MOPS = /mop|dweil/i;
const optionsOf = (s) => s.attributes.options ?? [];
// The list that chooses between vacuuming and mopping. A list that only mentions mopping (how the pad is washed) is something else.
const isMode = (s) => optionsOf(s).some((o) => VACUUMS.test(o) && !MOPS.test(o)) && optionsOf(s).some((o) => MOPS.test(o));
// How much water it mops with. Roborock calls that "mop intensity", Ecovacs "water amount", Samsung "water spray level", Tuya "cistern".
const WATER = /water_?(level|output|flow|volume|amount|spray)|mop_intensity|cistern|waterniveau/;
const NOT_WATER = /wash|clean(?!er)/; // how the dock washes the mop; "robot_cleaner" says nothing
const isWater = (r) => {
  const own = `${r.entity_id.split(".")[1]} ${r.translation_key ?? ""}`;
  return WATER.test(own) && !NOT_WATER.test(own);
};
// The pick lists of the robot, and which of them are in the detail sheet. Without a choice: what Home Assistant shows under "Controls", and
// the mode and the water, because those go with a job (many integrations call them configuration). tile.sheet holds only what differs from
// that: { entity id: true | false }.
const byDefault = (hass, s) => {
  const r = hass.entities[s.entity_id];
  return !r.entity_category || isMode(s) || isWater(r);
};
export const allSelects = (hass, e) => sameDevice(hass, e, "select");
export const inSheet = (hass, tile, s) => tile?.sheet?.[s.entity_id] ?? byDefault(hass, s);
// The mode says it only vacuums, or only mops: then the setting of the other is of no use. With a name we do not know everything stays visible.
const only = (does, other) => (s) => isMode(s) && does.test(s.state) && !other.test(s.state);
const onlyVacuums = only(VACUUMS, MOPS);
const onlyMops = only(MOPS, VACUUMS);
export const showsSuction = (hass, e) => canSuction(e) && !allSelects(hass, e).some(onlyMops);
export function selectsOf(hass, e, tile) {
  const all = allSelects(hass, e);
  const dry = all.some(onlyVacuums);
  return all.filter((s) => inSheet(hass, tile, s) && !isUnavailable(s) && !(dry && isWater(hass.entities[s.entity_id])))
    .sort((a, b) => isMode(b) - isMode(a)); // the mode first: it decides what comes after it
}
export function withSheet(hass, tile, s, on) {
  const { sheet: { [s.entity_id]: _removed, ...rest } = {}, ...base } = tile;
  const next = on === byDefault(hass, s) ? rest : { ...rest, [s.entity_id]: on };
  return Object.keys(next).length ? { ...base, sheet: next } : base;
}
// ---- The map ----
// An image of the same device, or a camera that is called a map (Neato, Dreame). A robot with a real camera does not show that here.
const isCamera = (s) => domainOf(s.entity_id) === "camera";
const named = (hass, s) => /map|kaart/i.test(`${s.entity_id.split(".")[1]} ${hass.entities[s.entity_id].translation_key ?? ""}`);
const live = (hass, id) => hass.states[id]?.attributes.entity_picture && !isUnavailable(hass.states[id]);
export const mapsOf = (hass, e) =>
  [...sameDevice(hass, e, "image"), ...sameDevice(hass, e, "camera").filter((s) => named(hass, s))].filter((s) => s.attributes.entity_picture || isUnavailable(s));
export const NO_MAP = "none";
// The map for the sheet. tile.map: nothing (automatic) | NO_MAP | entity id. Automatic with a map per floor: the one the robot says it uses, if
// it has a pick list with the names of those maps (Roborock). Otherwise the first, and the sheet says which one that is.
export function mapOf(hass, e, tile) {
  if (tile?.map === NO_MAP) return null;
  const all = mapsOf(hass, e);
  const chosen = all.find((s) => s.entity_id === tile?.map);
  if (chosen) return live(hass, chosen.entity_id) ? chosen : null;
  const maps = all.filter((s) => live(hass, s.entity_id));
  // Cameras of settings are saved copies of the map
  const usual = maps.filter((s) => !isCamera(s) || !hass.entities[s.entity_id].entity_category);
  const floors = allSelects(hass, e).find((s) => usual.filter((m) => optionsOf(s).includes(shortName(hass, m))).length > 1);
  return usual.find((m) => floors && shortName(hass, m) === floors.state) ?? usual[0] ?? null;
}
// The address of the picture. The state of an image is the moment it was made: with it in the address the browser fetches a new one. A camera
// does not say when there is a new one, so that is asked for again every time `tick` changes.
export function mapUrl(map, tick = 0) {
  const { entity_picture: url } = map.attributes;
  return `${url}${url.includes("?") ? "&" : "?"}${isCamera(map) ? `tick=${tick}` : `state=${encodeURIComponent(map.state)}`}`;
}
// When it was made; null if nobody says so.
export const mapMoment = (map) => (isCamera(map) ? null : map.state);
export const refreshes = (map) => map != null && isCamera(map);

const SUCTION = { off: "Uit", min: "Minimaal", gentle: "Zacht", quiet: "Stil", silent: "Stil", low: "Laag", standard: "Standaard", normal: "Normaal", balanced: "Normaal", medium: "Midden", strong: "Sterk", high: "Hoog", turbo: "Turbo", max: "Maximaal", auto: "Automatisch" };
export const suctionText = (hass, e, value) => attributeText(hass, e, "fan_speed", value, SUCTION);
