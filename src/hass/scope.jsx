import { memo, useContext, useRef } from "react";
import { HassContext, RootContext } from "./HassContext.jsx";

// Home Assistant sends the whole house again with every change, many times a minute. Drawing everything each time is heavy for a tablet.
// A scoped component is only drawn again when something it uses has changed. It does not need a list of what that is: we see which entities
// it reads, so nothing can be forgotten and it never shows an old state. Looking for something among all entities: go through the ids first
// (Object.keys) and read only what you need, because Object.values counts as using every one of them.

// What changed besides the states: the registries, the user, the language and so on. The route is a new object every time.
function sameRest(a, b) {
  if (a.narrow !== b.narrow || a.panel !== b.panel || a.element !== b.element) return false;
  if (a.route !== b.route && (a.route?.path !== b.route?.path || a.route?.prefix !== b.route?.prefix)) return false;
  const x = a.hass, y = b.hass;
  if (x === y) return true;
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k === "states" || x[k] === y[k]);
}

// The same entities, whatever their state? Asked by many parts for the same two, so the last answer is kept.
let asked = {};
function sameIds(a, b) {
  if (a === b) return true;
  if (asked.a !== a || asked.b !== b) {
    const ids = Object.keys(a);
    asked = { a, b, same: ids.length === Object.keys(b).length && ids.every((id) => id in b) };
  }
  return asked.same;
}

export function createScope() {
  let root = null; // the latest value, of everything
  let value = null; // what the component got
  let read = new Map(); // entity id -> what it was when it was read
  let searched = null; // the states of which it went through the ids

  const all = () => ((searched ??= root.hass.states), Reflect.ownKeys(root.hass.states));
  const one = (id) => {
    const e = root.hass.states[id];
    if (!read.has(id)) read.set(id, e);
    return e;
  };
  const watched = () =>
    new Proxy({}, {
      get: (_, id) => one(id),
      has: (_, id) => one(id) !== undefined,
      ownKeys: all,
      // Only that it is there; whoever wants the state reads it (get).
      getOwnPropertyDescriptor: (_, id) => (id in root.hass.states ? { value: undefined, enumerable: true, configurable: true } : undefined),
    });
  const changed = () => {
    const states = root.hass.states;
    if (searched && !sameIds(searched, states)) return true;
    for (const [id, e] of read) if (states[id] !== e) return true;
    return false;
  };

  // The value for the component: the same one as before as long as nothing it uses has changed. What it reads later (when you tap) is
  // always the latest.
  return (next) => {
    const before = root;
    root = next;
    if (!next?.hass?.states) return (value = next);
    if (value && before?.hass?.states && sameRest(before, next) && !changed()) return value;
    read = new Map();
    searched = null;
    return (value = { ...next, hass: { ...next.hass, states: watched() } });
  };
}

export function scoped(Component) {
  const Inner = memo(Component);
  function Scoped(props) {
    const scope = useRef(null);
    scope.current ??= createScope();
    const value = scope.current(useContext(RootContext));
    return <HassContext.Provider value={value}><Inner {...props} /></HassContext.Provider>;
  }
  Scoped.displayName = `Scoped(${Component.name})`;
  return Scoped;
}
