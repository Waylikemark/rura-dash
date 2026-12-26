// The whole layout as data or text: for the copies in Home Assistant (backups.js), or to move to another Home Assistant.
import { migrateTabs } from "./migrate.js";
import { allSettings, sanitize, sanitizeAll, save, saveAll } from "./store.js";

// All views and who sees which. (Data from before views existed still works for restoring: see restoreData.)
export const layoutData = (all = allSettings()) => ({ format: all.format, views: all.views, assign: all.assign, start: all.start });
export const exportSettings = (all) => JSON.stringify(layoutData(all), null, 2);

// The data in a text, or null if it does not contain a layout.
export function readLayout(text) {
  try {
    const data = JSON.parse(text);
    const found = Array.isArray(data?.views) ? sanitizeAll(data).views.some((v) => v.tabs) : sanitize(data).tabs;
    return found ? data : null;
  } catch {
    return null;
  }
}

// Data with views replaces everything; old data (one layout) replaces the view that is shown. Returns whether Home Assistant stored it.
export function restoreData(hass, data) {
  if (Array.isArray(data.views)) return saveAll(hass, () => sanitizeAll(data));
  const values = sanitize(data);
  return save(hass, () => ({ ...values, tabs: migrateTabs(values.tabs) })); // such data is always from before the formats
}

// Returns "saved", "invalid" (this text does not contain a layout, nothing has changed) or "failed" (Home Assistant did not store it).
export async function importSettings(hass, text) {
  const data = readLayout(text);
  if (!data) return "invalid";
  return (await restoreData(hass, data)) ? "saved" : "failed";
}
