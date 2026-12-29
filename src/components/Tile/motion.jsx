// Tiles that move along with what the device reports. Everything here follows the state of Home Assistant: it stands still when the device does.
// It can be turned off per tile (tile.noSpin, named after the fan it began with) and for all tiles of a view (settings › appearance).
import { useEffect, useState } from "react";
import { Door, DoorOpen, Fan, Flame, Garage, Lock, Robot, Rows, Snowflake, WashingMachine } from "@phosphor-icons/react";
import { Airco, Dishwasher, Dryer, Hood } from "../../icons/appliances.jsx";
import { Awning, Curtain, Gate, WindowPane } from "../../icons/covers.jsx";
import { AirIn, AirOut, AwningOut, Drapes, GarageDoor, Padlock, SlidingGate, Sprayer, SwingWindow } from "./parts.jsx";
import { entityIcon } from "../../icons/index.js";
import { isFan } from "../../hass/fans.js";
import { coverKindOf } from "../../hass/covers.js";
import { domainOf, isUnavailable, kindOf, thermostatNow } from "../../hass/selectors.js";
import { useSettings } from "../../settings/store.js";

// What each kind is called on the settings page of a tile.
export const MOTIONS = {
  spin: "Draaien als hij aan is", drum: "Trommel draait als hij bezig is", slats: "Rolluik beweegt mee", door: "Deur gaat open en dicht",
  roam: "Bewegen tijdens het schoonmaken", glow: "Opgloeien als hij aangaat", digits: "Cijfers laten doorrollen",
  curtain: "Gordijn beweegt mee", awning: "Zonwering beweegt mee", garage: "Garagedeur beweegt mee", gate: "Poort beweegt mee", window: "Raam gaat open en dicht", lock: "Slot gaat open en dicht",
  burn: "Vlam flakkert als hij verwarmt", spray: "Water sproeit als hij bezig is", air: "Lucht stroomt als hij bezig is", pop: "Reageren als hij verandert",
};

const COVERS = new Map([[Curtain, "curtain"], [Awning, "awning"], [Garage, "garage"], [Gate, "gate"], [WindowPane, "window"], [Door, "door"]]);
const OPENINGS = new Map([[Door, "door"], [WindowPane, "window"], [Garage, "garage"]]);
// The one way in which this tile moves, or null. It depends on the icon too: only a fan icon can turn like a fan.
export function motionOf(e, tile) {
  const domain = domainOf(e.entity_id);
  const icon = entityIcon(e.entity_id, e, tile.icon, tile.name, tile.coverType);
  if (domain === "light") return "glow";
  if (isFan(e)) return icon === Fan ? "spin" : icon === Hood || icon === Airco ? "air" : "pop";
  if (icon === WashingMachine || icon === Dryer) return "drum";
  if (icon === Dishwasher) return "spray";
  if (icon === Airco || icon === Hood) return "air";
  if (domain === "cover") return (coverKindOf(e, tile.coverType) === "shutter" ? icon === Rows && "slats" : COVERS.get(icon)) || "pop";
  if (domain === "binary_sensor") return OPENINGS.get(icon) ?? "pop";
  if (domain === "lock") return icon === Lock ? "lock" : "pop";
  if (domain === "climate") return icon === Flame || icon === Snowflake ? "burn" : "digits";
  if (domain === "vacuum") return icon === Robot ? "roam" : "pop";
  if (["sensor", "number", "input_number", "climate", "weather"].includes(domain)) return "digits";
  return kindOf(e.entity_id) === "toggle" ? "pop" : null;
}
export const useMoves = (tile) => useSettings().values.appearance.motion !== false && !tile.noSpin;

const BUSY = ["run", "running", "in_use", "in use", "washing", "wash", "rinse", "rinsing", "spin", "spinning", "dry", "drying", "cooling", "bezig"];
const WORKING = ["heating", "preheating", "cooling", "drying", "fan"];
// Is a machine busy? "On" for a plug or a switch only means that it has power. A time at which it is ready says it, as long as that is still to come.
export function isRunning(e, now = Date.now()) {
  if (!e || isUnavailable(e)) return false;
  if (domainOf(e.entity_id) === "climate") return WORKING.includes(e.attributes.hvac_action); // the setting only says what it may do
  if (isFan(e)) return e.state === "on";
  if (e.attributes.device_class === "timestamp") return Date.parse(e.state) > now;
  if (e.attributes.device_class === "running") return e.state === "on";
  return BUSY.includes(String(e.state).toLowerCase());
}
// Also if another entity says it that you put in the text of the tile, such as the time it is ready.
export const machineRuns = (hass, e, tile, now) =>
  [e, ...(tile.content ?? []).filter((x) => typeof x === "string" && x.startsWith("entity:")).map((x) => hass.states[x.slice(7)])].some((x) => isRunning(x, now));

// True for a moment after the value changed while you were looking. Not for what comes or goes because a device could not be reached.
const NOTHING = [undefined, null, "unavailable", "unknown"];
export function useChanged(value, ms = 700) {
  const [seen, setSeen] = useState(value);
  const [count, setCount] = useState(0);
  if (seen !== value) {
    setSeen(value);
    if (!NOTHING.includes(seen) && !NOTHING.includes(value)) setCount(count + 1);
  }
  useEffect(() => {
    if (!count) return undefined;
    const timer = setTimeout(() => setCount(0), ms);
    return () => clearTimeout(timer);
  }, [count, ms]);
  return count > 0;
}

// ---- Icons in parts, so that one part can move ----
// The washing machine of Phosphor (MIT): the same shapes, with the inside of the drum on its own.
const WASHER = {
  regular: ["M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,176H48V48H208V208ZM128,64a64,64,0,1,0,64,64A64.07,64.07,0,0,0,128,64Zm0,112a48,48,0,1,1,48-48A48.05,48.05,0,0,1,128,176ZM200,68a12,12,0,1,1-12-12A12,12,0,0,1,200,68Z"],
  fill: ["M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM128,184a56,56,0,1,1,56-56A56,56,0,0,1,128,184ZM188,80a12,12,0,1,1,12-12A12,12,0,0,1,188,80Z"],
};
const INSIDE = "M125.66,117.66l-16,16a8,8,0,0,1-11.32-11.32l16-16a8,8,0,0,1,11.32,11.32Zm32-3.32a8,8,0,0,1,0,11.32l-32,32a8,8,0,0,1-11.32-11.32l32-32A8,8,0,0,1,157.66,114.34Z";
function Washer({ filled, size }) {
  return <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden><path fillRule="evenodd" d={WASHER[filled ? "fill" : "regular"][0]} /><path className="drum" d={INSIDE} /></svg>;
}
function Tumbler({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path fillRule="evenodd" d="M6 2h12a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3ZM5.8 5.400a1 1 0 1 0 2 0a1 1 0 1 0-2 0ZM13.3 4.600a.8.8 0 0 0 0 1.600h3.900a.8.8 0 0 0 0-1.600ZM6.8 14.200a5.2 5.2 0 1 0 10.4 0a5.2 5.2 0 1 0-10.4 0Z" />
      <path className="drum is-dryer" d="M9.8 11.600c-.9 1 .9 1.8 0 2.700s.9 1.6 0 2.600M12.2 11.600c-.9 1 .9 1.8 0 2.700s.9 1.6 0 2.600M14.6 11.600c-.9 1 .9 1.8 0 2.700s.9 1.6 0 2.6" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
// A shutter as far down as it says it is. One that only says open or closed is open or closed.
const SLATS = [0, 3.6, 7.2, 10.8];
function Shutter({ open, size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="2" y="2.5" width="20" height="2.8" rx="1.4" />
      <svg x="4.7" y="6.3" width="14.6" height="14.2" overflow="hidden">
        <g className="slats" style={{ transform: `translateY(${-14.2 * Math.min(1, open / 100)}px)` }}>{SLATS.map((y) => <rect key={y} y={y} width="14.6" height="2.9" rx="0.6" />)}</g>
      </svg>
      <path d="M3.7 6v13.600a1.7 1.7 0 0 0 1.7 1.700h13.200a1.7 1.7 0 0 0 1.7-1.700V6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
export const openOf = (e) => (domainOf(e.entity_id) === "binary_sensor" ? (e.state === "on" ? 100 : 0) : e.attributes.current_position ?? (e.state === "closed" ? 0 : 100));
const LOCK_OPEN = ["unlocked", "open", "opening"]; // while it turns it stays as it was
const PARTS = { slats: Shutter, curtain: Drapes, awning: AwningOut, garage: GarageDoor, gate: SlidingGate, window: SwingWindow };

// A card with several devices moves if they all move in the same way: lamps glow, and covers show the middle of their positions, as a cover group of
// Home Assistant reports it. null: they are not all the same, or the card has an icon that cannot move.
export function bundleMotion(hass, tile) {
  const all = tile.members.map((m) => [hass.states[m.entity], m]);
  if (!all.length || !all.every(([e]) => e && ["cover", "light"].includes(domainOf(e.entity_id)))) return null;
  const [first, ...others] = all.map(([e, m]) => motionOf(e, { ...m, icon: tile.icon }));
  return (first === "glow" || PARTS[first]) && others.every((x) => x === first) ? first : null;
}
export function bundleIcon(hass, tile, { filled, size = 22 } = {}) {
  const Part = PARTS[bundleMotion(hass, tile)];
  const all = tile.members.map((m) => hass.states[m.entity]).filter((e) => !isUnavailable(e));
  return Part && all.length ? <Part open={all.reduce((sum, e) => sum + openOf(e), 0) / all.length} size={size} filled={filled} /> : undefined;
}

// The icon that takes the place of the usual one, and the class that makes it move: { icon, className }. Nothing special: {}.
export function movingIcon(hass, e, tile, { filled, size = 22 } = {}) {
  const motion = motionOf(e, tile);
  const Part = PARTS[motion];
  if (Part) return { icon: <Part open={openOf(e)} size={size} filled={filled} /> };
  const running = (icon) => ({ icon, className: machineRuns(hass, e, tile) ? "is-running" : "" });
  switch (motion) {
    case "drum": {
      const Machine = entityIcon(e.entity_id, e, tile.icon, tile.name) === Dryer ? Tumbler : Washer;
      return running(<Machine filled={filled} size={size} />);
    }
    case "spray": return running(<Sprayer size={size} />);
    case "air": return running(entityIcon(e.entity_id, e, tile.icon, tile.name) === Hood ? <AirIn size={size} /> : <AirOut size={size} />);
    case "burn": return { className: thermostatNow(e).heating ? "is-burning" : "" }; // a snowflake that moves looks odd
    case "lock": return { icon: <Padlock open={LOCK_OPEN.includes(e.state)} filled={filled} size={size} /> };
    case "door": return openOf(e) > 0 ? { icon: <DoorOpen size={size} weight={filled ? "fill" : "regular"} /> } : {};
    case "roam": return { className: e.state === "cleaning" ? "is-roaming" : "" };
    default: return {};
  }
}

// A text in which only the digits that changed roll to their new value. After that it is plain text again.
const shapeOf = (text) => text.replace(/\d/g, "0");
const numberOf = (text) => parseFloat(text.replace(",", ".").match(/-?\d+(\.\d+)?/)?.[0]);
export const rolls = (from, to) => typeof from === "string" && typeof to === "string" && from !== to && shapeOf(from) === shapeOf(to);
export function Rolling({ text }) {
  const [state, setState] = useState({ text, from: null });
  if (state.text !== text) setState({ text, from: rolls(state.text, text) ? state.text : null });
  const { from } = state;
  useEffect(() => {
    if (from == null) return undefined;
    const timer = setTimeout(() => setState((s) => ({ ...s, from: null })), 650);
    return () => clearTimeout(timer);
  }, [from, text]);
  if (from == null || state.text !== text) return text;
  const up = numberOf(text) >= numberOf(from);
  return [...text].map((c, i) => (c === from[i] ? c : <span key={`${i}${c}`} className={`roll ${up ? "" : "is-down"}`}><i aria-hidden>{from[i]}</i><i>{c}</i></span>));
}
