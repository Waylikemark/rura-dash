// The queue, speakers that play along, the sleep timer and favorites: of which player they are, and what Home Assistant gets.
import { describe, expect, it, vi } from "vitest";
import { canChangeQueue, changeQueue, favoriteButtonOf, favoriteOf, hasQueue, hostOf, joinSpeaker, leaderCanLeave, queueOf, setFavorite, setTimer, speakersOf, targetsOf, timerOf, timerPlayerOf } from "../src/hass/playerExtras.js";

const GROUPING = 524288;
const player = (name, platform, state = "idle", attributes = {}) => ({ entity_id: `media_player.${name}`, platform, device: `${platform}_${name}`, state, attributes: { friendly_name: name, supported_features: GROUPING | 4, ...attributes } });
const SERVICES = {
  music_assistant: { get_queue: { fields: { limit: {} } }, play_queue_item: {}, remove_queue_item: {}, transfer_queue: {}, set_sleep_timer: { fields: { mode: {} } }, clear_sleep_timer: {} },
  sonos: { get_queue: {}, play_queue: {}, remove_from_queue: {}, set_sleep_timer: {}, clear_sleep_timer: {} },
};
const home = (list, { extra = [], answers, services = SERVICES } = {}) => ({
  states: Object.fromEntries([...list, ...extra].map((e) => [e.entity_id, e])), services,
  devices: Object.fromEntries(list.map((e) => [e.device, { name: e.attributes.friendly_name }])),
  entities: Object.fromEntries([...list, ...extra].map((e) => [e.entity_id, { entity_id: e.entity_id, platform: e.platform, device_id: e.device, translation_key: e.key }])),
  callService: vi.fn(async () => {}), callWS: vi.fn(async (msg) => ({ response: answers(msg) })),
});
const ids = (list) => list.map((x) => (x.e ?? x).entity_id.split(".")[1]);

describe("the player the music comes from", () => {
  const pair = (sonos, mass) => [player("kitchen", "sonos", ...sonos), { ...player("kitchen_2", "music_assistant", ...mass), attributes: { ...player("kitchen", "x", ...mass).attributes } }];
  it("is Music Assistant when it plays there, and Sonos when the Sonos app does", () => {
    let [s, m] = pair(["playing"], ["playing", { active_queue: "q" }]);
    expect(hostOf(home([s, m]), s)).toBe(m);
    expect(hostOf(home([s, m]), m)).toBe(m);
    [s, m] = pair(["playing"], ["playing", { active_queue: null }]);
    expect(hostOf(home([s, m]), s)).toBe(s);
    expect(hostOf(home([s, m]), m)).toBe(s);
    [s, m] = pair(["playing"], ["idle", { active_queue: "old" }]);
    expect(hostOf(home([s, m]), s)).toBe(s);
  });
  it("is the box itself while an app plays on it", () => {
    const pairOf = (mass) => [player("tv", "apple_tv", "playing"), player("tv_2", "music_assistant", mass.state, { friendly_name: "tv", active_queue: mass.queue })];
    for (const mass of [{ state: "idle", queue: "q" }, { state: "playing", queue: null }]) {
      const [box, m] = pairOf(mass);
      expect(hostOf(home([box, m]), box)).toBe(box);
    }
    const [box, m] = pairOf({ state: "playing", queue: "q" });
    expect(hostOf(home([box, m]), box)).toBe(m);
  });
  it("is the player itself without a twin", () => {
    const s = player("kitchen", "sonos"), c = player("cast", "cast");
    expect(hostOf(home([s, c]), s)).toBe(s);
    expect(hostOf(home([s, c]), c)).toBe(c);
    expect(hasQueue(home([c]), c)).toBe(false);
    expect(timerPlayerOf(home([c]), c)).toBe(null);
  });
});

describe("the queue", () => {
  const songs = ["a", "b", "c", "d"].map((x) => ({ media_title: x, media_artist: "z", media_content_id: `id-${x}` }));
  const sonos = player("s", "sonos", "playing", { queue_position: 2, queue_size: 4, media_title: "b" });
  it("of Sonos starts after the song that plays, and jumps to the right place", async () => {
    const hass = home([sonos], { answers: () => ({ "media_player.s": songs }) });
    const q = await queueOf(hass, sonos);
    expect(q.items.map((x) => x.title)).toEqual(["c", "d"]);
    expect(q).toMatchObject({ total: 2, loose: false, now: null });
    await changeQueue(hass, sonos, q, q.items[0], "play");
    expect(hass.callService).toHaveBeenCalledWith("sonos", "play_queue", { entity_id: "media_player.s", queue_position: 2 });
  });
  it("of Sonos is not what comes next while the radio plays", async () => {
    const radio = player("s", "sonos", "playing", { queue_position: 1, queue_size: 1, media_title: "Radio" });
    const q = await queueOf(home([radio], { answers: () => ({ "media_player.s": songs }) }), radio);
    expect(q).toMatchObject({ total: 4, loose: true });
    expect(q.items[0]).toMatchObject({ title: "a", index: 0 });
  });
  it("of Sonos does nothing when something else is at that place by now", async () => {
    let list = songs;
    const hass = home([sonos], { answers: () => ({ "media_player.s": list }) });
    const q = await queueOf(hass, sonos);
    list = songs.slice(1);
    await expect(changeQueue(hass, sonos, q, q.items[0], "remove")).rejects.toThrow();
    expect(hass.callService).not.toHaveBeenCalled();
  });
  const mass = player("m", "music_assistant", "playing", { active_queue: "q" });
  const item = (n) => ({ queue_item_id: n, name: n, duration: 100, media_item: { name: n, artists: [{ name: "z" }]} });
  it("of Music Assistant asks for what comes after, and is that of the one that leads", async () => {
    const member = player("n", "music_assistant", "playing", { active_queue: "q", group_members: ["media_player.m", "media_player.n"] });
    const answers = ({ service_data: d }) => ({ "media_player.m": { items: 3, current_index: 0, current_item: item("a"), next_item: item("b"), ...(d.limit && { queue_items: ["a", "b", "c"].map(item).slice(d.offset) }) } });
    const hass = home([mass, member], { answers });
    const q = await queueOf(hass, member);
    expect(q.items.map((x) => x.title)).toEqual(["b", "c"]);
    expect(q).toMatchObject({ total: 2, now: { name: "a" } });
    await changeQueue(hass, member, q, q.items[1], "remove");
    expect(hass.callService).toHaveBeenCalledWith("music_assistant", "remove_queue_item", { entity_id: "media_player.m", queue_item_id: "c" });
  });
  it("is changed through our own integration, also with a Home Assistant that cannot do it", async () => {
    const hass = home([mass], { services: { music_assistant: { get_queue: { fields: { limit: {} } } } } });
    const own = vi.fn(async () => ({ locked: false }));
    hass.callWS = vi.fn(async (msg) => (msg.type === "config/entity_registry/get" ? { config_entry_id: "ma" } : own(msg)));
    const data = { queue: "q1" };
    expect(canChangeQueue(hass, mass, data)).toEqual({ play: true, remove: true, move: true });
    expect(canChangeQueue(hass, mass, undefined)).toEqual({ play: false, remove: false, move: false });
    await changeQueue(hass, mass, data, { key: "c" }, "move", { key: "a" });
    expect(own.mock.calls[0][0]).toMatchObject({ get: "change_queue", args: { queue: "q1", how: "move", item: "c", after: "a" } });
    own.mockResolvedValue({ locked: true });
    await expect(changeQueue(hass, mass, data, { key: "c" }, "remove")).rejects.toMatchObject({ locked: true });
    own.mockRejectedValue(new Error("no"));
    await expect(changeQueue(hass, mass, data, { key: "c" }, "move")).rejects.toThrow("no");
    expect(hass.callService).not.toHaveBeenCalled();
  });
  it("of Sonos itself: songs can go, but not move", () => {
    expect(canChangeQueue(home([sonos]), sonos, {})).toEqual({ play: true, remove: true, move: false });
  });
  it("of an older Home Assistant only has the next song", async () => {
    const hass = home([mass], { services: { music_assistant: { get_queue: { fields: {} } } }, answers: () => ({ "media_player.m": { items: 9, current_index: 0, next_item: item("b") } }) });
    expect((await queueOf(hass, mass)).items.map((x) => x.title)).toEqual(["b"]);
    expect(hass.callWS).toHaveBeenCalledTimes(1);
  });
});

describe("the covers of the queue", () => {
  const mass = player("m", "music_assistant", "playing", { active_queue: "q" });
  const item = (n, image) => ({ queue_item_id: n, name: n, duration: 100, media_item: { name: n, image } });
  const setup = (names, covers) => {
    const list = names.map((n, i) => item(n, i < 2 ? `ha/${n}` : null));
    const hass = home([mass], { answers: ({ service_data: d }) => ({ "media_player.m": { queue_id: "q1", items: list.length, current_index: 0, current_item: list[0], next_item: list[1], ...(d.limit && { queue_items: list.slice(d.offset) }) } }) });
    const old = hass.callWS;
    hass.callWS = vi.fn((msg) => (msg.type === "rura_dash/music_library" ? covers(msg) : msg.type === "config/entity_registry/get" ? Promise.resolve({ config_entry_id: "ma" }) : old(msg)));
    return hass;
  };
  const asked = (hass) => hass.callWS.mock.calls.filter(([m]) => m.type === "rura_dash/music_library");
  it("come from our own integration when Home Assistant leaves them out, and are asked for once", async () => {
    const hass = setup(["c0", "c1", "c2", "c3"], () => Promise.resolve({ c1: "own/c1", c2: "own/c2", c3: null }));
    for (let i = 0; i < 2; i++) expect((await queueOf(hass, mass)).items.map((x) => x.image)).toEqual(["ha/c1", "own/c2", null]);
    expect(asked(hass)).toHaveLength(1);
    expect(asked(hass)[0][0]).toMatchObject({ get: "covers", args: { queue: "q1", limit: 3, offset: 1 } });
  });
  it("can fail without taking the queue along", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const hass = setup(["d0", "d1", "d2"], () => Promise.reject(new Error("no")));
    expect((await queueOf(hass, mass)).items.map((x) => [x.title, x.image])).toEqual([["d1", "ha/d1"], ["d2", null]]);
  });
});

describe("speakers", () => {
  const group = { group_members: ["media_player.a", "media_player.b"] };
  const list = [player("a", "sonos", "playing", group), player("b", "sonos", "playing", group), player("c", "sonos"), player("d", "music_assistant"), player("e", "sonos", "unavailable")];
  it("shows the ones of the same integration, the one that leads first", () => {
    const rows = speakersOf(home(list), list[1]);
    expect(ids(rows)).toEqual(["a", "b", "c"]);
    expect(rows.map((x) => x.joined)).toEqual([true, true, false]);
  });
  it("adds to the group without losing who is in it", async () => {
    const hass = home(list);
    await joinSpeaker(hass, list[1], list[2]);
    expect(hass.callService).toHaveBeenCalledWith("media_player", "join", { entity_id: "media_player.a", group_members: ["media_player.b", "media_player.c"] });
  });
  it("lets the one that leads go only with Sonos", () => {
    expect(leaderCanLeave(home(list), list[0])).toBe(true);
    expect(leaderCanLeave(home(list), list[2])).toBe(false);
    const m = player("m", "music_assistant", "playing", { group_members: ["media_player.m", "media_player.n"] });
    expect(leaderCanLeave(home([m]), m)).toBe(false);
  });
  it("moves music only with Music Assistant, and not to one that plays along", () => {
    const m = player("m", "music_assistant", "playing", { active_queue: "q", group_members: ["media_player.m", "media_player.n"] });
    const all = [m, player("n", "music_assistant"), player("o", "music_assistant"), player("tv", "music_assistant", "idle", { device_class: "tv" }), player("s", "sonos")];
    expect(ids(targetsOf(home(all), m))).toEqual(["o"]);
    expect(targetsOf(home(all), all[4])).toEqual([]);
  });
});

describe("the sleep timer and favorites", () => {
  const m = player("m", "music_assistant"), s = player("s", "sonos");
  it("speaks the language of each integration", async () => {
    const hass = home([m, s]);
    await setTimer(hass, m, 30);
    await setTimer(hass, s, 30);
    await setTimer(hass, m, "song");
    await setTimer(hass, s, null);
    expect(hass.callService.mock.calls).toEqual([
      ["music_assistant", "set_sleep_timer", { entity_id: "media_player.m", duration: { minutes: 30 } }],
      ["sonos", "set_sleep_timer", { entity_id: "media_player.s", sleep_time: 1800 }],
      ["music_assistant", "set_sleep_timer", { entity_id: "media_player.m", mode: "end_of_item" }],
      ["sonos", "clear_sleep_timer", { entity_id: "media_player.s" }],
    ]);
  });
  const sensor = (key, state) => ({ entity_id: `sensor.${key}`, key, platform: "music_assistant", device: m.device, state, attributes: {} });
  it("only says that a timer runs when Home Assistant does", () => {
    expect(timerOf(home([m, s]), s)).toBe(null);
    expect(timerOf(home([m, s]), m)).toBe(null); // the sensors are off
    expect(timerOf(home([m], { extra: [sensor("sleep_timer", "unknown")] }), m)).toMatchObject({ on: false });
    expect(timerOf(home([m], { extra: [sensor("sleep_timer", "unavailable")] }), m)).toBe(null);
    expect(timerOf(home([m], { extra: [sensor("sleep_timer", "2027-01-01T20:00:00+00:00")] }), m)).toMatchObject({ on: true, until: new Date("2027-01-01T20:00:00Z") });
    expect(timerOf(home([m], { extra: [sensor("sleep_timer", "unknown"), sensor("sleep_timer_mode", "end_of_item")] }), m)).toMatchObject({ on: true, until: null, mode: "end_of_item" });
    expect(timerOf(home([m], { extra: [sensor("sleep_timer", "unknown"), sensor("sleep_timer_mode", "unavailable")] }), m)).toBe(null);
  });
  it("leaves the timer to Sonos when Music Assistant has none yet", () => {
    const both = [player("kitchen", "sonos"), player("kitchen_2", "music_assistant", "playing", { friendly_name: "kitchen" })];
    expect(timerPlayerOf(home(both), both[1])).toBe(both[1]);
    const { set_sleep_timer: _none, ...older } = SERVICES.music_assistant;
    const hass = home(both, { services: { ...SERVICES, music_assistant: older } });
    expect(timerPlayerOf(hass, both[1])).toBe(both[0]);
    expect(timerPlayerOf(home([both[1]], { services: { music_assistant: older } }), both[1])).toBe(null);
  });
  const track = (uri, name, by, version = "") => ({ uri, name, version, media_type: "track", artists: [{ name: by }] });
  const withOwn = (hass, own) => {
    const ws = hass.callWS;
    hass.callWS = vi.fn(async (msg) => (msg.type === "config/entity_registry/get" ? { config_entry_id: "x" } : msg.type === "rura_dash/music_library" ? own(msg) : ws(msg)));
    return hass;
  };
  it("asks our own integration whether what plays is a favorite, and changes it there", async () => {
    let is = false;
    const own = vi.fn(async ({ get, args }) => {
      if (get !== "favorite") throw new Error("no");
      if (args.set != null) is = args.set;
      return { is, direct: true };
    });
    const hass = withOwn(home([m]), own);
    const data = { queue: "q", now: track("library://track/4", "Tide", "Lumen") };
    expect(await favoriteOf(hass, m, data)).toEqual({ is: false, direct: true });
    expect(await setFavorite(hass, m, {}, data, true, true)).toEqual({ is: true, direct: true });
    expect(await setFavorite(hass, m, {}, data, true, false)).toEqual({ is: false, direct: true });
    expect(own.mock.calls.at(-1)[0]).toMatchObject({ config_entry_id: "ma", args: { queue: "q", uri: "library://track/4", set: false } });
    expect(hass.callService).not.toHaveBeenCalled();
  });
  it("without it: asks the library, where another version of the song does not count", async () => {
    const hass = withOwn(home([m], { answers: () => ({ items: [track("library://track/4", "Tide", "Lumen")] }) }), async () => Promise.reject(new Error("unknown_command")));
    const is = async (now) => (await favoriteOf(hass, m, { queue: "q", now })).is;
    expect(await is(track("apple_music://track/9", "Tide", "Lumen"))).toBe(true);
    expect(await is(track("library://track/4", "Tide", "Other"))).toBe(true);
    expect(await is(track("apple_music://track/9", "Tide", "Other"))).toBe(false);
    expect(await is(track("apple_music://track/8", "Tide", "Lumen", "2023 Remaster"))).toBe(false);
  });
  it("an older server: the button adds, taking back is not possible", async () => {
    const hass = withOwn(home([m]), async () => ({ is: true, direct: false }));
    const data = { queue: "q", now: track("library://track/4", "Tide", "Lumen") };
    expect(await setFavorite(hass, m, { entity_id: "button.x" }, data, false, true)).toEqual({ is: true, direct: false });
    expect(hass.callService).toHaveBeenCalledWith("button", "press", { entity_id: "button.x" });
    await expect(setFavorite(hass, m, { entity_id: "button.x" }, data, false, false)).rejects.toThrow();
  });
  it("does not know which song the radio plays", async () => {
    expect(await favoriteOf(home([m]), m, { queue: "q", now: { media_type: "radio", uri: "r" } })).toEqual({ is: null, direct: false });
    expect(await favoriteOf(home([m]), m, undefined)).toEqual({ is: null, direct: false });
  });
  it("finds the favorite button of the same device", () => {
    const button = { entity_id: "button.x", key: "favorite_now_playing", platform: "music_assistant", device: m.device, state: "unknown", attributes: {} };
    expect(favoriteButtonOf(home([m], { extra: [button] }), m)).toBe(button);
    expect(favoriteButtonOf(home([m, s], { extra: [button] }), s)).toBe(null);
  });
});
