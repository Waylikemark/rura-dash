import { describe, expect, it } from "vitest";
import { actionsOf, gestureChoices } from "../src/components/Tile/tapActions.js";
import { exportSettings } from "../src/settings/backup.js";
import { sanitizeAll } from "../src/settings/store.js";

const lamp = (actions) => ({ id: "x", entity: "light.a", ...(actions && { actions }) });

describe("choices for touching a tile", () => {
  it("shows the default first and every choice once", () => {
    expect(gestureChoices(lamp(), "tap")).toEqual({ value: null, actions: ["toggle", "detail", "ha", "none"] });
    expect(gestureChoices(lamp(), "hold").actions).toEqual(["detail", "toggle", "ha", "none"]);
    expect(gestureChoices({ id: "s", entity: "sensor.a" }, "tap").actions).toEqual(["detail", "ha", "none"]);
  });
  it("shows a stored choice that equals the default as the default, and it keeps working", () => {
    const tile = lamp({ iconTap: "toggle" });
    expect(gestureChoices(tile, "iconTap").value).toBeNull();
    expect(actionsOf(tile).iconTap).toBe("toggle");
  });
  it("offers a tab only to a tile that already had it", () => {
    expect(gestureChoices(lamp({ tap: "tab:k" }), "tap")).toEqual({ value: "tab:k", actions: ["toggle", "detail", "ha", "none", "tab:k"] });
    expect(gestureChoices(lamp({ tap: "tab:k" }), "hold").actions).not.toContain("tab:k");
  });
  it("offers on and off to a media player that can do it", () => {
    const player = { id: "m", entity: "media_player.a" };
    expect(gestureChoices(player, "iconTap", { power: true, canPower: true }).actions).toEqual(["power", "toggle", "detail", "ha", "none"]);
  });
});

describe("tapping the icon stands on its own", () => {
  it("does not change with tap for what can be switched, also not when tap does nothing", () => {
    for (const tap of ["detail", "ha", "none"]) expect(actionsOf(lamp({ tap })).iconTap).toBe("toggle");
    expect(actionsOf({ entity: "media_player.a", actions: { tap: "none" } }, true).iconTap).toBe("power");
  });
  it("still follows tap where the icon has no action of its own", () => {
    expect(actionsOf({ entity: "script.a", actions: { tap: "none" } }).iconTap).toBe("none");
    expect(actionsOf({ entity: "sensor.a", actions: { tap: "ha" } }).iconTap).toBe("ha");
  });
});

describe("a layout from before that change", () => {
  const tiles = [lamp({ tap: "none" }), lamp({ tap: "detail", iconTap: "ha" }), lamp({ hold: "none" }), lamp(), { id: "s", entity: "script.a", actions: { tap: "none" } }, { id: "b", members: [lamp({ tap: "detail" })] }, { id: "h", heading: "Titel" }, { id: "l", link: "" }];
  const layout = (more) => ({ ...more, views: [{ id: "v", name: "V", tabs: [{ id: "t", name: "T", groups: [{ id: "g", name: "", tiles }] }] }] });
  const after = (all) => all.views[0].tabs[0].groups[0].tiles;
  it("keeps every tile doing what it did", () => {
    const now = after(sanitizeAll(layout()));
    expect(now[0].actions).toEqual({ tap: "none", iconTap: "none" });
    expect(now[5].members[0].actions).toEqual({ tap: "detail", iconTap: "detail" });
    for (const i of [1, 2, 3, 4, 6, 7]) expect(now[i]).toEqual(tiles[i]);
  });
  it("is converted once: what you choose later stays as it is, also in a back-up", () => {
    const all = sanitizeAll(layout({ format: 2 }));
    expect(after(all)).toEqual(tiles);
    expect(after(sanitizeAll(all))).toEqual(tiles);
    expect(after(sanitizeAll(JSON.parse(exportSettings(all))))).toEqual(tiles);
  });
});
