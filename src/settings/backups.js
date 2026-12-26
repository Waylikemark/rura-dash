// Copies of the layout, kept in Home Assistant itself. Under a key of its own: the layout is sent to every screen, the copies only to
// the back-up pages. Never change the name of the key, everyone's copies are stored under it.
// { list: [{ id, at, kind, data }] }, newest first. kind: "self" (kept until you remove it), "day" (before the first change of a day) or
// "restore" (before something was put back). data: what exportSettings makes.
import { useCallback, useEffect, useState } from "react";
import { layoutData, restoreData } from "./backup.js";
import { beforeChange } from "./store.js";

export const BACKUPS_KEY = "rura_dash_backups";
export const MAX_AUTOMATIC = 10;
const MAX_BYTES = 3 * 1024 * 1024; // Home Assistant closes the connection on a message of 4 MB

const sanitizeList = (value) =>
  (Array.isArray(value?.list) ? value.list : [])
    .filter((b) => b && typeof b.id === "string" && !isNaN(new Date(b.at)) && Array.isArray(b.data?.views))
    .map((b) => ({ id: b.id, at: b.at, kind: ["day", "restore"].includes(b.kind) ? b.kind : "self", data: b.data }));

const load = async (hass) => sanitizeList((await hass.callWS({ type: "frontend/get_system_data", key: BACKUPS_KEY }))?.value);

// One at a time: every change reads the list first, so two in a row do not overwrite each other.
let last = Promise.resolve();
const inTurn = (work) => {
  const result = last.then(work);
  last = result.catch(() => {});
  return result;
};
async function store(hass, list) {
  const value = { list };
  if (new TextEncoder().encode(JSON.stringify(value)).length > MAX_BYTES) throw new Error("te veel back-ups, verwijder er eerst een paar");
  await hass.callWS({ type: "frontend/set_system_data", key: BACKUPS_KEY, value });
}

// Drops the oldest automatic copies. What you kept yourself stays.
export function trim(list) {
  let automatic = 0;
  return list.filter((b) => b.kind === "self" || ++automatic <= MAX_AUTOMATIC);
}

export const hasLayout = (data) => data.views.some((v) => v.tabs?.length);
const newId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const add = (list, kind, data, now) => trim([{ id: newId(), at: now.toISOString(), kind, data }, ...list]);
const sameAsNewest = (list, data) => JSON.stringify(list[0]?.data) === JSON.stringify(data);

// Keep what there is now. Your own copy is always made, also if nothing changed: you asked for it.
export function keep(hass, kind = "self", now = new Date()) {
  const data = structuredClone(layoutData());
  return inTurn(async () => {
    const list = await load(hass);
    if (kind === "self" || (hasLayout(data) && !sameAsNewest(list, data))) await store(hass, add(list, kind, data, now));
  });
}

export const removeBackup = (hass, id) => inTurn(async () => store(hass, (await load(hass)).filter((b) => b.id !== id)));

// Puts a layout back. What there is now is kept first; if that fails nothing is changed. Returns the same as restoreData, or throws.
export async function putBack(hass, data) {
  await keep(hass, "restore");
  return restoreData(hass, data);
}

// Before the first change of a day. In the background: a copy that fails never stops the change itself, and the next change tries again.
let doneOn = null;
export function keepDaily(hass, all, now = new Date()) {
  const today = now.toDateString();
  if (doneOn === today) return Promise.resolve();
  doneOn = today;
  const data = structuredClone(layoutData(all));
  return inTurn(async () => {
    if (!hasLayout(data)) return;
    const list = await load(hass);
    if (list.some((b) => b.kind === "day" && new Date(b.at).toDateString() === today) || sameAsNewest(list, data)) return;
    await store(hass, add(list, "day", data, now));
  }).catch((err) => {
    doneOn = null;
    console.warn("Keeping a copy of the layout failed", err);
  });
}
beforeChange(keepDaily);

// { list: null while loading, error }: follows the changes, also from another device.
export function useBackups(hass) {
  const { connection } = hass;
  const [state, setState] = useState({ list: null, error: null });
  useEffect(() => {
    let stop, cancelled = false;
    connection
      .subscribeMessage((ev) => !cancelled && setState({ list: sanitizeList(ev?.value), error: null }), { type: "frontend/subscribe_system_data", key: BACKUPS_KEY })
      .then((unsub) => (cancelled ? unsub() : (stop = unsub)))
      .catch((err) => !cancelled && setState({ list: null, error: err?.message ?? String(err) }));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [connection]);
  return state;
}

// Runs something that can fail and keeps the message for on the screen. run() returns whether it worked.
export function useAttempt() {
  const [problem, setProblem] = useState(null);
  const run = useCallback(async (work) => {
    setProblem(null);
    try {
      await work();
      return true;
    } catch (err) {
      setProblem(err?.message ?? String(err));
      return false;
    }
  }, []);
  return [problem, run];
}

// ---- Texts ----
export const KIND_TEXT = { self: "Zelf bewaard", day: "Automatisch", restore: "Voor het terugzetten" };
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export function summary({ views }) {
  const tabs = views.flatMap((v) => v.tabs ?? []);
  const tiles = tabs.flatMap((t) => (t.groups ?? []).flatMap((g) => g.tiles ?? [])).filter((x) => typeof x?.heading !== "string");
  return [views.length > 1 && count(views.length, "weergave", "weergaven"), count(tabs.length, "tabblad", "tabbladen"), count(tiles.length, "tegel", "tegels")].filter(Boolean).join(", ");
}
export function whenText(iso, now = new Date()) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const day = d.toDateString() === now.toDateString() ? "Vandaag" : d.toDateString() === yesterday.toDateString() ? "Gisteren"
    : d.toLocaleDateString("nl-NL", { day: "numeric", month: "long", ...(d.getFullYear() !== now.getFullYear() && { year: "numeric" }) });
  return `${day} ${time}`;
}
