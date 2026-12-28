import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { settle, getVersion, withRequested, subscribe } from "./requested.js";

// Makes hass, narrow, route and the element available everywhere,
// without passing them through every component.
// States are always real; what is still pending is kept separately in entity._requested (see requested.js).
// RootContext always has the latest; HassContext is the same, or what one part of the screen uses (scope.jsx).
export const HassContext = createContext(null);
export const RootContext = createContext(null);

export function HassProvider({ value, children }) {
  const real = value.hass;
  const version = useSyncExternalStore(subscribe, getVersion, getVersion);
  useEffect(() => settle(real?.states), [real?.states]);
  const hass = useMemo(() => withRequested(real), [real, version]);
  const all = { ...value, hass };
  return <RootContext.Provider value={all}><HassContext.Provider value={all}>{children}</HassContext.Provider></RootContext.Provider>;
}

export function useHass() {
  return useContext(HassContext);
}

// Opens the Home Assistant sidebar (on a narrow screen).
export function useOpenSidebar() {
  const { element } = useHass();
  return () =>
    element.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
}
