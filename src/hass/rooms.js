import { domainOf, entityName } from "./selectors.js";

// The room (area) of an entity: its own, otherwise the one of its device. null = none.
export function roomOf(hass, entityId) {
  const reg = hass.entities?.[entityId];
  const id = reg?.area_id ?? hass.devices?.[reg?.device_id]?.area_id ?? null;
  return hass.areas?.[id] ? id : null;
}

// What you operate first, then the measurements.
const ORDER = ["light", "switch", "cover", "climate", "media_player", "fan", "vacuum", "lock", "scene", "script", "button", "input_button", "select", "input_select", "input_boolean", "person", "weather", "sensor", "binary_sensor"];
const rank = (e) => (ORDER.indexOf(domainOf(e.entity_id)) + 1 || ORDER.length + 1);
const byName = (a, b) => entityName(a).localeCompare(entityName(b), "nl");

// ---- Devices ----
const deviceName = (d) => String(d?.name_by_user || d?.name || "").trim();
// The device an entity is listed under. An entity that was put in another room than its device is on its own there, as in Home Assistant.
function deviceOf(hass, entityId) {
  const reg = hass.entities?.[entityId];
  const device = hass.devices?.[reg?.device_id];
  return device && (!reg.area_id || reg.area_id === device.area_id) ? device : null;
}
export const deviceNameOf = (hass, entityId) => deviceName(hass.devices?.[hass.entities?.[entityId]?.device_id]) || null;
// "Robbie Cleanup mode" under Robbie is just "Cleanup mode".
export function shortName(hass, e) {
  const name = entityName(e);
  const device = deviceNameOf(hass, e.entity_id);
  return device && name.startsWith(`${device} `) ? name.slice(device.length + 1) : name;
}

// Everything there is to pick, as Home Assistant orders it: room › device › entity. Rooms in the order of Home Assistant, what is in no room
// comes last (id null). devices: [{ id, name, model, main, more }], more = settings and diagnostics. loose: what belongs to no device
// (helpers, scripts, groups). Hidden entities are left out, and empty rooms too.
export function roomTree(hass) {
  const rooms = new Map([...Object.keys(hass.areas ?? {}), null].map((id) => [id, { devices: new Map(), loose: [] }]));
  for (const e of Object.values(hass.states)) {
    const reg = hass.entities?.[e.entity_id];
    if (reg?.hidden) continue;
    const room = rooms.get(roomOf(hass, e.entity_id));
    const device = deviceOf(hass, e.entity_id);
    if (device) {
      const id = reg.device_id;
      if (!room.devices.has(id)) room.devices.set(id, { id, name: deviceName(device), model: [device.manufacturer, device.model].filter(Boolean).join(" · "), main: [], more: [] });
      room.devices.get(id)[reg.entity_category ? "more" : "main"].push(e);
    } else if (!reg?.entity_category) room.loose.push(e);
  }
  const sorted = (list) => list.sort((a, b) => rank(a) - rank(b) || byName(a, b));
  return [...rooms]
    .map(([id, { devices, loose }]) => ({
      id, name: id === null ? "Zonder ruimte" : hass.areas[id].name, loose: sorted(loose),
      devices: [...devices.values()]
        // Without a room these are mostly integrations and apps, with nothing but diagnostics: only when you search.
        .filter((d) => d.main.length || id !== null)
        .map((d) => ({ ...d, main: sorted(d.main), more: sorted(d.more), name: d.name || entityName(d.main[0] ?? d.more[0]) }))
        .sort((a, b) => a.name.localeCompare(b.name, "nl", { numeric: true })),
    }))
    .filter((r) => r.devices.length || r.loose.length);
}

// Our own icon that fits the name of a room (ids of icons/index.js).
const ROOM_ICONS = [
  [/bijkeuken|wasruimte|washok/i, "washer"], [/keuken/i, "kitchen"], [/woon|zit/i, "couch"], [/baby|kinder/i, "baby"], [/slaap|logeer/i, "bed"], [/bad|douche/i, "bath"], [/\bwc\b|toilet/i, "toilet"],
  [/kantoor|werk|studeer|bureau/i, "desk"], [/garage/i, "garage"], [/tuin|balkon|terras|buiten/i, "plant"], [/hal|gang|overloop|trap/i, "stairs"], [/zolder|berging|schuur|meterkast/i, "squares"],
];
export const roomIcon = (name) => ROOM_ICONS.find(([re]) => re.test(name))?.[1] ?? "house";
