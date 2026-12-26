import { describe, expect, it } from "vitest";
import { actionsOf, gestureChoices } from "../src/components/Tile/tapActions.js";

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
    const changed = lamp({ iconTap: "toggle", tap: "detail" }); // tap changed later: the icon still switches
    expect(actionsOf(changed).iconTap).toBe("toggle");
    expect(gestureChoices(changed, "iconTap")).toEqual({ value: "toggle", actions: ["detail", "toggle", "ha", "none"] });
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
