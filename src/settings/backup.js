// The settings as text: to keep somewhere safe, or to move to another Home Assistant.
import { migrateTabs } from "./migrate.js";
import { allSettings, sanitize, sanitizeAll, save, saveAll } from "./store.js";

// All views and who sees which. (Text from before views existed still works for restoring: see importSettings.)
export const exportSettings = (all = allSettings()) => JSON.stringify({ format: all.format, views: all.views, assign: all.assign, start: all.start }, null, 2);

// Returns "saved", "invalid" (this text does not contain a layout, nothing has changed) or "failed" (Home Assistant did not store it).
// Text with views replaces everything; an old text (one layout) replaces the view that is shown.
export async function importSettings(hass, text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return "invalid";
  }
  if (Array.isArray(data?.views)) {
    const all = sanitizeAll(data);
    if (!all.views.some((v) => v.tabs)) return "invalid";
    return (await saveAll(hass, () => all)) ? "saved" : "failed";
  }
  const values = sanitize(data);
  if (!values.tabs) return "invalid";
  // such a text is always from before the formats
  return (await save(hass, () => ({ ...values, tabs: migrateTabs(values.tabs) }))) ? "saved" : "failed";
}
