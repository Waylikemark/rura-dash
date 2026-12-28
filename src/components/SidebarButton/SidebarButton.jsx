import { SidebarSimple } from "@phosphor-icons/react";
import GlassButton from "../GlassButton/GlassButton.jsx";
import { useHass, useOpenSidebar } from "../../hass/HassContext.jsx";

// Is there a button for the sidebar? For everyone, at the same moments as the button of Home Assistant itself: when the sidebar is not in view.
// Not in kiosk mode, nor when the app has a sidebar of its own. It can be turned off per view (a wall tablet, for example); an administrator
// always has it, so you cannot lock yourself out.
export function showsSidebarButton({ hass, narrow }, wanted = true) {
  if (hass.kioskMode || hass.auth?.external?.config?.hasSidebar) return false;
  return Boolean(narrow || hass.dockedSidebar === "always_hidden") && (wanted || hass.user?.is_admin === true);
}

export default function SidebarButton({ wanted }) {
  const context = useHass();
  const openSidebar = useOpenSidebar();
  if (!showsSidebarButton(context, wanted)) return null;
  return <GlassButton icon={SidebarSimple} label="Menu van Home Assistant" onClick={openSidebar} />;
}
