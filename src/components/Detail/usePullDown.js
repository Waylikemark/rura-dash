import { useEffect, useRef } from "react";
import { settle, velocityOf } from "./detents.js";

const START_PX = 6; // less than this is a tap

// A sheet with one height, that you close by pulling it down, with Escape or with a button.
// own: what has a gesture of its own; a pull never starts there. Put `handlers` on the part you can pull by.
export function usePullDown(close, own = "button") {
  const root = useRef(null);
  const sheet = useRef(null);
  const drag = useRef(null);
  const shift = (px) => sheet.current?.style.setProperty("--sheet-shift", `${Math.max(0, px)}px`);
  const dismiss = (after) => {
    if (!root.current || root.current.classList.contains("is-closing")) return;
    root.current.classList.add("is-closing");
    sheet.current.classList.add("is-settling");
    shift(sheet.current.offsetHeight + 60);
    setTimeout(() => {
      close();
      if (typeof after === "function") after();
    }, 300);
  };
  useEffect(() => {
    const onKey = (ev) => ev.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (ev) => {
    if (drag.current || ev.target.closest(own) || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    ev.currentTarget.setPointerCapture(ev.pointerId); // also follow a mouse that leaves the sheet
    drag.current = { id: ev.pointerId, y0: ev.clientY, started: false, samples: [{ t: ev.timeStamp, y: ev.clientY }] };
  };
  const onPointerMove = (ev) => {
    const d = drag.current;
    if (d?.id !== ev.pointerId) return;
    d.samples.push({ t: ev.timeStamp, y: ev.clientY });
    if (!d.started && Math.abs(ev.clientY - d.y0) < START_PX) return;
    d.started = true;
    shift(ev.clientY - d.y0);
  };
  const onPointerUp = (ev) => {
    const d = drag.current;
    if (d?.id !== ev.pointerId) return;
    drag.current = null;
    if (!d.started) return;
    const full = sheet.current.offsetHeight;
    const go = ev.type === "pointercancel" ? "full" : settle({ height: full - (ev.clientY - d.y0), velocity: velocityOf(d.samples), medium: full, full, requiresFull: true });
    if (go === "close") return dismiss();
    sheet.current.classList.add("is-settling");
    shift(0);
    setTimeout(() => sheet.current?.classList.remove("is-settling"), 450);
  };
  return { root, sheet, dismiss, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
}
