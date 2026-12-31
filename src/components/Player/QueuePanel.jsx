import { useEffect, useRef, useState } from "react";
import { List, X } from "@phosphor-icons/react";
import Cover from "../Music/Cover.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { clockText } from "../../hass/nowplaying.js";
import { canChangeQueue, changeQueue } from "../../hass/playerExtras.js";
import { EDGE_PX, moved, scrollSpeed, targetOf } from "./queueDrag.js";

const FAILED = { play: "Afspelen is niet gelukt", remove: "Weghalen is niet gelukt", move: "Verplaatsen is niet gelukt" };

// What comes next. Tap a song to jump to it, the cross takes it out, and with the handle you put it somewhere else (or with the arrow keys).
// A song that changes is pending until Music Assistant or Sonos gives the new queue.
export default function QueuePanel({ host, queue, say }) {
  const { hass } = useHass();
  const list = useRef(null);
  const [busy, setBusy] = useState(null); // { key, items: the order we asked for }
  const [drag, setDrag] = useState(null); // { key, index, dy, height, items: the list as it was when you picked it up }
  const finger = useRef(null); // { y, startY, startScroll }
  const { data, failed, reload, more } = queue;
  const can = canChangeQueue(hass, host, data);
  const items = drag?.items ?? busy?.items ?? data?.items ?? [];
  const target = drag ? targetOf(drag, items.length) : -1;

  const change = async (item, how, to) => {
    if (busy) return;
    const order = how === "move" ? moved(items, items.indexOf(item), to) : null;
    setBusy({ key: item.key, items: order });
    try {
      await changeQueue(hass, host, data, item, how, order?.[to - 1]);
    } catch (error) {
      console.error("Changing the queue failed", how, item, error);
      say(error.locked ? "Dit nummer staat al klaar op de luidspreker" : FAILED[how], true);
    }
    await reload();
    setBusy(null);
  };

  const follow = () => {
    const { y, startY, startScroll } = finger.current;
    setDrag((d) => d && { ...d, dy: y - startY + list.current.parentElement.scrollTop - startScroll });
  };
  const begin = (ev, item, index) => {
    if (busy || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    ev.preventDefault();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    finger.current = { y: ev.clientY, startY: ev.clientY, startScroll: list.current.parentElement.scrollTop };
    setDrag({ key: item.key, index, dy: 0, height: list.current.children[index].offsetHeight, items });
  };
  const move = (ev) => {
    if (!drag) return;
    finger.current.y = ev.clientY;
    follow();
  };
  const end = () => {
    if (!drag) return;
    setDrag(null);
    if (target !== drag.index) change(items[drag.index], "move", target);
  };
  // Near the edge the list scrolls along.
  const dragging = Boolean(drag);
  useEffect(() => {
    if (!dragging) return;
    const panel = list.current.parentElement;
    const { top, bottom } = panel.getBoundingClientRect();
    let frame = requestAnimationFrame(function step() {
      const by = scrollSpeed(finger.current.y, top, bottom, EDGE_PX);
      const before = panel.scrollTop;
      if (by) panel.scrollTop += by;
      if (panel.scrollTop !== before) follow();
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [dragging]); // eslint-disable-line react-hooks/exhaustive-deps

  // How far a row moves to make room for the one you drag.
  const shift = (i) => {
    if (!drag) return 0;
    if (i === drag.index) return drag.dy;
    if (drag.index < i && i <= target) return -drag.height;
    if (target <= i && i < drag.index) return drag.height;
    return 0;
  };

  if (failed) return <div className="player-empty" role="alert"><p>De wachtrij kan nu niet opgehaald worden.</p><button type="button" onClick={reload}>Opnieuw proberen</button></div>;
  if (!data) return <p className="player-empty" role="status">Laden…</p>;
  return (
    <>
      <h3>{data.loose ? "In de wachtrij" : "Hierna"}</h3>
      {!items.length && <p className="player-empty">Hierna staat er niets in de wachtrij.</p>}
      <ul className={`player-queue ${drag ? "is-sorting" : ""}`} ref={list}>
        {items.map((x, i) => (
          <li key={x.key} className={`${busy?.key === x.key ? "is-pending" : ""} ${drag?.key === x.key ? "is-dragging" : ""}`} style={drag ? { transform: `translateY(${shift(i)}px)` } : undefined}>
            <button type="button" className="player-song" disabled={!can.play} aria-label={`${x.title} afspelen`} onClick={() => change(x, "play")}>
              <Cover player={host} item={x} />
              <span className="music-text"><b>{x.title}</b>{x.artist && <small>{x.artist}</small>}</span>
              {!can.move && x.seconds > 0 && <em>{clockText(x.seconds)}</em>}
            </button>
            {can.remove && <button type="button" className="player-remove" aria-label={`${x.title} uit de wachtrij halen`} title="Weghalen" onClick={() => change(x, "remove")}><X size={16} weight="bold" /></button>}
            {can.move && items.length > 1 && (
              <button
                type="button" className="player-grip" aria-label={`${x.title} verplaatsen`} title="Verplaatsen"
                onPointerDown={(ev) => begin(ev, x, i)} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)}
                onKeyDown={(ev) => {
                  const to = ev.key === "ArrowUp" ? i - 1 : ev.key === "ArrowDown" ? i + 1 : -1;
                  if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
                  ev.preventDefault();
                  if (to >= 0 && to < items.length) change(x, "move", to);
                }}
              ><List size={20} weight="bold" /></button>
            )}
          </li>
        ))}
      </ul>
      {data.total > data.items.length && data.items.length > 1 && <button type="button" className="player-wide" onClick={more}>Meer tonen</button>}
    </>
  );
}
