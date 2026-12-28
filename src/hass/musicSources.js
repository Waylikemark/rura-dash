// The music services behind Music Assistant (Apple Music, Spotify, your own files): which there are, and which one you want to see.
// This comes from our own integration (music_library.py), because the actions of Home Assistant do not say it. Without it (Home Assistant was
// not restarted yet, or a very old server) there are no sources, and everything works as before.
import { useEffect, useState, useSyncExternalStore } from "react";
import { configEntryOf } from "./appletv.js";

export async function askMusic(hass, entityId, get, args = {}) {
  const entry = await configEntryOf(hass, entityId);
  if (!entry) throw new Error("no config entry");
  return hass.callWS({ type: "rura_dash/music_library", config_entry_id: entry, get, args });
}

const KEEP_MS = 5 * 60_000;
const known = new WeakMap(); // connection -> Map(entry -> { at, list: promise of [{ id, name }] | null })
// The services this account may see, by name. null: we cannot know.
export async function sourcesOf(hass, entityId) {
  const entry = await configEntryOf(hass, entityId);
  if (!entry) return null;
  const of = hass.connection ?? hass;
  if (!known.has(of)) known.set(of, new Map());
  const kept = known.get(of).get(entry);
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.list;
  const list = hass.callWS({ type: "rura_dash/music_library", config_entry_id: entry, get: "sources", args: {} }).then(
    (r) => (Array.isArray(r) ? [...r].sort((a, b) => a.name.localeCompare(b.name, "nl")) : null),
    (error) => (console.warn("The music services are not known", error), null),
  );
  known.get(of).set(entry, { at: Date.now(), list });
  if ((await list) == null) known.get(of).delete(entry); // try again next time
  return list;
}
export function useSources(hass, entityId, wanted = true) {
  const [state, setState] = useState({ of: null, list: null, ready: false });
  useEffect(() => {
    if (!wanted) return undefined;
    let current = true;
    sourcesOf(hass, entityId).then((list) => current && setState({ of: entityId, list, ready: true }));
    return () => void (current = false);
  }, [hass.connection, entityId, wanted]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!wanted) return { list: null, ready: true };
  return state.of === entityId ? state : { list: null, ready: false };
}

// The name of a service. One this account may not see still has a name in its id: "apple_music--x1" is Apple Music.
export function sourceName(id, list) {
  const found = list?.find((s) => s.id === id)?.name;
  if (found || !id) return found ?? "";
  return id.split("--")[0].split("_").map((w) => w && w[0].toUpperCase() + w.slice(1)).join(" ");
}
// Only the ones of this account: that something is also at a service of someone else is of no use to you.
export const sourceNames = (item, list) => (list?.length > 1 ? list.filter((s) => item.sources?.includes(s.id)).map((s) => s.name).join(" + ") : "");

// Through which service this has to play: the one you chose, else the only one it says it comes from. null: Music Assistant decides.
export function wantedSource(item, list, chosenSource) {
  if (chosenSource || !(list?.length > 1)) return chosenSource ?? null;
  const at = list.filter((s) => item.sources?.includes(s.id));
  return at.length === 1 ? at[0].id : null;
}
// On behalf of whom, so that Music Assistant takes that service (music_library.py: play_as). undefined: it cannot be steered.
export const playsAs = (id, list) => list?.find((s) => s.id === id)?.play_as;

// The one you chose, on this device. It holds for every screen of the library.
const KEY = "rura-dash-music-source";
const read = () => {
  try {
    return localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
};
let chosen; // undefined: not read yet
const listeners = new Set();
const get = () => (chosen === undefined ? (chosen = read()) : chosen);
export function chooseSource(id) {
  chosen = id || null;
  try {
    chosen ? localStorage.setItem(KEY, chosen) : localStorage.removeItem(KEY);
  } catch {
    /* no storage: until the page is loaded again */
  }
  listeners.forEach((f) => f());
}
export const useChosenSource = () => useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), get, get);
// Only if it is still there: a service that was removed does not leave you with an empty library.
export const validSource = (id, list) => (list?.length > 1 && list.some((s) => s.id === id) ? id : null);
