// A part of the screen is only drawn again when something it uses has changed, and never shows an old state.
import { describe, expect, it } from "vitest";
import { createScope } from "../src/hass/scope.jsx";

const e = (entity_id, state) => ({ entity_id, state, attributes: {} });
const hassOf = (list, more = {}) => ({ entities: ENTITIES, states: Object.fromEntries(list.map((x) => [x.entity_id, x])), ...more });
const ENTITIES = {};
const at = (hass, path = "") => ({ hass, narrow: false, route: { prefix: "/x", path } });
const withState = (hass, x) => ({ ...hass, states: { ...hass.states, [x.entity_id]: x } });

describe("what a part of the screen uses", () => {
  const start = hassOf([e("light.a", "off"), e("light.b", "off"), e("sensor.c", "1")]);

  it("stays the same for something else, and is new for what it read", () => {
    const scope = createScope();
    const first = scope(at(start));
    expect(first.hass.states["light.a"].state).toBe("off");
    const other = withState(start, e("sensor.c", "2"));
    expect(scope(at(other))).toBe(first);
    const changed = withState(other, e("light.a", "on"));
    const second = scope(at(changed));
    expect(second).not.toBe(first);
    expect(second.hass.states["light.a"].state).toBe("on");
  });
  it("gives the latest to what is read later, like a tap", () => {
    const scope = createScope();
    const first = scope(at(start));
    void first.hass.states["light.a"];
    scope(at(withState(start, e("light.b", "on"))));
    expect(first.hass.states["light.b"].state).toBe("on");
  });
  it("notices an entity that was not there, and one that is gone", () => {
    const scope = createScope();
    const first = scope(at(start));
    expect(first.hass.states["light.new"]).toBe(undefined);
    expect("light.new" in first.hass.states).toBe(false);
    const second = scope(at(withState(start, e("light.new", "on"))));
    expect(second).not.toBe(first);
    expect(second.hass.states["light.new"].state).toBe("on");
    expect(scope(at(start))).not.toBe(second);
  });
  it("searching through the ids only depends on which there are; reading them all on all of them", () => {
    const ids = createScope(), all = createScope();
    const a = ids(at(start)), b = all(at(start));
    expect(Object.keys(a.hass.states)).toEqual(["light.a", "light.b", "sensor.c"]);
    expect(Object.values(b.hass.states).map((x) => x.state)).toEqual(["off", "off", "1"]);
    const other = withState(start, e("sensor.c", "2"));
    expect(ids(at(other))).toBe(a);
    expect(all(at(other))).not.toBe(b);
    expect(ids(at(withState(other, e("sensor.d", "1"))))).not.toBe(a);
    expect({ ...ids(at(start)).hass.states }["light.a"].state).toBe("off");
  });
  it("is new when something besides the states changes, or the page", () => {
    const scope = createScope();
    const first = scope(at(start));
    expect(scope(at({ ...start }))).toBe(first);
    expect(scope({ ...at(start), route: { prefix: "/x", path: "" } })).toBe(first);
    const second = scope(at({ ...start, entities: {} }));
    expect(second).not.toBe(first);
    expect(scope(at({ ...start, entities: second.hass.entities }, "/tab/a"))).not.toBe(second);
  });
});
