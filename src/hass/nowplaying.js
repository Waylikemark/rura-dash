// What plays in the house right now, for the bar above the tab bar and the large player. Everything comes from what the players report.
import { isStreamer } from "./appletv.js";
import { deviceNameOf } from "./rooms.js";
import { domainOf } from "./selectors.js";

// How long a player stays in the bar after it was paused or stopped, so you can carry on. There has to be a limit: a Sonos speaker says
// "paused" for ever. And Music Assistant often says "idle" after a pause, so that counts the same.
export const LINGER_MS = 5 * 60_000;

const AUDIO = ["music", "track", "album", "artist", "playlist", "contributing_artist", "composer", "genre", "podcast", "radio", "audiobook"];
const VIDEO = ["movie", "tvshow", "season", "episode", "video", "game", "app", "image"];
// A film, a series or the sound of the tv: only in the bar if the tile says so (barVideo). A soundbar calls the sound of the tv "music",
// but with the tv as its source. A player that does not say what it plays: then it depends on whether it is a box for the tv.
export function isVideo(hass, e) {
  const { media_content_type: type, source, device_class: kind } = e.attributes;
  if (VIDEO.includes(type) || source === "TV") return true;
  if (AUDIO.includes(type)) return false;
  return ["tv", "projector"].includes(kind) || isStreamer(hass, e);
}

// A soundbar that passes on the sound of the tv. "TV" is all it says, and there is nothing to pause or skip: that is up to the box or the tv.
export const isTvSound = (e) => e.attributes.source === "TV" && e.attributes.media_title === "TV";
export const TV_SOUND = "Geluid van de tv";
// Is there something to show large? Without a title, or with only the sound of the tv, the large player would be an empty screen: then the
// sheet with the controls has everything there is.
export const fillsPlayer = (e) => Boolean(e.attributes.media_title) && !isTvSound(e);
export const titleOf = (e) => (isTvSound(e) ? TV_SOUND : e.attributes.media_title);

// The cover. entity_picture can be an address on the server of Music Assistant inside your house: Home Assistant thinks everyone can get that,
// but a page with https or a phone away from home cannot. entity_picture_local is the same cover through Home Assistant itself.
export const coverOf = (e) => e.attributes.entity_picture_local ?? e.attributes.entity_picture;

const plays = (e) => ["playing", "buffering"].includes(e.state);
const lingers = (e, now) => ["paused", "idle", "on"].includes(e.state) && Boolean(e.attributes.media_title) && now - Date.parse(e.last_changed) < LINGER_MS;

const membersOf = (e) => (Array.isArray(e.attributes.group_members) ? e.attributes.group_members : []);
// How many other speakers play along.
export const othersOf = (e) => Math.max(0, membersOf(e).length - 1);
const isMusicAssistant = (hass, e) => hass.entities?.[e.entity_id]?.platform === "music_assistant";

const plain = (text) => String(text ?? "").trim().toLowerCase();
const firstArtist = (e) => plain(e.attributes.media_artist).split(/\s*[,;&/]\s*|\s+(?:feat|ft)\.?\s+/)[0];
// The same music twice: two speakers of one group, one speaker that is in Home Assistant twice (Sonos itself and through Music Assistant),
// or a box that plays what Music Assistant sends to it.
function same(hass, a, b) {
  if (membersOf(a).includes(b.entity_id) || membersOf(b).includes(a.entity_id)) return true;
  const title = plain(a.attributes.media_title);
  if (title && title === plain(b.attributes.media_title) && firstArtist(a) === firstArtist(b)) return true;
  const device = plain(deviceNameOf(hass, a.entity_id));
  return Boolean(device) && device === plain(deviceNameOf(hass, b.entity_id)) && isMusicAssistant(hass, a) !== isMusicAssistant(hass, b);
}

// Only players that are on a tab, also in a bundle or behind a condition. noBar: this tile stays out of the bar (for a bundle: everything in it).
// [{ e, tile }], what plays first. Of the same music twice we keep the player that can do most: that plays, of Music Assistant, first of its group.
export function nowPlaying(hass, tabs, now = Date.now()) {
  const tiles = tabs.flatMap((t) => t.groups.flatMap((g) => g.tiles.flatMap((x) => (x.noBar ? [] : x.members?.map((m) => ({ ...m, barVideo: x.barVideo })) ?? [x]))));
  const found = new Map();
  for (const tile of tiles) {
    if (!tile.entity || domainOf(tile.entity) !== "media_player" || found.has(tile.entity)) continue;
    try {
      const e = hass.states[tile.entity];
      if (e && (plays(e) || lingers(e, now)) && (tile.barVideo || !isVideo(hass, e))) found.set(tile.entity, { e, tile });
    } catch (err) {
      console.error("Checking a player failed", tile.entity, err);
    }
  }
  const rank = ({ e }) => (plays(e) ? 4 : 0) + (isMusicAssistant(hass, e) ? 2 : 0) + (membersOf(e)[0] === e.entity_id ? 1 : 0);
  const kept = [];
  for (const x of [...found.values()].sort((a, b) => rank(b) - rank(a))) if (!kept.some((y) => same(hass, x.e, y.e))) kept.push(x);
  return kept.sort((a, b) => plays(b.e) - plays(a.e) || String(b.e.last_changed).localeCompare(String(a.e.last_changed)));
}

// The bar shows one of them, with the others beside it. What you put in front stays there as long as it is in the bar.
export const withFront = (playing, id) => [...playing.filter((x) => x.e.entity_id === id), ...playing.filter((x) => x.e.entity_id !== id)];
// Swiping goes round in the usual order, so that you pass all of them.
export function turnTo(playing, id, step) {
  const at = Math.max(0, playing.findIndex((x) => x.e.entity_id === id));
  return playing[(at + step + playing.length) % playing.length]?.e.entity_id;
}

// Where it is now, in seconds. A player only says where it was at a certain moment; while it plays the clock runs on from there.
// null: it does not say, or there is no end to it (radio).
export function positionOf(e, now = Date.now()) {
  const { media_position: at, media_duration: length, media_position_updated_at: since } = e.attributes;
  if (typeof at !== "number" || !(length > 0)) return null;
  const passed = e.state === "playing" && since ? (now - Date.parse(since)) / 1000 : 0;
  return Math.min(length, Math.max(0, at + (passed > 0 ? passed : 0)));
}

export function clockText(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const two = (n) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  return h ? `${h}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

const can = (e, bit) => ((e.attributes.supported_features ?? 0) & bit) !== 0;
const NOTHING = { pause: false, stop: false, seek: false, previous: false, next: false, shuffle: false, repeat: false };
export const playerCan = (e) => (isTvSound(e) ? NOTHING : {
  pause: can(e, 1), stop: can(e, 4096), seek: can(e, 2), previous: can(e, 16), next: can(e, 32),
  shuffle: can(e, 32768) && typeof e.attributes.shuffle === "boolean", repeat: can(e, 262144) && typeof e.attributes.repeat === "string",
});
export const NEXT_REPEAT = { off: "all", all: "one", one: "off" };
// Only for what is not simply playing.
const WORDS = { paused: "Gepauzeerd", idle: "Niet actief", on: "Aan", buffering: "Laadt", off: "Uit", standby: "Stand-by", unavailable: "Niet bereikbaar", unknown: "Onbekend" };
export const stateWord = (e) => WORDS[e.state] ?? null;
