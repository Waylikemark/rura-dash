// Robot vacuums: rooms, suction, and what else belongs to the same device (battery, pick lists, map).
// Cleaning rooms is a standard part of Home Assistant (vacuum.clean_area): an administrator links the rooms of the robot to areas once.
import { useEffect, useState } from "react";
import { attributeText } from "./fans.js";
import { domainOf, isUnavailable } from "./selectors.js";

const can = (e, bit) => ((e.attributes.supported_features ?? 0) & bit) !== 0;
export const canSuction = (e) => can(e, 32) && e.attributes.fan_speed_list?.length > 0;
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

// While a job runs, also when it is paused, no other rooms can be chosen. Robots do not change a job half-way: tried on a Xiaomi S40 Pro, which
// accepts the new list and then just finishes the old one. Its own app does not allow it either.
export const isBusy = (e) => ["cleaning", "paused"].includes(e.state);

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
// The pick lists of the robot, and which of them are in the detail sheet. Without a choice: what Home Assistant shows under "Controls", and
// how much water it mops with, because that goes with a job (some integrations call that configuration). tile.sheet holds only what differs
// from that: { entity id: true | false }.
const WATER = /water_?(level|output|flow|volume)|waterniveau/;
const NOT_WATER = /wash|clean/; // how the dock washes the mop
const isWater = (r) => {
  const own = `${r.entity_id.split(".")[1]} ${r.translation_key ?? ""}`;
  return WATER.test(own) && !NOT_WATER.test(own);
};
const byDefault = (r) => !r.entity_category || isWater(r);
export const allSelects = (hass, e) => sameDevice(hass, e, "select");
export const inSheet = (hass, tile, s) => tile?.sheet?.[s.entity_id] ?? byDefault(hass.entities[s.entity_id]);
// The pick list for the mode says it only vacuums, or only mops, while it can do the other too: then the setting of the other is of no use. Known by the names integrations use ("vacuum",
// "vac_and_mop", "sweep_before_mopping"); with any other name we do not know, and leave everything visible.
const VACUUMS = /vac|sweep|zuig/i;
const MOPS = /mop|dweil/i;
const only = (does, other) => (s) => does.test(s.state) && !other.test(s.state) && (s.attributes.options ?? []).some((o) => other.test(o));
const onlyVacuums = only(VACUUMS, MOPS);
const onlyMops = only(MOPS, VACUUMS);
export const showsSuction = (hass, e) => canSuction(e) && !allSelects(hass, e).some(onlyMops);
export function selectsOf(hass, e, tile) {
  const all = allSelects(hass, e);
  const dry = all.some(onlyVacuums);
  return all.filter((s) => inSheet(hass, tile, s) && !isUnavailable(s) && !(dry && isWater(hass.entities[s.entity_id])));
}
export function withSheet(hass, tile, s, on) {
  const { sheet: { [s.entity_id]: _removed, ...rest } = {}, ...base } = tile;
  const next = on === byDefault(hass.entities[s.entity_id]) ? rest : { ...rest, [s.entity_id]: on };
  return Object.keys(next).length ? { ...base, sheet: next } : base;
}
export const mapOf = (hass, e) => sameDevice(hass, e, "image").find((s) => s.attributes.entity_picture && !isUnavailable(s)) ?? null;
// The state is the moment of the picture: with it in the address the browser fetches a new one.
export const mapUrl = (map) => `${map.attributes.entity_picture}${map.attributes.entity_picture.includes("?") ? "&" : "?"}state=${encodeURIComponent(map.state)}`;

const SUCTION = { off: "Uit", min: "Minimaal", gentle: "Zacht", quiet: "Stil", silent: "Stil", low: "Laag", standard: "Standaard", normal: "Normaal", balanced: "Normaal", medium: "Midden", strong: "Sterk", high: "Hoog", turbo: "Turbo", max: "Maximaal", auto: "Automatisch" };
export const suctionText = (hass, e, value) => attributeText(hass, e, "fan_speed", value, SUCTION);
