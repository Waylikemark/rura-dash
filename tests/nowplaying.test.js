// What is in the bar above the tab bar, and how far a song is.
import { describe, expect, it } from "vitest";
import { LINGER_MS, clockText, coverOf, isTvSound, isVideo, nowPlaying, othersOf, playerCan, positionOf, titleOf, turnTo, withFront } from "../src/hass/nowplaying.js";

const NOW = Date.parse("2026-12-28T12:00:00Z");
const ago = (ms) => new Date(NOW - ms).toISOString();
const player = (name, state, attributes = {}, { since = 60_000, ...reg } = {}) => ({
  entity_id: `media_player.${name}`, state, last_changed: ago(since), reg,
  attributes: { friendly_name: name, media_title: "Lied", media_artist: "Band", media_content_type: "music", ...attributes },
});
const home = (...list) => ({ states: Object.fromEntries(list.map((e) => [e.entity_id, e])), entities: Object.fromEntries(list.map((e) => [e.entity_id, { entity_id: e.entity_id, ...e.reg }])), devices: { a: { name: "Woonkamer" }, b: { name: "Woonkamer" } } });
const at = (attributes) => coverOf({ attributes });
it("takes the cover through Home Assistant if there is one", () => {
  expect(at({ entity_picture: "http://music.example:8097/imageproxy/1", entity_picture_local: "/api/media_player_proxy/media_player.a?token=1" })).toBe("/api/media_player_proxy/media_player.a?token=1");
  expect(at({ entity_picture: "/api/x" })).toBe("/api/x");
  expect(at({ entity_picture: "https://img.example/1", entity_picture_local: null })).toBe("https://img.example/1");
});
const tabs = (...tiles) => [{ groups: [{ tiles: tiles.map((t) => (typeof t === "string" ? { id: t, entity: `media_player.${t}` } : t)) }] }];
const shown = (hass, t) => nowPlaying(hass, t, NOW).map((x) => x.e.entity_id.split(".")[1]);

describe("what plays", () => {
  it("shows what plays, on any tab, and nothing else", () => {
    const hass = home(player("a", "playing"), player("b", "off"), player("c", "unavailable"), player("d", "playing", { media_title: "Ander lied" }));
    expect(shown(hass, tabs("a", "b", "c"))).toEqual(["a"]);
    expect(shown(hass, tabs("b"))).toEqual([]);
    expect(shown(hass, tabs({ id: "x", members: [{ id: "m", entity: "media_player.d" }] }))).toEqual(["d"]);
    expect(shown(hass, tabs({ id: "x", entity: "media_player.a", noBar: true }))).toEqual([]);
    expect(shown(hass, tabs({ id: "h", heading: "Muziek" }, "gone"))).toEqual([]);
  });
  it("stays a while after a pause, but not for ever: Sonos says paused all day, Music Assistant says idle", () => {
    for (const state of ["paused", "idle"]) {
      expect(shown(home(player("a", state, {}, { since: LINGER_MS - 1000 })), tabs("a"))).toEqual(["a"]);
      expect(shown(home(player("a", state, {}, { since: LINGER_MS + 1000 })), tabs("a"))).toEqual([]);
      expect(shown(home(player("a", state, { media_title: undefined })), tabs("a"))).toEqual([]);
    }
  });
  it("leaves out film and tv, unless the tile says so", () => {
    const film = player("a", "playing", { media_content_type: "movie" });
    const soundbar = player("a", "playing", { media_title: "TV", source: "TV" }); // Sonos calls that music
    const silent = player("a", "playing", { media_content_type: undefined, friendly_name: "Apple TV" });
    for (const e of [film, soundbar, silent]) {
      expect(shown(home(e), tabs("a"))).toEqual([]);
      expect(shown(home(e), tabs({ id: "a", entity: "media_player.a", barVideo: true }))).toEqual(["a"]);
    }
    expect(isVideo(home(), player("a", "playing", { friendly_name: "Apple TV" }))).toBe(false); // music on an Apple TV
    expect(isVideo(home(), player("a", "playing", { media_content_type: undefined }))).toBe(false); // a speaker that does not say
  });
  it("has nothing to press for the sound of the tv", () => {
    const tv = player("a", "playing", { media_title: "TV", source: "TV", supported_features: 1 | 16 | 32 | 32768, shuffle: false });
    expect(isTvSound(tv)).toBe(true);
    expect(titleOf(tv)).toBe("Geluid van de tv");
    expect(Object.values(playerCan(tv)).some(Boolean)).toBe(false);
    const song = player("a", "playing", { media_title: "TV", supported_features: 1 }); // a song with that name
    expect([isTvSound(song), titleOf(song), playerCan(song).pause]).toEqual([false, "TV", true]);
  });
  it("shows the same music once", () => {
    const ma = { platform: "music_assistant", device_id: "a" };
    // Sonos and Music Assistant, the same speaker
    expect(shown(home(player("sonos", "playing", { media_artist: "Band, Gast" }), player("mass", "playing", {}, ma)), tabs("sonos", "mass"))).toEqual(["mass"]);
    // Other titles for the same radio, but the same name of the device
    expect(shown(home(player("sonos", "playing", { media_title: "Golf FM" }, { device_id: "b", platform: "sonos" }), player("mass", "playing", {}, ma)), tabs("sonos", "mass"))).toEqual(["mass"]);
    // A group: the first of it
    const group = { group_members: ["media_player.one", "media_player.two"] };
    const hass = home(player("two", "playing", group), player("one", "playing", group));
    expect(shown(hass, tabs("two", "one"))).toEqual(["one"]);
    expect(shown(hass, tabs("two"))).toEqual(["two"]);
    expect(othersOf(hass.states["media_player.one"])).toBe(1);
    // One that plays wins from one that is paused
    expect(shown(home(player("mass", "idle", {}, ma), player("sonos", "playing")), tabs("mass", "sonos"))).toEqual(["sonos"]);
    // Hidden by choice does not hide the other
    expect(shown(home(player("sonos", "playing"), player("mass", "playing", {}, ma)), tabs("sonos", { id: "m", entity: "media_player.mass", noBar: true }))).toEqual(["sonos"]);
  });
  it("puts what plays first, then the latest", () => {
    const hass = home(player("a", "paused", { media_title: "1" }, { since: 1000 }), player("b", "playing", { media_title: "2" }, { since: 90_000 }), player("c", "playing", { media_title: "3" }, { since: 5000 }));
    expect(shown(hass, tabs("a", "b", "c"))).toEqual(["c", "b", "a"]);
  });
});

describe("how far it is", () => {
  const at = (state, attributes) => positionOf({ state, attributes }, NOW);
  const song = { media_position: 60, media_duration: 200, media_position_updated_at: ago(10_000) };
  it("runs on while it plays, and never past the end", () => {
    expect(at("playing", song)).toBe(70);
    expect(at("paused", song)).toBe(60);
    expect(at("playing", { ...song, media_position: 195 })).toBe(200);
    expect(at("playing", { ...song, media_position_updated_at: ago(-5000) })).toBe(60); // the clock of this device is behind
  });
  it("says nothing without an end (radio)", () => {
    expect(at("playing", { ...song, media_duration: undefined })).toBe(null);
    expect(at("playing", { media_duration: 200 })).toBe(null);
  });
  it("writes the time", () => expect([0, 65, 3661].map(clockText)).toEqual(["0:00", "1:05", "1:01:01"]));
  it("offers only what the player can do", () => {
    expect(playerCan({ attributes: { supported_features: 32768 } }).shuffle).toBe(false); // can, but does not say if it is on
    expect(playerCan({ attributes: { supported_features: 32768 | 2, shuffle: false } })).toMatchObject({ shuffle: true, seek: true, next: false });
  });
});

describe("more than one in the bar", () => {
  const all = ["a", "b", "c"].map((id) => ({ e: { entity_id: id } }));
  const ids = (list) => list.map((x) => x.e.entity_id).join("");
  it("puts the chosen one in front and keeps the order of the rest", () => {
    expect([ids(withFront(all, "b")), ids(withFront(all, null)), ids(withFront(all, "gone")), ids(withFront([], "a"))]).toEqual(["bac", "abc", "abc", ""]);
  });
  it("goes round when you swipe", () => {
    expect([turnTo(all, "a", 1), turnTo(all, "c", 1), turnTo(all, "a", -1), turnTo(all, "gone", 1), turnTo([], "a", 1)]).toEqual(["b", "a", "c", "b", undefined]);
  });
});
