// Who has the button for the sidebar of Home Assistant, and when.
import { expect, it } from "vitest";
import { showsSidebarButton } from "../src/components/SidebarButton/SidebarButton.jsx";

const at = ({ admin = false, narrow = true, ...hass } = {}) => ({ narrow, hass: { user: { is_admin: admin }, dockedSidebar: "docked", kioskMode: false, ...hass } });

it("is there for everyone when the sidebar is not in view", () => {
  expect([showsSidebarButton(at()), showsSidebarButton(at({ admin: true }))]).toEqual([true, true]);
  expect(showsSidebarButton(at({ narrow: false }))).toBe(false);
  expect(showsSidebarButton(at({ narrow: false, dockedSidebar: "always_hidden" }))).toBe(true);
});
it("can be turned off, but never for an administrator", () => {
  expect([showsSidebarButton(at(), false), showsSidebarButton(at({ admin: true }), false)]).toEqual([false, true]);
});
it("follows kiosk mode and an app with its own sidebar", () => {
  expect(showsSidebarButton(at({ kioskMode: true, admin: true }))).toBe(false);
  expect(showsSidebarButton(at({ auth: { external: { config: { hasSidebar: true } } } }))).toBe(false);
});
