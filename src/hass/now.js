// The block "Nu": only what matters at this moment. You choose what can be in it and when; what is in it follows the reported states.
// The block is a tile without an entity: { id, now: "card" | "strip" | "big", items: [...], showIf? }.
// An item: { id, kind: "lights" | "openings" | "rain" } or { id, entity, when, states? | value?, content?, bar? }, both with name?, icon?, color?.
// when: "states" (one of these states) | "above" | "below" (a number) | "coming" (a time that is still to come) | "always".
import { entityIcon, iconById, weatherIcon } from "../icons/index.js";
import { contentText } from "./content.js";
import { isTvSound, isVideo, stateWord, titleOf } from "./nowplaying.js";
import { roomOf } from "./rooms.js";
import { domainOf, entityName, isOn, isUnavailable, kindOf, statusText } from "./selectors.js";
import { comingHours, givesHours, hourName, isWeather } from "./weather.js";

export const FORMS = [{ value: "card", label: "Kaart" }, { value: "strip", label: "Strook" }, { value: "big", label: "Eén groot" }];
export const formOf = (tile) => (FORMS.some((f) => f.value === tile.now) ? tile.now : "card");

// What is not one device.
export const KINDS = {
  lights: { label: "Lampen aan", note: "De lampen op je tabbladen", icon: "lamp", color: "orange" },
  openings: { label: "Deuren en ramen open", note: "Alles met een open-sensor", icon: "door", color: "orange" },
  rain: { label: "Neerslag op komst", note: "In de komende 12 uur", icon: "drop", color: "blue" },
};

const known = (e) => e && !isUnavailable(e) && e.state !== "unknown";
const isTime = (e) => e.attributes.device_class === "timestamp";
export const isNumber = (e) => !isTime(e) && (e.attributes.unit_of_measurement != null || ["number", "input_number"].includes(domainOf(e.entity_id))) && domainOf(e.entity_id) !== "binary_sensor";

// ---- When something is in it ----
const STATES = {
  cover: ["open", "opening", "closing", "closed"], vacuum: ["cleaning", "returning", "paused", "error", "idle", "docked"], person: ["home", "not_home"],
  media_player: ["playing", "paused", "idle", "off"], climate: ["heat", "cool", "auto", "off"], lock: ["unlocked", "locked"],
};
const BUSY = ["run", "running", "in_use", "washing", "rinsing", "spinning", "drying"];
// The states you can choose from: those of its kind, what the entity says it can be, what it is now and what you chose.
const ownStates = (e) => {
  const domain = domainOf(e.entity_id);
  return Array.isArray(e.attributes.options) ? e.attributes.options : STATES[domain] ?? (domain === "binary_sensor" || domain === "light" || kindOf(e.entity_id) === "toggle" ? ["on", "off"] : []);
};
export const hasOwnStates = (e) => ownStates(e).length > 0;
export function statesOf(e, chosen = []) {
  const own = ownStates(e);
  return [...new Set([...own, ...(known(e) ? [e.state] : []), ...chosen])];
}
export const stateName = (hass, e, state) => statusText(hass, { ...e, state, attributes: { ...e.attributes, brightness: undefined, current_position: undefined, percentage: undefined, preset_mode: undefined } });

export const waysOf = (e) => [
  isTime(e) && { value: "coming", label: "Tot dat moment" }, isNumber(e) && { value: "above", label: "Hoger dan" }, isNumber(e) && { value: "below", label: "Lager dan" },
  !isTime(e) && !isNumber(e) && { value: "states", label: "Bij een stand" }, { value: "always", label: "Altijd" },
].filter(Boolean);

// The choice for a device you just added.
export function firstChoice(e) {
  if (isTime(e)) return { when: "coming" };
  if (isNumber(e)) return { when: "always" };
  const domain = domainOf(e.entity_id);
  const all = statesOf(e);
  const busy = all.filter((s) => BUSY.includes(String(s).toLowerCase()));
  const states = busy.length ? busy : { cover: ["open", "opening", "closing"], vacuum: ["cleaning", "returning", "error"], person: ["home"], media_player: ["playing"], lock: ["unlocked"] }[domain] ?? (all.includes("on") ? ["on"] : []); // else only you know which state matters
  return { when: "states", states };
}

export function isTrue(e, item, now = new Date()) {
  if (!known(e)) return false; // what is not reported is not shown
  switch (item.when) {
    case "always": return true;
    case "coming": return Date.parse(e.state) > now.getTime();
    case "above": return parseFloat(e.state) > (item.value ?? Infinity);
    case "below": return parseFloat(e.state) < (item.value ?? -Infinity);
    default: return (item.states ?? []).includes(e.state);
  }
}
export function whenText(hass, e, item) {
  const unit = e?.attributes.unit_of_measurement;
  const number = item.value == null ? "…" : `${String(item.value).replace(".", ",")}${unit ? ` ${unit}` : ""}`;
  switch (item.when) {
    case "always": return "Altijd";
    case "coming": return "Tot dat moment";
    case "above": return `Hoger dan ${number}`;
    case "below": return `Lager dan ${number}`;
    default: return !item.states?.length ? "Kies wanneer" : item.states.map((s) => (e ? stateName(hass, e, s) : s)).join(", ");
  }
}

// ---- What it says ----
export const roomNameOf = (hass, id) => hass.areas?.[roomOf(hass, id)]?.name;
const roomsOf = (hass, list) => [...new Set(list.map((e) => roomNameOf(hass, e.entity_id)).filter(Boolean))];
const some = (names) => (names.length > 3 ? `${names.slice(0, 2).join(", ")} en ${names.length - 2} meer` : names.length > 1 ? `${names.slice(0, -1).join(", ")} en ${names.at(-1)}` : names[0] ?? "");

// The lamps on your tabs. A group whose lamps are there too does not count, otherwise they would count twice.
export function lampsOf(hass, tabs) {
  const ids = new Set(tabs.flatMap((t) => t.groups.flatMap((g) => g.tiles.flatMap((x) => (x.members ?? [x]).map((m) => m.entity)))).filter((id) => id && domainOf(id) === "light"));
  return [...ids].map((id) => hass.states[id]).filter((e) => e && !(Array.isArray(e.attributes.entity_id) && e.attributes.entity_id.some((x) => ids.has(x))));
}
const OPENS = ["door", "window", "opening", "garage_door"];
export const openingsOf = (hass) => Object.keys(hass.states).filter((id) => id.startsWith("binary_sensor.") && !hass.entities?.[id]?.hidden).map((id) => hass.states[id]).filter((e) => OPENS.includes(e.attributes.device_class));

// What is behind a row about more than one device, and how the sheet with those devices is called (MembersSheet.jsx).
// on: how many it still holds for, of all that were in it since the sheet opened.
export const membersOf = (hass, kind, tabs) => (kind === "lights" ? lampsOf(hass, tabs) : kind === "openings" ? openingsOf(hass) : []).filter(isOn);
export function membersText(kind, on, all, rooms) {
  const lights = kind === "lights";
  const title = lights ? (on ? `${on} ${on === 1 ? "lamp" : "lampen"} aan` : "Alle lampen uit") : on ? `${on} open` : "Alles dicht";
  return { title, sub: on < all ? `${all - on} ${lights ? "uit" : "dicht"}` : some(rooms) };
}

// The source for rain: the one you chose, else the first that gives hours.
export const rainSource = (hass, item) => (item?.source ? hass.states[item.source] : Object.keys(hass.states).filter(isWeather).map((id) => hass.states[id]).find(givesHours));
const FALLS = ["rainy", "pouring", "snowy", "snowy-rainy", "lightning-rainy", "hail"];
const LIKELY = 50; // percent
export const firstRain = (hours, now) => comingHours(hours, now, 12).find((x) => (typeof x.precipitation_probability === "number" ? x.precipitation_probability >= LIKELY : x.precipitation > 0));

export const colorOf = (item) => item.color ?? KINDS[item.kind]?.color ?? DEFAULT_COLOR[item.entity?.split(".")[0]] ?? "blue";
const DEFAULT_COLOR = { light: "orange", vacuum: "teal", person: "green", media_player: "pink", climate: "orange", fan: "teal", binary_sensor: "orange" };
const special = {
  lights(hass, item, { tabs }) {
    const on = membersOf(hass, "lights", tabs);
    if (!on.length) return null;
    const rooms = some(roomsOf(hass, on));
    return on.length === 1 ? { title: `${entityName(on[0])} is aan`, sub: rooms, entity: on[0].entity_id } : { title: `${on.length} lampen aan`, sub: rooms, members: "lights" };
  },
  openings(hass) {
    const open = membersOf(hass, "openings");
    if (!open.length) return null;
    return open.length === 1 ? { title: entityName(open[0]), sub: "Staat open", entity: open[0].entity_id } : { title: `${open.length} deuren en ramen open`, sub: some(open.map(entityName)), members: "openings" };
  },
  rain(hass, item, { hours, now }) {
    const e = rainSource(hass, item);
    if (!known(e) || FALLS.includes(e.state)) return null; // it already does: that is the weather, not something to come
    const first = firstRain(hours, now);
    if (!first) return null;
    const snow = first.condition?.startsWith("snowy");
    const chance = first.precipitation_probability, amount = first.precipitation;
    return {
      title: `${snow ? "Sneeuw" : "Regen"} rond ${hourName(first)}:00`, entity: e.entity_id, icon: weatherIcon(snow ? "snowy" : "rainy"),
      sub: [typeof chance === "number" && `Kans ${Math.round(chance)}%`, amount > 0 && `${String(amount).replace(".", ",")} ${e.attributes.precipitation_unit ?? "mm"}`].filter(Boolean).join(" · "),
    };
  },
};

// One item as a row, or null when there is nothing to say. extra: { now, tabs, hours }.
export function rowOf(hass, item, extra) {
  const base = { id: item.id };
  if (item.kind) {
    const kind = KINDS[item.kind], row = kind && special[item.kind](hass, item, extra);
    return row && { ...base, ...row, title: item.name || row.title, icon: iconById(item.icon) ?? row.icon ?? iconById(kind.icon), color: item.color ?? kind.color };
  }
  const e = hass.states[item.entity];
  if (!isTrue(e, item, extra.now)) return null;
  // A player that plays something says what that is, as the bar at the bottom does. What you chose yourself comes first.
  const title = domainOf(e.entity_id) === "media_player" && ["playing", "paused", "buffering"].includes(e.state) && titleOf(e);
  const player = title && {
    title: item.name || title, player: !isTvSound(e),
    sub: item.content ? contentText(hass, e, item.content, "", extra.now) : [stateWord(e), !isTvSound(e) && !isVideo(hass, e) && e.attributes.media_artist, !item.name && entityName(e)].filter(Boolean).join(" · "),
  };
  const share = item.bar && e.attributes.unit_of_measurement === "%" ? parseFloat(e.state) : NaN;
  return {
    ...base, title: item.name || entityName(e), sub: contentText(hass, e, item.content, statusText(hass, e, extra.now), extra.now), entity: item.entity,
    icon: entityIcon(e.entity_id, e, item.icon, item.name), color: colorOf(item), ...(share >= 0 && { share: Math.min(100, share) }), ...player,
  };
}
// One item that goes wrong does not take the others with it.
export const rowsOf = (hass, items, extra) => items.map((item) => {
  try {
    return rowOf(hass, item, extra);
  } catch (error) {
    console.error("An item of the block failed", item, error);
    return null;
  }
}).filter(Boolean);

export const itemName = (hass, item) => item.name || (item.kind ? KINDS[item.kind]?.label ?? "Onbekend" : hass.states[item.entity] ? entityName(hass.states[item.entity]) : item.entity);

// What is worth offering in this house. [{ kind }] or [{ entity }], without what is already in it.
const READY = /klaar|gereed|einde|finish|end_time|remaining|resterend/i;
export function suggestionsOf(hass, items, tabs) {
  const shown = Object.keys(hass.states).filter((id) => !hass.entities?.[id]?.hidden).map((id) => hass.states[id]);
  const kinds = [lampsOf(hass, tabs).length && "lights", openingsOf(hass).length && "openings", rainSource(hass) && "rain"].filter(Boolean);
  const machines = shown.filter((e) => domainOf(e.entity_id) === "sensor" && ((isTime(e) && READY.test(`${e.entity_id} ${entityName(e)}`)) || (e.attributes.options ?? []).some((s) => BUSY.includes(String(s).toLowerCase()))));
  const entities = [...shown.filter((e) => domainOf(e.entity_id) === "vacuum"), ...machines].slice(0, 10);
  return [...kinds.map((kind) => ({ kind })), ...entities.map((e) => ({ entity: e.entity_id }))].filter((s) => !items.some((x) => (s.kind ? x.kind === s.kind : x.entity === s.entity)));
}
