import { beforeEach, describe, expect, it, vi } from "vitest";
import { allSettings, saveAll } from "../src/settings/store.js";
import { exportSettings, readLayout } from "../src/settings/backup.js";
import { BACKUPS_KEY, MAX_AUTOMATIC, keep, keepDaily, putBack, removeBackup, summary, trim, whenText } from "../src/settings/backups.js";
import { loadSettings } from "./loaded.js";

const layout = (name) => ({ format: 2, views: [{ id: "a", name, tabs: [{ id: "t", name: "Thuis", groups: [{ id: "g", tiles: [{ id: "h", heading: "Licht" }, { id: "x", entity: "light.demo" }] }] }] }] });
// A Home Assistant that really stores. refuse: a key that cannot be written.
const home = (list = []) => {
  const stored = { [BACKUPS_KEY]: { list } };
  const hass = {
    refuse: null, list: () => stored[BACKUPS_KEY].list, layout: () => stored.calm_dashboard,
    callWS: vi.fn(async ({ type, key, value }) => {
      if (type === "frontend/get_system_data") return structuredClone({ value: stored[key] ?? null });
      if (hass.refuse === key) throw new Error("refused");
      stored[key] = structuredClone(value);
    }),
  };
  return hass;
};
const kinds = (hass) => hass.list().map((b) => b.kind);
const rename = (hass, name) => saveAll(hass, (all) => ({ ...all, views: all.views.map((v) => ({ ...v, name })) }));
let day = 0;
const nextDay = () => new Date(2027, 0, ++day, 12); // every test a day of its own: "once a day" is remembered

beforeEach(() => void loadSettings(layout("Oud")));

describe("the copy of the day", () => {
  it("is made before the first change, with how it was, and once", async () => {
    vi.useFakeTimers({ now: nextDay(), toFake: ["Date"] });
    const hass = home();
    await rename(hass, "Nieuw");
    await rename(hass, "Nieuwer");
    await keepDaily(hass, allSettings());
    vi.useRealTimers();
    await vi.waitFor(() => expect(kinds(hass)).toEqual(["day"]));
    expect(hass.list()[0].data.views[0].name).toBe("Oud");
  });
  it("is not made again when another device already did", async () => {
    const now = nextDay();
    const hass = home([{ id: "1", at: now.toISOString(), kind: "day", data: layout("Vroeger") }]);
    await keepDaily(hass, allSettings(), now);
    expect(hass.list()).toHaveLength(1);
  });
  it("is not made without a layout, or when nothing changed since the newest copy", async () => {
    const hass = home();
    await keepDaily(hass, { format: 2, views: [{ id: "a", name: "A", tabs: null }], assign: {}, start: {} }, nextDay());
    expect(hass.list()).toEqual([]);
    await keep(hass);
    await keepDaily(hass, allSettings(), nextDay());
    expect(kinds(hass)).toEqual(["self"]);
  });
  it("never stops the change itself, and is tried again", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const now = nextDay();
    vi.useFakeTimers({ now, toFake: ["Date"] });
    const hass = home();
    hass.refuse = BACKUPS_KEY;
    expect(await rename(hass, "Nieuw")).toBe(true);
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    hass.refuse = null;
    await keepDaily(hass, allSettings(), now);
    expect(kinds(hass)).toEqual(["day"]);
    vi.useRealTimers();
    warn.mockRestore();
  });
});

describe("your own copies", () => {
  it("does not lose one of two at the same time, and removes one", async () => {
    const hass = home();
    await Promise.all([keep(hass), keep(hass)]);
    expect(hass.list()).toHaveLength(2);
    await removeBackup(hass, hass.list()[0].id);
    expect(hass.list()).toHaveLength(1);
  });
  it("keeps the last automatic ones and all of your own", () => {
    const list = Array.from({ length: 30 }, (_, i) => ({ id: String(i), kind: i % 2 ? "self" : "day" }));
    const left = trim(list);
    expect(left.filter((b) => b.kind === "self")).toHaveLength(15);
    expect(left.filter((b) => b.kind === "day").map((b) => b.id)).toEqual(Array.from({ length: MAX_AUTOMATIC }, (_, i) => String(i * 2)));
  });
  it("refuses more than Home Assistant can receive", async () => {
    const hass = home([{ id: "big", at: "2026-12-27T00:00:00Z", kind: "self", data: { views: [{ id: "a", name: "x".repeat(3 * 1024 * 1024) }] } }]);
    await expect(keep(hass)).rejects.toThrow("te veel back-ups");
    expect(hass.list()).toHaveLength(1);
  });
  it("ignores damaged ones", async () => {
    const hass = home([null, { id: 1 }, { id: "a", at: "x", data: { views: [] } }, { id: "b", at: "2026-12-27T00:00:00Z", data: {} }]);
    await keep(hass);
    expect(hass.list()).toHaveLength(1);
  });
});

describe("putting back", () => {
  it("keeps what there is first", async () => {
    const hass = home();
    expect(await putBack(hass, layout("Terug"))).toBe(true);
    expect(allSettings().views[0].name).toBe("Terug");
    expect(hass.layout().views[0].name).toBe("Terug");
    expect([hass.list()[0].kind, hass.list()[0].data.views[0].name]).toEqual(["restore", "Oud"]);
  });
  it("changes nothing if that fails", async () => {
    const hass = home();
    hass.refuse = BACKUPS_KEY;
    await expect(putBack(hass, layout("Terug"))).rejects.toThrow("refused");
    expect(allSettings().views[0].name).toBe("Oud");
  });
});

describe("texts", () => {
  it("says what is in it, titles are not tiles", () => {
    expect(summary(layout("A"))).toBe("1 tabblad, 1 tegel");
    expect(summary({ views: [...layout("A").views, { id: "b", name: "B", tabs: null }] })).toBe("2 weergaven, 1 tabblad, 1 tegel");
  });
  it("says when", () => {
    const now = new Date(2027, 0, 1, 0, 30);
    expect(whenText(new Date(2027, 0, 1, 0, 5), now)).toBe("Vandaag 00:05");
    expect(whenText(new Date(2026, 11, 31, 21, 14), now)).toBe("Gisteren 21:14");
    expect(whenText(new Date(2026, 11, 23, 19, 40), now)).toBe("23 december 2026 19:40");
  });
  it("only accepts a text with a layout", () => {
    expect(readLayout(exportSettings())).toBeTruthy();
    for (const text of ["", "x", "null", "{}", '{"views":[]}']) expect(readLayout(text)).toBe(null);
  });
});
