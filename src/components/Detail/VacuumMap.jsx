import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowClockwise, Minus, Plus } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import { MAX_SCALE, START, fit, limit, zoomAt } from "../../hass/mapview.js";
import { momentText } from "../../hass/selectors.js";
import { useNow } from "../../hass/useNow.js";
import { mapOf, mapUrl } from "../../hass/vacuum.js";

const MAX_HEIGHT = 460;
const TAP_PX = 6;
const DOUBLE_TAP_MS = 300;

// How the map is turned is about how your house lies and what fits on this screen, so it is kept on the device, per robot.
const TURN_KEY = "rura-dash-vacuum-map";
const readTurns = () => {
  try {
    return JSON.parse(localStorage.getItem(TURN_KEY)) ?? {};
  } catch {
    return {};
  }
};
function keepTurn(entityId, turn) {
  try {
    localStorage.setItem(TURN_KEY, JSON.stringify({ ...readTurns(), [entityId]: turn }));
  } catch {
    /* no storage: for now only */
  }
}

// The picture to show. A new one replaces the old one only when it is there, so the map does not blink while the robot drives.
function usePicture(map) {
  const url = map && mapUrl(map);
  const [state, setState] = useState({ picture: null, failed: null });
  useEffect(() => {
    if (!url) return;
    let current = true;
    const img = new Image();
    img.onload = () => current && setState({ picture: { url, at: map.state, width: img.naturalWidth || 300, height: img.naturalHeight || 200 }, failed: null });
    img.onerror = () => current && setState((s) => ({ ...s, failed: url }));
    img.src = url;
    return () => void (current = false);
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps
  return { picture: state.picture, failed: state.failed === url && !state.picture };
}

// The map as the robot last sent it, with when that was. Pinch or double tap to zoom, drag to move, and turn it a quarter.
export default function VacuumMap({ e }) {
  const { hass } = useHass();
  const now = useNow();
  const { picture, failed } = usePicture(mapOf(hass, e));
  if (failed) return <section className="vacuum-map"><h3>Kaart</h3><p className="vacuum-note">De kaart kan niet geladen worden.</p></section>;
  if (!picture) return null;
  const when = momentText(picture.at, now);
  return (
    <section className="vacuum-map">
      <MapView key={e.entity_id} entityId={e.entity_id} picture={picture} />
      {when && <p className="vacuum-note">Bijgewerkt {when}</p>}
    </section>
  );
}

function MapView({ entityId, picture }) {
  const frame = useRef(null);
  const [width, setWidth] = useState(0);
  const [turn, setTurn] = useState(() => (Number(readTurns()[entityId]) || 0) % 4);
  const [view, setView] = useState(START);
  useLayoutEffect(() => {
    const measure = () => setWidth(frame.current.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(frame.current);
    return () => watch.disconnect();
  }, []);
  const size = fit(picture, turn, width || 1, MAX_HEIGHT);
  const { scale, x, y } = limit(view, size, width);
  const latest = useRef();
  latest.current = { scale, x, y, size, width };
  const change = (next) => {
    const { size, width } = latest.current; // several moves can come before a render
    const limited = limit(next, size, width);
    Object.assign(latest.current, limited);
    setView({ scale: limited.scale, x: limited.x, y: limited.y });
  };

  const pointers = useRef(new Map());
  const gesture = useRef({ moved: false, tap: null });
  const fromMiddle = (px, py) => {
    const r = frame.current.getBoundingClientRect();
    return [px - r.left - r.width / 2, py - r.top - r.height / 2];
  };
  const onPointerDown = (ev) => {
    if ((ev.pointerType === "mouse" && ev.button !== 0) || pointers.current.size >= 2) return;
    if (!pointers.current.size) gesture.current.moved = false;
    else gesture.current.moved = true; // two fingers is never a tap
    ev.currentTarget.setPointerCapture(ev.pointerId);
    pointers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  };
  const onPointerMove = (ev) => {
    const was = pointers.current.get(ev.pointerId);
    if (!was) return;
    const to = { x: ev.clientX, y: ev.clientY };
    if (!gesture.current.moved && Math.hypot(to.x - was.x, to.y - was.y) < TAP_PX) return;
    gesture.current.moved = true;
    pointers.current.set(ev.pointerId, to);
    const other = [...pointers.current].find(([id]) => id !== ev.pointerId)?.[1];
    const { scale, x, y } = latest.current;
    const share = other ? 0.5 : 1; // with two fingers the point between them counts
    let next = { scale, x: x + (to.x - was.x) * share, y: y + (to.y - was.y) * share };
    if (other) {
      const before = Math.hypot(was.x - other.x, was.y - other.y) || 1;
      next = zoomAt(next, (scale * Math.hypot(to.x - other.x, to.y - other.y)) / before, ...fromMiddle((to.x + other.x) / 2, (to.y + other.y) / 2));
    }
    change(next);
  };
  const onPointerEnd = (ev) => {
    if (!pointers.current.delete(ev.pointerId) || gesture.current.moved || ev.type === "pointercancel") return;
    const last = gesture.current.tap;
    const double = last && ev.timeStamp - last.t < DOUBLE_TAP_MS && Math.hypot(ev.clientX - last.x, ev.clientY - last.y) < 30;
    gesture.current.tap = double ? null : { t: ev.timeStamp, x: ev.clientX, y: ev.clientY };
    if (double) change(latest.current.scale > 1 ? START : zoomAt(latest.current, 3, ...fromMiddle(ev.clientX, ev.clientY)));
  };
  const step = (by) => change(zoomAt(latest.current, latest.current.scale * by));
  const rotate = () => {
    const next = (turn + 1) % 4;
    setTurn(next);
    setView(START);
    keepTurn(entityId, next);
  };
  return (
    <>
      <div className="vacuum-map-head">
        <h3>Kaart</h3>
        <div className="vacuum-view-buttons">
          <button type="button" aria-label="Inzoomen" disabled={scale >= MAX_SCALE} onClick={() => step(1.6)}><Plus size={18} weight="bold" /></button>
          <button type="button" aria-label="Uitzoomen" disabled={scale <= 1} onClick={() => step(1 / 1.6)}><Minus size={18} weight="bold" /></button>
          <button type="button" aria-label="Kwartslag draaien" onClick={rotate}><ArrowClockwise size={18} weight="bold" /></button>
        </div>
      </div>
    <div
      ref={frame} className={`vacuum-view ${scale > 1 ? "is-zoomed" : ""}`} role="group" aria-label="Kaart van de robot" style={{ height: size.frameHeight }}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}
    >
      <img
        src={picture.url} alt="" draggable={false}
        style={{ width: size.width, height: size.height, transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${turn * 90}deg) scale(${scale})` }}
      />
    </div>
    </>
  );
}
