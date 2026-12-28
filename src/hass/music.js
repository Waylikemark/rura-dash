// Choosing music: with which player you browse, and what you get to see. Two kinds of players:
// - Music Assistant: lists with everything of the services you connected, in pieces (its own actions of Home Assistant);
// - any other player that can browse (Sonos favorites, for example): only what it shows itself, folder by folder.
// Every item has the same shape: { id, type, title, artist, image, kind, canPlay, canOpen }.
import { configEntryOf, isStreamer } from "./appletv.js";
import { deviceNameOf } from "./rooms.js";
import { askMusic, sourcesOf } from "./musicSources.js";
import { domainOf, entityName, isUnavailable } from "./selectors.js";

const can = (e, bit) => ((e?.attributes.supported_features ?? 0) & bit) !== 0;
const BROWSE = 131072, SEARCH = 4194304, ENQUEUE = 2097152, PLAY_MEDIA = 512;
const platformOf = (hass, id) => hass.entities?.[id]?.platform;
export const isMusicAssistant = (hass, e) => platformOf(hass, e?.entity_id) === "music_assistant";
const isPlayer = (id) => domainOf(id) === "media_player";
// A screen that can show a dashboard of Music Assistant is a player too, but not one for music.
const playersIn = (hass) => Object.keys(hass.states).filter(isPlayer).map((id) => hass.states[id]);
const massPlayers = (hass) => playersIn(hass).filter((e) => isMusicAssistant(hass, e) && !hass.entities[e.entity_id].hidden && e.attributes.device_class !== "tv");
// A box for the tv shows its apps when you browse, no music.
const browses = (hass, e) => can(e, BROWSE) && can(e, PLAY_MEDIA) && !["tv", "projector"].includes(e.attributes.device_class) && !isStreamer(hass, e);

const plain = (x) => String(x ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
// What a device calls itself: identifiers and hardware addresses. Short ones say nothing.
const marksOf = (hass, e) => {
  const d = hass.devices?.[hass.entities?.[e.entity_id]?.device_id];
  return [...(d?.identifiers ?? []).map((x) => x[1]), ...(d?.connections ?? []).map((x) => x[1])].map(plain).filter((x) => x.length >= 10);
};
// The player of Music Assistant for the same speaker. First by what the device calls itself (the number of a Sonos speaker, for example, is in
// both), then by its name. More than one that fits: we do not guess.
export function twinOf(hass, e) {
  const all = massPlayers(hass);
  const marks = marksOf(hass, e);
  const same = all.filter((m) => marksOf(hass, m).some((x) => marks.some((y) => x.includes(y) || y.includes(x))));
  if (same.length) return same.length === 1 ? same[0] : null;
  const name = plain(deviceNameOf(hass, e.entity_id) ?? entityName(e));
  const named = all.filter((m) => plain(deviceNameOf(hass, m.entity_id) ?? entityName(m)) === name);
  return name && named.length === 1 ? named[0] : null;
}

export const NO_MUSIC = "none";
// The player you choose music with for this tile. tile.music: nothing (automatic) | NO_MUSIC | entity id.
export function musicPlayerOf(hass, e, tile) {
  if (tile?.music === NO_MUSIC) return null;
  if (tile?.music && hass.states[tile.music]) return hass.states[tile.music];
  if (isMusicAssistant(hass, e)) return e.attributes.device_class === "tv" ? null : e;
  return twinOf(hass, e) ?? (browses(hass, e) ? e : null);
}

// Everything you can choose music with, by name: Music Assistant, and other players that have no twin there.
export function musicPlayers(hass) {
  const mass = massPlayers(hass);
  const others = playersIn(hass).filter((e) => !isMusicAssistant(hass, e) && !hass.entities?.[e.entity_id]?.hidden && browses(hass, e) && !twinOf(hass, e));
  return [...mass, ...others].sort((a, b) => entityName(a).localeCompare(entityName(b), "nl"));
}

// Without a choice: the player that plays now, else the one you last used on this device, else the first that can be reached.
const LAST_KEY = "rura-dash-music-player";
export function rememberPlayer(entityId) {
  try {
    localStorage.setItem(LAST_KEY, entityId);
  } catch {
    /* no storage: for now only */
  }
}
export function defaultMusicPlayer(hass) {
  const all = musicPlayers(hass);
  let last = null;
  try {
    last = localStorage.getItem(LAST_KEY);
  } catch {
    /* no storage */
  }
  const playing = all.filter((e) => e.state === "playing");
  // Of speakers that play together the first one leads.
  return playing.find((e) => !(e.attributes.group_members?.length > 1) || e.attributes.group_members[0] === e.entity_id) ?? playing[0] ?? all.find((e) => e.entity_id === last && !isUnavailable(e)) ?? all.find((e) => !isUnavailable(e)) ?? all[0] ?? null;
}

// ---- What there is ----
export const KINDS = {
  playlist: "Afspeellijsten", album: "Albums", artist: "Artiesten", track: "Nummers", radio: "Radio", podcast: "Podcasts", audiobook: "Luisterboeken",
};
const PLURAL = { artist: "artists", album: "albums", track: "tracks", playlist: "playlists", radio: "radio", podcast: "podcasts", audiobook: "audiobooks" };
const OPENS = ["artist", "album", "playlist"]; // what Music Assistant can open; the rest you play

const respond = async (hass, service, data) => (await hass.callWS({ type: "call_service", domain: "music_assistant", service, service_data: data, return_response: true })).response;
const entryOf = async (hass, e) => {
  const id = await configEntryOf(hass, e.entity_id);
  if (!id) throw new Error("no config entry");
  return id;
};
const fromMass = (x) => ({
  id: x.uri, name: x.name, type: x.media_type, kind: x.media_type, title: x.version ? `${x.name} (${x.version})` : x.name, artist: (x.artists ?? []).map((a) => a.name).join(", "),
  image: x.image ?? x.album?.image ?? null, canPlay: true, canOpen: OPENS.includes(x.media_type), ...(x.sources && { sources: x.sources }),
});

export const PAGE = 50;
// A piece of the library. order: as Music Assistant calls it. source: only of this service (musicSources.js).
export async function libraryOf(hass, e, kind, { offset = 0, limit = PAGE, order = "sort_name", search, favorite, source } = {}) {
  if (await sourcesOf(hass, e.entity_id)) return (await askMusic(hass, e.entity_id, "library", { kind, limit, offset, order, ...(search && { search }), ...(favorite && { favorite: true }), ...(source && { source }) })).map(fromMass);
  const r = await respond(hass, "get_library", {
    config_entry_id: await entryOf(hass, e), media_type: kind, limit, offset, order_by: order, ...(search && { search }), ...(favorite && { favorite: true }),
  });
  return (r?.items ?? []).map(fromMass);
}

// Everything that matches, per kind: [{ kind, items }]. Another player gives one list without kinds (kind null).
export async function searchMusic(hass, e, text, kind, source) {
  if (!isMusicAssistant(hass, e)) {
    const r = await hass.callWS({ type: "media_player/search_media", entity_id: e.entity_id, search_query: text });
    return [{ kind: null, items: (r?.result ?? []).map((x) => fromBrowse(x)) }].filter((x) => x.items.length);
  }
  const r = (await sourcesOf(hass, e.entity_id)) ? await askMusic(hass, e.entity_id, "search", { text, limit: kind ? 50 : 6, ...(kind && { kind }), ...(source && { source }) }) : await respond(hass, "search", { config_entry_id: await entryOf(hass, e), name: text, limit: kind ? 50 : 6, ...(kind && { media_type: [kind] }) });
  return ["artist", "track", "album", "playlist", "radio", "podcast", "audiobook"].map((k) => ({ kind: k, items: (r?.[PLURAL[k]] ?? []).map(fromMass) })).filter((x) => x.items.length);
}
export const canSearch = (hass, e) => isMusicAssistant(hass, e) || can(e, SEARCH);

// Folders of Music Assistant that we already show ourselves, and a logo that needs a sign-in.
const LIBRARY = Object.values(PLURAL);
// Sources of Home Assistant itself that never have music.
const NO_SOUND = /^media-source:\/\/(ai_task|camera|image|image_upload|tts)(\/|$)/;
const imageOf = (x) => (x.thumbnail && !x.thumbnail.startsWith("/api/brands") ? x.thumbnail : null);
function fromBrowse(x, mass = false) {
  // Music Assistant writes "artist - title" for what has an artist
  const cut = mass && ["track", "album"].includes(x.media_class) ? x.title.indexOf(" - ") : -1;
  return {
    id: x.media_content_id, type: x.media_content_type, kind: x.media_class === "music" ? "radio" : x.media_class, title: cut > 0 ? x.title.slice(cut + 3) : x.title, artist: cut > 0 ? x.title.slice(0, cut) : "",
    image: imageOf(x), canPlay: Boolean(x.can_play), canOpen: Boolean(x.can_expand),
  };
}

// What is in it: { title, kind, canPlay, items }. Without an item: the start of the player itself.
export async function openMusic(hass, e, item, source) {
  const mass = isMusicAssistant(hass, e);
  // The albums of an artist can come from more than one service.
  if (mass && item?.kind === "artist" && item.id.includes("://artist/") && (await sourcesOf(hass, e.entity_id))) {
    const albums = (await askMusic(hass, e.entity_id, "artist", { uri: item.id })).map(fromMass);
    return { title: item.title, kind: "artist", canPlay: true, items: source ? albums.filter((x) => x.sources?.includes(source)) : albums };
  }
  // Browsing in Home Assistant does not say who is looking, so a service that is private in Music Assistant would stay closed.
  if (mass && ["album", "playlist"].includes(item?.kind) && /:\/\/(album|playlist)\//.test(item.id) && (await sourcesOf(hass, e.entity_id))) {
    const songs = (await askMusic(hass, e.entity_id, "tracks", { uri: item.id })).map(fromMass);
    return { title: item.title, kind: item.kind, canPlay: true, items: songs };
  }
  const r = await hass.callWS({ type: "media_player/browse_media", entity_id: e.entity_id, ...(item && { media_content_id: item.id, media_content_type: item.type }) });
  const children = (r.children ?? []).filter((x) => !NO_SOUND.test(x.media_content_id) && (item || !mass || !LIBRARY.includes(x.media_content_id)));
  return { title: r.title, kind: r.media_class, canPlay: Boolean(r.can_play), items: children.map((x) => fromBrowse(x, mass)) };
}

// ---- Playing ----
// how: "play" (now), "next", "add" or "radio" (Music Assistant looks for more like it).
// as: the user of Music Assistant it plays for (musicSources.js: playsAs).
// from: the song to start with in an album or playlist. Fields that this version of Home Assistant does not know are left out.
export function playMusic(hass, e, item, { how = "play", from, shuffle, as } = {}) {
  if (!isMusicAssistant(hass, e)) {
    const what = from ?? item; // without a list to start in: just that song
    return (shuffle && can(e, 32768) ? hass.callService("media_player", "shuffle_set", { entity_id: e.entity_id, shuffle: true }) : Promise.resolve()).then(() =>
      hass.callService("media_player", "play_media", { entity_id: e.entity_id, media_content_id: what.id, media_content_type: what.type, ...(can(e, ENQUEUE) && { enqueue: how === "play" ? "replace" : how }) }));
  }
  const fields = hass.services?.music_assistant?.play_media?.fields ?? {};
  const starts = from && fields.start_item;
  return hass.callService("music_assistant", "play_media", {
    entity_id: e.entity_id, media_id: from && !starts ? from.id : item.id, enqueue: how === "radio" || how === "play" ? "replace" : how,
    ...(how === "radio" && { radio_mode: true }), ...(starts && { start_item: from.id }), ...(shuffle != null && fields.shuffle && { shuffle }), ...(as && fields.username && { username: as }),
  });
}
export const waysToPlay = (hass, e) => [
  ["play", "Nu afspelen"], (isMusicAssistant(hass, e) || can(e, ENQUEUE)) && ["next", "Hierna afspelen"], (isMusicAssistant(hass, e) || can(e, ENQUEUE)) && ["add", "Achteraan in de wachtrij"],
].filter(Boolean);

// ---- Covers ----
// A cover of your own files comes from the server of Music Assistant, at an address inside your house. That does not work away from home, nor on
// a page with https, so it goes through Home Assistant (custom_components/rura_dash/music.py). The rest the browser gets itself.
export const isLocalCover = (url) => /^https?:\/\/[^/]+\/imageproxy[/?]/.test(url ?? "");
const covers = new Map(); // address -> promise of a data address
const MAX_COVERS = 400;
export function fetchCover(hass, entry, url) {
  if (!covers.has(url)) {
    if (covers.size >= MAX_COVERS) covers.delete(covers.keys().next().value);
    covers.set(url, hass.callWS({ type: "rura_dash/music_cover", config_entry_id: entry, url }).then((r) => `data:${r.type};base64,${r.content}`).catch((err) => (covers.delete(url), Promise.reject(err))));
  }
  return covers.get(url);
}

// ---- Addresses: /music/<player>/<step>/<step>, so every step is one page deeper ----
// A step is a kind ("album", or "more" for the sources of the player itself) or "~" with an item in it. base64url: safe in an address.
const encode = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (code) => new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
export const stepOf = ({ id, type, title, artist, kind, canPlay, sources }) => `~${encode(JSON.stringify([id, type, title, artist, kind, canPlay ? 1 : 0, ...(sources?.length ? [sources] : [])]))}`;
export function itemOf(step) {
  try {
    const [id, type, title, artist, kind, canPlay, sources] = JSON.parse(decode(step.slice(1)));
    return { id, type, title, artist, kind, canPlay: canPlay === 1, canOpen: true, ...(Array.isArray(sources) && { sources }) };
  } catch {
    return null;
  }
}
