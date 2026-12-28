// The music library: with which player you choose, and what Home Assistant gives for it.
import { describe, expect, it, vi } from "vitest";
import { NO_MUSIC, canSearch, defaultMusicPlayer, isLocalCover, itemOf, libraryOf, musicPlayerOf, musicPlayers, openMusic, playMusic, searchMusic, stepOf, twinOf, waysToPlay } from "../src/hass/music.js";

const BROWSES = 131072 | 512;
const player = (name, { platform = "sonos", device = name, features = BROWSES, ...attributes } = {}, state = "idle") => ({ entity_id: `media_player.${name}`, state, attributes: { friendly_name: name, supported_features: features, ...attributes }, platform, device });
const home = (list, devices = {}, more = {}) => ({
  states: Object.fromEntries(list.map((e) => [e.entity_id, e])), devices,
  entities: Object.fromEntries(list.map((e) => [e.entity_id, { entity_id: e.entity_id, platform: e.platform, device_id: e.device }])), ...more,
});
const mass = { platform: "music_assistant", features: BROWSES | 4194304 | 2097152 };
const id = (e) => e?.entity_id.split(".")[1] ?? null;

describe("which player you choose music with", () => {
  const sonos = player("sonos", { device: "s" }), box = player("box", { ...mass, device: "m" }), other = player("other", { ...mass, device: "o" });
  it("finds the same speaker in Music Assistant by what the device calls itself", () => {
    const devices = { s: { name: "Woonkamer", identifiers: [["sonos", "RINCON_AABBCCDDEEFF01400"]], connections: [["mac", "aa:bb:cc:dd:ee:ff"]] }, m: { name: "Anders", identifiers: [["music_assistant", "RINCON_AABBCCDDEEFF01400"]] }, o: { name: "Woonkamer", identifiers: [["music_assistant", "xyz"]] } };
    expect(id(twinOf(home([sonos, box, other], devices), sonos))).toBe("box");
    devices.m.identifiers = [["music_assistant", "up_aabbccddeeff"]]; // only the hardware address in it
    expect(id(twinOf(home([sonos, box, other], devices), sonos))).toBe("box");
  });
  it("otherwise by name, but only when there is one with that name", () => {
    const devices = { s: { name: "Woonkamer" }, m: { name: "Woonkamer" }, o: { name: "Keuken" } };
    expect(id(twinOf(home([sonos, box, other], devices), sonos))).toBe("box");
    devices.o.name = "Woonkamer";
    expect(twinOf(home([sonos, box, other], devices), sonos)).toBe(null);
  });
  it("follows what you chose, and falls back on the player itself", () => {
    const hass = home([sonos, box, other], { s: { name: "Woonkamer" }, m: { name: "Woonkamer" }, o: { name: "Keuken" } });
    expect(id(musicPlayerOf(hass, sonos))).toBe("box");
    expect(id(musicPlayerOf(hass, sonos, { music: "media_player.other" }))).toBe("other");
    expect(musicPlayerOf(hass, sonos, { music: NO_MUSIC })).toBe(null);
    expect(id(musicPlayerOf(hass, sonos, { music: "media_player.gone" }))).toBe("box");
    expect(id(musicPlayerOf(home([sonos]), sonos))).toBe("sonos");
    expect(musicPlayerOf(home([player("a", { features: 0 })]), player("a", { features: 0 }))).toBe(null);
    const tv = player("apple_tv", { friendly_name: "Apple TV" }); // shows its apps when you browse
    expect(musicPlayerOf(home([tv]), tv)).toBe(null);
  });
  it("lists every speaker once, and starts with what plays", () => {
    const devices = { s: { name: "Woonkamer" }, m: { name: "Woonkamer" }, o: { name: "Keuken" } };
    expect(musicPlayers(home([sonos, box, other], devices)).map(id)).toEqual(["box", "other"]);
    expect(id(defaultMusicPlayer(home([box, { ...other, state: "playing" }], devices)))).toBe("other");
    expect(id(defaultMusicPlayer(home([{ ...box, state: "unavailable" }, other], devices)))).toBe("other");
    const together = { ...mass, group_members: ["media_player.other", "media_player.box"] };
    expect(id(defaultMusicPlayer(home([player("box", { ...together, device: "m" }, "playing"), player("other", { ...together, device: "o" }, "playing")], devices)))).toBe("other"); // the one that leads
    expect(defaultMusicPlayer(home([]))).toBe(null);
  });
});

describe("what there is", () => {
  const box = player("box", mass), plain = player("plain");
  const answer = (reply) => vi.fn(async (m) => (m.type === "config/entity_registry/get" ? { config_entry_id: "entry" } : reply));
  const song = { uri: "library://track/1", media_type: "track", name: "Eb", version: "Live", image: null, artists: [{ name: "A" }, { name: "B" }], album: { image: "http://x/imageproxy/1" } };
  it("gets a piece of the library", async () => {
    const callWS = answer({ response: { items: [song] } });
    const [x] = await libraryOf(home([box], {}, { callWS }), box, "track", { offset: 50, search: "e" });
    expect(x).toMatchObject({ id: "library://track/1", title: "Eb (Live)", artist: "A, B", image: "http://x/imageproxy/1", canPlay: true, canOpen: false });
    expect(callWS.mock.calls.at(-1)[0]).toMatchObject({ type: "call_service", service: "get_library", return_response: true, service_data: { config_entry_id: "entry", media_type: "track", offset: 50, search: "e" } });
  });
  it("searches per kind, or in one list with another player", async () => {
    const r = await searchMusic(home([box], {}, { callWS: answer({ response: { tracks: [song], albums: [] } }) }), box, "eb");
    expect(r.map((g) => [g.kind, g.items.length])).toEqual([["track", 1]]);
    const other = await searchMusic(home([plain], {}, { callWS: answer({ result: [{ title: "A - B", media_class: "track", media_content_id: "1", media_content_type: "track", can_play: true }] }) }), plain, "b");
    expect(other).toEqual([{ kind: null, items: [expect.objectContaining({ title: "A - B", artist: "" })] }]); // only Music Assistant writes it that way
    expect(canSearch(home([plain]), plain)).toBe(false);
  });
  it("opens an album, and leaves out sources without sound", async () => {
    const child = (title, media_class, media_content_id, extra) => ({ title, media_class, media_content_id, media_content_type: "x", ...extra });
    const callWS = answer({ title: "T", media_class: "directory", children: [child("Albums", "directory", "albums"), child("Camera", "app", "media-source://camera"), child("Radio", "app", "media-source://radio_browser", { can_expand: true }), child("Band - Lied - deel 2", "track", "1", { thumbnail: "/api/brands/x" })] });
    const root = await openMusic(home([box], {}, { callWS }), box);
    expect(root.items.map((x) => [x.title, x.artist, x.image])).toEqual([["Radio", "", null], ["Lied - deel 2", "Band", null]]);
  });
  it("keeps an item in the address, whatever its name", () => {
    const item = { id: "library://album/ñ/1", type: "music", title: "Über & 50% / 日本", artist: "", kind: "album", canPlay: true };
    expect(stepOf(item)).toMatch(/^~[\w-]+$/);
    expect(itemOf(stepOf(item))).toEqual({ ...item, canOpen: true });
    expect(itemOf("~broken!")).toBe(null);
  });
  it("knows the covers that only work at home", () => {
    expect(["http://192.0.2.2:8095/imageproxy/abc?size=0", "http://192.0.2.2:8095/imageproxy?path=x", "https://example.com/a.jpg", "/api/media_player_proxy/x", null].map(isLocalCover)).toEqual([true, true, false, false, false]);
  });
});

describe("playing", () => {
  const box = player("box", mass), plain = player("plain", { features: BROWSES | 2097152 | 32768 });
  const album = { id: "library://album/1", type: "music" }, song = { id: "library://track/2", type: "music" };
  const run = async (e, services, ...args) => {
    const callService = vi.fn(async () => {});
    await playMusic(home([e], {}, { callService, services: { music_assistant: { play_media: { fields: services } } } }), e, ...args);
    return callService.mock.calls.map(([domain, service, data]) => [`${domain}.${service}`, data]);
  };
  it("starts an album at the song you tapped, if this version can", async () => {
    expect(await run(box, { start_item: {} }, album, { from: song })).toEqual([["music_assistant.play_media", { entity_id: "media_player.box", media_id: album.id, enqueue: "replace", start_item: song.id }]]);
    expect((await run(box, {}, album, { from: song }))[0][1].media_id).toBe(song.id);
    expect((await run(box, {}, song, { how: "radio" }))[0][1]).toMatchObject({ radio_mode: true, enqueue: "replace" });
    expect((await run(box, {}, song, { how: "next" }))[0][1]).toMatchObject({ enqueue: "next" });
  });
  it("uses the actions of Home Assistant itself for another player", async () => {
    expect(await run(plain, {}, album, { shuffle: true })).toEqual([
      ["media_player.shuffle_set", { entity_id: "media_player.plain", shuffle: true }],
      ["media_player.play_media", { entity_id: "media_player.plain", media_content_id: album.id, media_content_type: "music", enqueue: "replace" }],
    ]);
    expect(waysToPlay(home([player("x")]), player("x")).map(([how]) => how)).toEqual(["play"]);
  });
});
