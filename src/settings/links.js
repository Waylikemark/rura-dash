// A shortcut: a tile that takes you somewhere instead of showing a device: { id, link, name?, icon?, color?, columns?, rows?, showIf? }.
// link: "tab:<id>" (a tab of this view), "page:<path>" (a page of Home Assistant, from hass.panels),
// "music:<player>" (the music library; without a player: the one that plays or was used last) or "" (not chosen yet).
import { defaultMusicPlayer } from "../hass/music.js";
import { iconById, pageIcon } from "../icons/index.js";

export const isLink = (x) => typeof x?.link === "string";

// Not places to go to: helpers of Home Assistant itself.
const INTERNAL = ["_my_redirect", "notfound", "app"];

// Home Assistant has no translation for the name of the Marketplace: it fills that in itself.
const pageName = (hass, p) => (p.url_path === "marketplace" ? "Marketplace" : null) ?? (hass.localize?.(`panel.${p.title}`) || p.title || p.url_path);

// The pages of Home Assistant this account can open. Home Assistant leaves out what is only for administrators.
export function pagesOf(hass, ownPath) {
  return Object.values(hass.panels ?? {})
    .filter((p) => p?.url_path && p.title && p.url_path !== ownPath && !INTERNAL.includes(p.url_path))
    .filter((p) => p.component_name !== "lovelace" || p.config) // without config it is only there for old links
    .map((p) => ({ link: `page:${p.url_path}`, name: pageName(hass, p), icon: pageIcon(p.url_path), adminOnly: p.require_admin === true }))
    .sort((a, b) => a.name.localeCompare(b.name, "nl"));
}

// Where a shortcut goes: { name, icon, path } or, if it cannot go anywhere, { name, icon, problem }.
// path: inside this dashboard for a tab or the music library (tab: true), otherwise an address of Home Assistant.
export function targetOf(hass, tabs, link) {
  const at = link.indexOf(":");
  const [kind, id] = [link.slice(0, at), link.slice(at + 1)];
  if (kind === "tab") {
    const tab = tabs.find((t) => t.id === id);
    if (tab) return { name: tab.name, icon: iconById(tab.icon) ?? pageIcon(), tab: true, path: `/tab/${encodeURIComponent(id)}` };
    return { name: "Snelkoppeling", icon: pageIcon(), problem: "Tabblad niet gevonden" };
  }
  if (kind === "music") {
    const player = id ? hass.states[id] : defaultMusicPlayer(hass);
    if (player) return { name: "Muziek", icon: iconById("music") ?? pageIcon(), tab: true, path: `/music/${encodeURIComponent(player.entity_id)}` };
    return { name: "Muziek", icon: iconById("music") ?? pageIcon(), problem: id ? "Speler niet gevonden" : "Geen speler gevonden" };
  }
  if (kind === "page") {
    const p = hass.panels?.[id];
    if (p) return { name: pageName(hass, p), icon: pageIcon(id), path: `/${id}` };
    return { name: "Snelkoppeling", icon: pageIcon(id), problem: "Pagina niet beschikbaar" }; // removed, or only for administrators
  }
  return { name: "Snelkoppeling", icon: pageIcon(), problem: "Geen bestemming" };
}
