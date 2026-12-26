import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CATALOG, iconName } from "../src/icons/catalog.js";
import { ICONS, entityIcon, iconById } from "../src/icons/index.js";
import { PathIcon, loadIcons } from "../src/icons/library.jsx";
import { OWN, searchIcons, suggestIcons } from "../src/icons/search.js";

const data = await loadIcons();
const ids = CATALOG.flatMap((g) => g.items.map((i) => i.id));
const entity = (entity_id, friendly_name, more = {}) => ({ entity_id, state: "on", attributes: { friendly_name, ...more } });

describe("the groups", () => {
  it("hold every icon once, and every icon exists", () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of [...ids, ...CATALOG.map((g) => g.icon)]) expect(id.startsWith("ph:") ? data[id.slice(3)] : iconById(id), id).toBeTruthy();
  });
  it("still hold every icon that could be chosen before", () => {
    expect(ICONS.map((i) => i.id).filter((id) => !ids.includes(id))).toEqual([]);
  });
  it("do not offer the same drawing twice", () => {
    for (const [own, name] of Object.entries(OWN)) {
      expect(iconById(own), own).toBeTruthy();
      expect(data[name], name).toBeTruthy();
      expect(ids).not.toContain(`ph:${name}`);
    }
  });
});

describe("the big set", () => {
  it("has a regular and a filled drawing of every icon", () => {
    expect(Object.keys(data).length).toBeGreaterThan(1500);
    for (const [name, [regular, filled]] of Object.entries(data)) expect(regular.length && filled.length, name).toBeTruthy();
    expect(renderToStaticMarkup(<PathIcon paths={[["M1"], ["M2"]]} weight="fill" />)).toContain('d="M2"');
    expect(renderToStaticMarkup(<PathIcon paths={[["M1"], ["M2"]]} weight="bold" />)).toContain('d="M1"');
  });
  it("gives the same component every time, and stays empty until its drawing is there", () => {
    const Icon = iconById("ph:oven");
    expect(iconById("ph:oven")).toBe(Icon);
    expect(entityIcon("switch.a", undefined, "ph:oven")).toBe(Icon);
    expect(renderToStaticMarkup(<Icon size={20} />)).not.toContain("<path");
  });
  it("falls back to the automatic icon for an id that does not exist", () => {
    expect(iconById("gone")).toBeUndefined();
    expect(entityIcon("fan.a", undefined, "gone")).toBe(iconById("fan"));
  });
});

describe("searching", () => {
  const find = (q, d = data) => searchIcons(q, d).map((i) => i.id);
  it("finds by Dutch name and words, with or without accents", () => {
    expect(find("afzuiging")).toEqual(expect.arrayContaining(["fan", "wind"]));
    for (const [word, id] of [["vaatwasser", "dishwasher"], ["koelkast", "fridge"], ["airco", "airco"], ["droger", "dryer"], ["stofzuiger", "vacuum-cleaner"]]) expect(find(word, null)[0], word).toBe(id);
    expect(find("scene")[0]).toBe("star");
    expect(find("spotify")[0]).toBe("ph:spotify-logo");
  });
  it("puts names that start with your word first", () => {
    expect(find("lamp")[0]).toBe("lamp");
  });
  it("finds the rest by its English name, never the same icon twice", () => {
    expect(ids).not.toContain("ph:acorn");
    expect(find("acorn")).toEqual(["ph:acorn"]);
    expect(find("washing machine")).not.toContain("ph:washing-machine");
    expect(find("acorn", null)).toEqual([]);
    expect(find("  ")).toEqual([]);
  });
});

it("suggests by name first, then by kind of device", () => {
  expect(suggestIcons(entity("fan.a", "Afzuiging")).slice(0, 3).sort()).toEqual(["fan", "hood", "wind"]);
  expect(suggestIcons(entity("switch.a", "Koffiezetapparaat"))[0]).toMatch(/coffee/);
  expect(suggestIcons(entity("sensor.a", "Meting", { device_class: "humidity" }))).toContain("ph:drop-half");
  expect(suggestIcons(undefined, "Overkapping").length).toBeGreaterThan(0);
  expect(suggestIcons(entity("switch.a", "Xyz")).length).toBeGreaterThan(2);
});

it("has a name for every icon", () => {
  expect([iconName("house"), iconName("ph:oven"), iconName("ph:acorn"), iconName(undefined)]).toEqual(["Huis", "Oven", "Acorn", null]);
});
