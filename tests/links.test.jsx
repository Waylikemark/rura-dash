import { beforeEach, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HassProvider } from "../src/hass/HassContext.jsx";
import Tile from "../src/components/Tile/Tile.jsx";
import { addLink, currentTabs, moveTile, tileEntities, tileName, updateTile } from "../src/settings/layout.js";
import { pagesOf, targetOf } from "../src/settings/links.js";
import { exportSettings, importSettings } from "../src/settings/backup.js";
import { save } from "../src/settings/store.js";
import { loadSettings } from "./loaded.js";

const panels = {
  "rura-dash": { url_path: "rura-dash", component_name: "custom", title: "Rura Dash", config: {} },
  energy: { url_path: "energy", component_name: "energy", title: "energy", config: null },
  lovelace: { url_path: "lovelace", component_name: "lovelace", title: "states", config: null },
  "dashboard-old": { url_path: "dashboard-old", component_name: "lovelace", title: "Zolder", config: { mode: "storage" }, require_admin: true },
  marketplace: { url_path: "marketplace", component_name: "marketplace", title: "marketplace", config: null, require_admin: true },
  _my_redirect: { url_path: "_my_redirect", component_name: "my", title: "my", config: null },
  hidden: { url_path: "hidden", component_name: "custom", title: null, config: {} },
};
const hass = { states: {}, panels, localize: (key) => ({ "panel.energy": "Energie" })[key], callWS: () => Promise.resolve() };
const tabs = [
  { id: "home", name: "Thuis", icon: "house", groups: [{ id: "g", name: "", tiles: [] }, { id: "h", name: "", tiles: [] }] },
  { id: "k", name: "Keuken", icon: "kitchen", groups: [] },
];
const render = (tile, h = hass) => renderToStaticMarkup(<HassProvider value={{ hass: h, route: { prefix: "/rura-dash", path: "" } }}><Tile tile={{ id: "x", ...tile }} /></HassProvider>);

await loadSettings();
beforeEach(() => save(hass, () => ({ tabs: structuredClone(tabs) })));

describe("where a shortcut goes", () => {
  it("lists the pages of Home Assistant, without this dashboard, helpers and pages without a name", () => {
    expect(pagesOf(hass, "rura-dash").map((p) => [p.link, p.name, p.adminOnly])).toEqual([["page:energy", "Energie", false], ["page:marketplace", "Marketplace", true], ["page:dashboard-old", "Zolder", true]]);
  });
  it("goes to a tab inside the dashboard and to a page outside it", () => {
    expect(targetOf(hass, tabs, "tab:k")).toMatchObject({ name: "Keuken", tab: true, path: "/tab/k" });
    expect(targetOf(hass, tabs, "page:energy")).toMatchObject({ name: "Energie", path: "/energy" });
    expect(targetOf(hass, tabs, "page:energy").tab).toBeUndefined();
  });
  it("says so when the destination is gone, instead of going somewhere else", () => {
    expect(targetOf(hass, tabs, "tab:gone")).toMatchObject({ problem: "Tabblad niet gevonden" });
    expect(targetOf(hass, tabs, "page:gone")).toMatchObject({ problem: "Pagina niet beschikbaar" });
    expect(targetOf(hass, tabs, "")).toMatchObject({ problem: "Geen bestemming" });
    for (const link of ["tab:gone", "page:gone", "", "nonsense"]) expect(targetOf(hass, tabs, link).path).toBeUndefined();
  });
});

describe("the tile", () => {
  it("takes the name of the destination, or your own", () => {
    expect(render({ link: "tab:k" })).toContain("Keuken");
    expect(render({ link: "tab:k", name: "Koken" })).toContain("Koken");
    expect(render({ link: "tab:k" })).toContain("link-arrow");
  });
  it("cannot be tapped without a destination", () => {
    const html = render({ link: "tab:gone" });
    expect(html).toContain("Tabblad niet gevonden");
    expect(html).toContain("disabled");
    expect(html).not.toContain("link-arrow");
  });
});

describe("in the layout", () => {
  it("is added empty, can be changed and moved, and has no entity", () => {
    const id = addLink(hass, "home", "g");
    const tile = () => currentTabs()[0].groups.flatMap((g) => g.tiles)[0];
    expect(tile()).toEqual({ id, link: "" });
    updateTile(hass, "home", "g", id, (x) => ({ ...x, link: "page:energy" }));
    expect(tileName(hass, tile())).toBe("Energie");
    expect(tileEntities(tile())).toEqual([]);
    moveTile(hass, "home", "g", id, "home/h");
    expect(currentTabs()[0].groups[1].tiles[0].link).toBe("page:energy");
  });
  it("survives a back-up", async () => {
    const id = addLink(hass, "home", "g");
    const text = exportSettings();
    await save(hass, () => ({ tabs: structuredClone(tabs) }));
    await importSettings(hass, text);
    expect(currentTabs()[0].groups[0].tiles).toEqual([{ id, link: "" }]);
  });
});
