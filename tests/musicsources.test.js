// Which music service something comes from, and only seeing one of them.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { libraryOf, openMusic, searchMusic, stepOf, itemOf } from "../src/hass/music.js";
import { sourceName, sourceNames, sourcesOf, validSource } from "../src/hass/musicSources.js";
import { queueOf, startedFrom } from "../src/hass/playerExtras.js";

const APPLE = "apple_music--a", SPOTIFY = "spotify--b";
const LIST = [{ id: SPOTIFY, name: "Spotify" }, { id: APPLE, name: "Apple Music" }];
let n = 0;
let box;
beforeEach(() => void (box = { entity_id: `media_player.box${n++}`, state: "idle", attributes: {} }));
const home = (answers) => ({
  connection: {}, states: { [box.entity_id]: box }, entities: { [box.entity_id]: { platform: "music_assistant" } },
  callWS: vi.fn(async (m) => (m.type === "config/entity_registry/get" ? { config_entry_id: "entry" } : answers(m))),
});
const album = { uri: "library://album/1", media_type: "album", name: "Eb", version: "", image: null, artists: [], sources: [APPLE] };
const asked = (hass) => hass.callWS.mock.calls.map(([m]) => m).filter((m) => m.type === "rura_dash/music_library" && m.get !== "sources");

describe("the services", () => {
  it("are asked once, in order of name", async () => {
    const hass = home(() => LIST);
    expect((await sourcesOf(hass, box.entity_id)).map((s) => s.name)).toEqual(["Apple Music", "Spotify"]);
    await sourcesOf(hass, box.entity_id);
    expect(hass.callWS.mock.calls.filter(([m]) => m.get === "sources")).toHaveLength(1);
  });
  it("have a name, also one that this account may not see", () => {
    expect(sourceName(SPOTIFY, LIST)).toBe("Spotify");
    expect(sourceName("apple_music--x", [])).toBe("Apple Music");
    expect(sourceNames({ sources: [APPLE, SPOTIFY] }, LIST)).toBe("Spotify + Apple Music");
    expect(sourceNames({ sources: [APPLE] }, LIST.slice(1))).toBe(""); // only one: nothing to tell apart
    expect(sourceNames({ sources: [APPLE, SPOTIFY] }, [LIST[0], { id: "files--c", name: "Files" }])).toBe("Spotify"); // the other is not of this account
    expect(sourceNames({}, null)).toBe("");
  });
  it("one that is gone is not chosen any more", () => {
    expect([validSource(APPLE, LIST), validSource("old", LIST), validSource(APPLE, null), validSource(null, LIST)]).toEqual([APPLE, null, null, null]);
  });
});

describe("the library", () => {
  it("only of the service you chose, with where it is from", async () => {
    const hass = home((m) => (m.get === "sources" ? LIST : m.get === "search" ? { albums: [album] } : [album]));
    expect((await libraryOf(hass, box, "album", { source: APPLE }))[0]).toMatchObject({ title: "Eb", sources: [APPLE] });
    expect((await searchMusic(hass, box, "eb", null, SPOTIFY))[0].items[0].sources).toEqual([APPLE]);
    expect((await openMusic(hass, box, { id: "library://artist/3", kind: "artist", title: "A" }, SPOTIFY)).items).toEqual([]);
    expect(asked(hass).map((m) => [m.get, m.args.source ?? m.args.uri])).toEqual([["library", APPLE], ["search", SPOTIFY], ["artist", "library://artist/3"]]);
  });
  it("works as before when our integration cannot say it", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const hass = home((m) => { if (m.type === "rura_dash/music_library") throw { code: "unknown_command" }; return { response: { items: [{ ...album, sources: undefined }] } }; });
    const [x] = await libraryOf(hass, box, "album");
    expect(x.sources).toBe(undefined);
    expect(hass.callWS.mock.calls.at(-1)[0]).toMatchObject({ type: "call_service", service: "get_library" });
  });
  it("keeps the service in the address of an item, and reads older addresses", () => {
    const item = { id: "a", type: "music", title: "Eb", artist: "", kind: "album", canPlay: true };
    expect(itemOf(stepOf({ ...item, sources: [APPLE] })).sources).toEqual([APPLE]);
    expect(itemOf(stepOf(item)).sources).toBe(undefined);
  });
});

describe("what plays", () => {
  const queue = (provider) => ({ response: { [box.entity_id]: { items: 1, current_index: 0, current_item: { media_item: { name: "Eb" }, ...(provider && { stream_details: { provider } }) } } } });
  it("says which service it really comes from", async () => {
    const hass = { ...home(() => queue(APPLE)), services: { music_assistant: { get_queue: { fields: {} } } } };
    expect((await queueOf(hass, box)).via).toBe(APPLE);
    expect(await startedFrom(hass, box, { wait: 0 })).toBe(APPLE);
  });
  it("does not guess when it is not said", async () => expect(await startedFrom(home(() => queue(null)), box, { wait: 0, tries: 2 })).toBe(null));
});
