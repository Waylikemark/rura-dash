// What the large player can do besides playing: the queue, speakers that play along, moving the music, a sleep timer and favorites.
// A speaker can be in Home Assistant twice (Sonos itself and through Music Assistant), each with a queue and a timer of its own. What you see
// and do here is always of the one the music comes from now (hostOf).
import { isUnavailable, domainOf, entityName } from "./selectors.js";
import { isMusicAssistant, libraryOf, twinOf } from "./music.js";
import { askMusic } from "./musicSources.js";

const platformOf = (hass, id) => hass.entities?.[id]?.platform;
const can = (e, bit) => ((e?.attributes.supported_features ?? 0) & bit) !== 0;
const GROUPING = 524288, VOLUME = 4;
const plays = (e) => ["playing", "buffering"].includes(e?.state);
const isSonos = (hass, e) => platformOf(hass, e?.entity_id) === "sonos";
const players = (hass) => Object.values(hass.states).filter((x) => domainOf(x.entity_id) === "media_player");

const sonosTwinOf = (hass, mass) => players(hass).find((x) => isSonos(hass, x) && !isUnavailable(x) && twinOf(hass, x)?.entity_id === mass.entity_id);

export function hostOf(hass, e, tile) {
  const chosen = hass.states[tile?.music];
  const mass = isMusicAssistant(hass, e) ? e : isMusicAssistant(hass, chosen) ? chosen : twinOf(hass, e);
  const sonos = isSonos(hass, e) ? e : mass && sonosTwinOf(hass, mass);
  const own = sonos || e; // the player itself, next to Music Assistant
  // active_queue: Music Assistant itself is the source. Without it something else plays here (the Sonos app, or an app on an Apple TV).
  if (mass && !isUnavailable(mass) && (own === mass || !plays(own) || (mass.attributes.active_queue && plays(mass)))) return mass;
  return sonos && !isUnavailable(sonos) ? sonos : e;
}

const membersOf = (e) => (Array.isArray(e.attributes.group_members) ? e.attributes.group_members : []);
// Of speakers that play together the first one leads: it has the queue.
export const leaderOf = (hass, host) => (membersOf(host).length > 1 && hass.states[membersOf(host)[0]]) || host;

const serviceOf = (hass, domain, service) => hass.services?.[domain]?.[service];
const respond = async (hass, domain, service, data) => (await hass.callWS({ type: "call_service", domain, service, service_data: data, return_response: true })).response;

// ---- The queue ----
export const QUEUE_PAGE = 50;
export function hasQueue(hass, host) {
  if (isMusicAssistant(hass, host)) return Boolean(host.attributes.active_queue) && Boolean(serviceOf(hass, "music_assistant", "get_queue"));
  return isSonos(hass, host) && host.attributes.queue_size > 0 && Boolean(serviceOf(hass, "sonos", "get_queue"));
}
const fromMass = (x) => {
  const media = x.media_item;
  return { key: x.queue_item_id, title: media?.name ?? x.name, artist: (media?.artists ?? []).map((a) => a.name).join(", "), image: media?.image ?? media?.album?.image ?? null, seconds: x.duration, kind: media?.media_type ?? "track" };
};
// Home Assistant gives the covers of the song that plays and the next one, not of the others: our own integration asks for those. It only asks
// for what it does not know yet, and the list never waits long for it.
const COVER_MS = 3000;
const covers = new Map(); // key of the item -> address | null (it has none)
async function withCovers(hass, id, queue, items, offset) {
  if (queue && items.some((x) => !x.image && !covers.has(x.key))) {
    try {
      const late = new Promise((_, reject) => setTimeout(() => reject(new Error("it takes too long")), COVER_MS));
      const found = await Promise.race([askMusic(hass, id, "covers", { queue, limit: items.length, offset }), late]);
      if (covers.size > 5000) covers.clear();
      for (const x of items) if (!x.image) covers.set(x.key, found?.[x.key] ?? null);
    } catch (error) {
      console.warn("The covers of the queue are not known", error);
    }
  }
  return items.map((x) => (x.image ? x : { ...x, image: covers.get(x.key) ?? null }));
}
// { queue: its id in Music Assistant, items: what comes after this song, total: how many that are, now: what plays and via: the music service it comes from (only Music Assistant), loose: nothing of this queue plays
// now, so it is the whole queue }.
export async function queueOf(hass, host, count = QUEUE_PAGE) {
  const leader = leaderOf(hass, host);
  const id = leader.entity_id;
  if (isMusicAssistant(hass, leader)) {
    const ask = async (more) => {
      const r = await respond(hass, "music_assistant", "get_queue", { entity_id: id, ...more });
      return r?.[id] ?? {};
    };
    const now = await ask({});
    const start = now.current_index == null ? 0 : now.current_index + 1;
    const total = Math.max(0, (now.items ?? 0) - start);
    // Older versions of Home Assistant only give the next one.
    const pages = serviceOf(hass, "music_assistant", "get_queue").fields?.limit;
    const list = !total ? [] : pages ? (await ask({ limit: count, offset: start })).queue_items ?? [] : [now.next_item].filter(Boolean);
    return { items: await withCovers(hass, id, pages && now.queue_id, list.map(fromMass), start), total, now: now.current_item?.media_item ?? null, via: now.current_item?.stream_details?.provider ?? null, queue: now.queue_id ?? null, loose: now.current_index == null };
  }
  const r = await respond(hass, "sonos", "get_queue", { entity_id: id });
  const all = r?.[id] ?? [];
  // queue_position counts from 1, so it is also the index of the one after it. The actions of Sonos count from 0.
  // With radio or Spotify Connect there is a position too, while the queue still holds older songs: then the song at that place is another one.
  const { queue_position: position, media_content_id: uri, media_title: title } = leader.attributes;
  const now = position ? all[position - 1] : null;
  const loose = !now || (now.media_content_id !== uri && now.media_title !== title);
  const start = loose ? 0 : position;
  return {
    items: all.slice(start, start + count).map((x, i) => ({ key: `${start + i}|${x.media_content_id}`, index: start + i, id: x.media_content_id, title: x.media_title ?? "Onbekend", artist: x.media_artist ?? "", image: null, kind: "track" })),
    total: Math.max(0, all.length - start), now: null, loose,
  };
}

// The music service that what you just started really comes from. Music Assistant decides that: something that is at two services comes from the
// one of the person who asks, else from the one with the best quality. It only knows once the sound starts, so we ask a few times. null: not said.
export async function startedFrom(hass, e, { tries = 6, wait = 1200 } = {}) {
  const id = leaderOf(hass, e).entity_id;
  for (let i = 0; i < tries; i++) {
    await new Promise((r) => setTimeout(r, wait));
    const via = (await respond(hass, "music_assistant", "get_queue", { entity_id: id }))?.[id]?.current_item?.stream_details?.provider;
    if (via) return via;
  }
  return null;
}

// data: of queueOf. With Music Assistant our own integration can do it all; Home Assistant itself can play and remove from 2027.1. Sonos can not
// move a song through Home Assistant.
const QUEUE_ACTION = { music_assistant: { play: "play_queue_item", remove: "remove_queue_item" }, sonos: { play: "play_queue", remove: "remove_from_queue" } };
export const canChangeQueue = (hass, host, data) => {
  const mass = isMusicAssistant(hass, host);
  const can = (how) => Boolean((mass && data?.queue) || serviceOf(hass, mass ? "music_assistant" : "sonos", QUEUE_ACTION[mass ? "music_assistant" : "sonos"][how]));
  return { play: can("play"), remove: can("remove"), move: Boolean(mass && data?.queue) };
};
// how: "play", "remove" or "move" (then after: the item it comes behind, null for the front). Sonos only knows a place in the queue. If the queue
// changed in the meantime there is something else at that place, so we look first. Rejects if it did not work; error.locked: the speaker already
// has this song.
export async function changeQueue(hass, host, data, item, how, after = null) {
  const entity_id = leaderOf(hass, host).entity_id;
  if (isMusicAssistant(hass, host)) {
    const service = QUEUE_ACTION.music_assistant[how];
    const answer = await askMusic(hass, entity_id, "change_queue", { queue: data.queue, how, item: item.key, after: after?.key ?? null }).catch((error) => {
      if (!service || !serviceOf(hass, "music_assistant", service)) throw error;
      return hass.callService("music_assistant", service, { entity_id, queue_item_id: item.key });
    });
    if (answer?.locked) throw Object.assign(new Error("the speaker already has this song"), { locked: true });
    return;
  }
  const all = (await respond(hass, "sonos", "get_queue", { entity_id }))?.[entity_id] ?? [];
  if (all[item.index]?.media_content_id !== item.id) throw new Error("the queue changed");
  await hass.callService("sonos", QUEUE_ACTION.sonos[how], { entity_id, queue_position: item.index });
}

// ---- Speakers ----
// Which speakers can play along? Home Assistant only says that a speaker can be in a group, not with which others. So we show the ones of the
// same integration; if two do not fit, joining fails and we say so. [{ e, leads, plays }], the ones that play first.
export function speakersOf(hass, host) {
  if (!can(host, GROUPING) && membersOf(host).length < 2) return [];
  const leader = leaderOf(hass, host);
  const members = membersOf(leader).length ? membersOf(leader) : [leader.entity_id];
  const others = players(hass).filter((x) => x.entity_id !== leader.entity_id && platformOf(hass, x.entity_id) === platformOf(hass, leader.entity_id) && !hass.entities?.[x.entity_id]?.hidden && (members.includes(x.entity_id) || (can(x, GROUPING) && !isUnavailable(x))));
  if (!others.length) return [];
  const rows = others.map((x) => ({ e: x, leads: false, joined: members.includes(x.entity_id) })).sort((a, b) => b.joined - a.joined || entityName(a.e).localeCompare(entityName(b.e), "nl"));
  return [{ e: leader, leads: true, joined: true }, ...rows];
}
// Some integrations replace the whole group, others add to it. With everyone in it both come out right.
export function joinSpeaker(hass, host, speaker) {
  const leader = leaderOf(hass, host);
  const members = [...new Set([...membersOf(leader), speaker.entity_id])].filter((x) => x !== leader.entity_id);
  return hass.callService("media_player", "join", { entity_id: leader.entity_id, group_members: members });
}
export const leaveGroup = (hass, speaker) => hass.callService("media_player", "unjoin", { entity_id: speaker.entity_id });
// The one that leads can only leave with Sonos: there the music goes on on the others.
export const leaderCanLeave = (hass, host) => isSonos(hass, host) && membersOf(leaderOf(hass, host)).length > 1;
export const hasVolume = (e) => can(e, VOLUME) && e.attributes.volume_level != null;

// Moving what plays with its queue to another speaker: only Music Assistant can. Not to one that plays along already.
export function targetsOf(hass, host) {
  if (!isMusicAssistant(hass, host) || !host.attributes.active_queue || !serviceOf(hass, "music_assistant", "transfer_queue")) return [];
  const members = membersOf(leaderOf(hass, host));
  return players(hass).filter((x) => isMusicAssistant(hass, x) && x.entity_id !== host.entity_id && !members.includes(x.entity_id) && x.attributes.device_class !== "tv" && !isUnavailable(x) && !hass.entities[x.entity_id].hidden)
    .sort((a, b) => entityName(a).localeCompare(entityName(b), "nl"));
}
export const moveMusic = (hass, host, target) => hass.callService("music_assistant", "transfer_queue", { entity_id: target.entity_id, source_player: leaderOf(hass, host).entity_id });

// ---- Sleep timer ----
export const TIMER_MINUTES = [15, 30, 45, 60, 90];
// Music Assistant has a timer from Home Assistant 2027.1 on. Before that a Sonos speaker does it itself: its own timer stops what plays,
// wherever it comes from.
export function timerPlayerOf(hass, host) {
  const mass = isMusicAssistant(hass, host);
  if (mass && serviceOf(hass, "music_assistant", "set_sleep_timer")) return host;
  const sonos = mass ? sonosTwinOf(hass, leaderOf(hass, host)) : isSonos(hass, host) ? host : null;
  return sonos && serviceOf(hass, "sonos", "set_sleep_timer") ? sonos : null;
}
export const canStopAfterSong = (hass, host) => isMusicAssistant(hass, host) && Boolean(serviceOf(hass, "music_assistant", "set_sleep_timer")?.fields?.mode);
// minutes, or "song": after this one. null: off.
export function setTimer(hass, host, minutes) {
  const domain = isMusicAssistant(hass, host) ? "music_assistant" : "sonos";
  const entity_id = leaderOf(hass, host).entity_id;
  if (minutes == null) return hass.callService(domain, "clear_sleep_timer", { entity_id });
  if (minutes === "song") return hass.callService(domain, "set_sleep_timer", { entity_id, mode: "end_of_item" });
  if (domain === "sonos") return hass.callService(domain, "set_sleep_timer", { entity_id, sleep_time: minutes * 60 });
  return hass.callService(domain, "set_sleep_timer", { entity_id, duration: { minutes } });
}
// Is a timer running? Only Music Assistant says so, with sensors that are off in Home Assistant until you turn them on.
// { on, until: Date | null, mode } or null: not said.
const sibling = (hass, e, domain, key) => {
  const device = hass.entities?.[e.entity_id]?.device_id;
  const r = device && Object.values(hass.entities).find((x) => x.device_id === device && x.translation_key === key && domainOf(x.entity_id) === domain);
  return r ? hass.states[r.entity_id] : undefined;
};
export function timerOf(hass, host) {
  if (!isMusicAssistant(hass, host)) return null;
  const until = sibling(hass, host, "sensor", "sleep_timer"), mode = sibling(hass, host, "sensor", "sleep_timer_mode");
  const date = until && !Number.isNaN(Date.parse(until.state)) ? new Date(until.state) : null;
  const known = mode && !["unknown", "unavailable"].includes(mode.state);
  if (!date && !known) return until && until.state === "unknown" && !mode ? { on: false, until: null, mode: null } : null;
  return { on: Boolean(date) || (known && mode.state !== "off"), until: date, mode: known ? mode.state : null };
}

// ---- Favorite ----
// Home Assistant has a button of Music Assistant that makes what plays now a favorite. There is none to undo it.
export function favoriteButtonOf(hass, host) {
  const button = isMusicAssistant(hass, host) ? sibling(hass, host, "button", "favorite_now_playing") : null;
  return button && button.state !== "unavailable" ? button : null;
}
// Without our own integration we can only look it up in the library. There is more than one version of a song: another one does not count.
// (library: they are the same if the address is, or else name, version and artist.)
async function inLibrary(hass, host, now) {
  const artist = now.artists?.[0]?.name ?? "";
  const title = now.version ? `${now.name} (${now.version})` : now.name;
  const found = await libraryOf(hass, host, now.media_type, { search: now.name, favorite: true });
  return found.some((x) => x.id === now.uri || (x.title === title && (x.artist ?? "").split(", ")[0] === artist));
}
// Is what plays a favorite of the one it plays for? data: of queueOf. { is, direct: it can be set and undone through our own integration }.
// Radio: Music Assistant looks up the song itself when you press, so whether that one is a favorite we do not know (is: null).
export async function favoriteOf(hass, host, data) {
  const { now, queue } = data ?? {};
  if (!now || now.media_type === "radio") return { is: null, direct: false };
  try {
    return await askMusic(hass, leaderOf(hass, host).entity_id, "favorite", { queue, uri: now.uri });
  } catch (error) {
    console.warn("Whether this is a favorite we ask the library", error);
    return { is: await inLibrary(hass, host, now), direct: false };
  }
}
// Rejects if it did not work. Returns the state afterwards, as Music Assistant reports it.
export async function setFavorite(hass, host, button, data, direct, on) {
  if (direct) return askMusic(hass, leaderOf(hass, host).entity_id, "favorite", { queue: data.queue, uri: data.now.uri, set: on });
  if (!on) throw new Error("this version of Music Assistant cannot do that");
  await hass.callService("button", "press", { entity_id: button.entity_id });
  return favoriteOf(hass, host, data);
}
