// What is wrong in the house right now: sensors for smoke, water and so on that report it at this moment (isAlarm in selectors.js).
import { isAlarm } from "./selectors.js";

// Most dangerous first. [in full, in a summary]
const NAMES = {
  carbon_monoxide: ["Koolmonoxide gedetecteerd", "Koolmonoxide"], smoke: ["Rook gedetecteerd", "Rook"], gas: ["Gas gedetecteerd", "Gas"],
  moisture: ["Lekkage", "Lekkage"], safety: ["Onveilig", "Onveilig"], problem: ["Probleem", "Probleem"],
};
const ORDER = Object.keys(NAMES);
export const alarmName = (e, short = false) => NAMES[e.attributes.device_class][short ? 1 : 0];

// Only sensors that are on a tab, also when they are in a bundle or hidden by a condition. [{ e, tile }], each sensor once.
// noAlarm: this tile stays out of the bar (settings of the tile, for a bundle it counts for everything in it).
// One sensor that goes wrong may never hide the alarm of another one.
export function alarmsOf(hass, tabs) {
  const found = new Map();
  for (const tile of tabs.flatMap((t) => t.groups.flatMap((g) => g.tiles.flatMap((x) => (x.noAlarm ? [] : x.members ?? [x]))))) {
    try {
      const e = hass.states[tile.entity];
      if (e && !found.has(e.entity_id) && isAlarm(e)) found.set(e.entity_id, { e, tile });
    } catch (err) {
      console.error("Checking a sensor failed", tile.entity, err);
    }
  }
  const rank = (a) => ORDER.indexOf(a.e.attributes.device_class);
  return [...found.values()].sort((a, b) => rank(a) - rank(b) || String(b.e.last_changed).localeCompare(String(a.e.last_changed)));
}
