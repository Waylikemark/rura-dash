import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SkipForward } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import Guard from "../Guard/Guard.jsx";
import Artwork from "../Player/Artwork.jsx";
import PlayButton from "../Player/PlayButton.jsx";
import { useDetail } from "../Detail/Detail.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { nextTrack } from "../../hass/actions.js";
import { fillsPlayer, nowPlaying, isTvSound, othersOf, playerCan, positionOf, stateWord, titleOf, turnTo, withFront } from "../../hass/nowplaying.js";
import { entityName } from "../../hass/selectors.js";
import { useNow } from "../../hass/useNow.js";
import "./PlayingBar.css";

// Its own component, so the clock does not draw the rest again.
function Progress({ e }) {
  const now = useNow(1000);
  const at = positionOf(e, now.getTime());
  return at != null && <i className="playing-progress" aria-hidden><i style={{ transform: `scaleX(${at / e.attributes.media_duration})` }} /></i>;
}

const nameOf = ({ e, tile }) => {
  const others = othersOf(e);
  return `${tile.name || entityName(e)}${others ? ` +${others}` : ""}`;
};
const Art = ({ e }) => <span className="playing-art" data-art={e.entity_id}><Artwork e={e} /></span>;

// onOpen: what a tap does. next: with the button for the next track, if the player has one.
function Item({ playing, label, onOpen, next }) {
  const { hass } = useHass();
  const { e } = playing;
  const title = titleOf(e), artist = e.attributes.media_artist, name = nameOf(playing);
  return (
    <div className="playing-item">
      <button type="button" className="playing-open" aria-label={`${title ?? name}, ${label}`} onClick={onOpen}>
        <Art e={e} />
        <span className="playing-text"><b>{title ?? name}</b><small>{[stateWord(e), artist, title && name].filter(Boolean).join(" · ")}</small></span>
      </button>
      {!isTvSound(e) && <PlayButton e={e} size={24} className="playing-button" />}
      {next && playerCan(e).next && <button type="button" className="playing-button" aria-label="Volgende" title="Volgende" onClick={() => nextTrack(hass, e)}><SkipForward size={22} weight="fill" /></button>}
      <Progress e={e} />
    </div>
  );
}

const MOVE = { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const SWIPE = 40; // px
const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// After the change the covers fly from where they were to their new place. Call the result just before the change; step: it was a swipe, then it slides.
function useFlight(root, id) {
  const from = useRef(null);
  useLayoutEffect(() => {
    const before = from.current, el = root.current;
    from.current = null;
    if (!before || !el || calm() || !el.animate) return undefined;
    el.querySelectorAll(".playing-front .playing-text, .playing-front .playing-button").forEach((x) => x.animate([{ opacity: 0, transform: `translateX(${before.step * 40}px)` }, { opacity: 1, transform: "none" }], MOVE));
    el.classList.add("is-moving");
    el.querySelectorAll(".playing-front [data-art], .playing-side [data-art]").forEach((x) => {
      const old = before.places.get(x.dataset.art), to = x.getBoundingClientRect();
      if (old) x.animate([{ transform: `translate(${old.x - to.x}px, ${old.y - to.y}px)` }, { transform: "none" }], MOVE);
    });
    const timer = setTimeout(() => el.classList.remove("is-moving"), MOVE.duration);
    return () => {
      clearTimeout(timer);
      el.classList.remove("is-moving");
    };
  }, [id, root]);
  return (step = 0) => {
    const places = new Map();
    root.current?.querySelectorAll("[data-art]").forEach((x) => {
      const place = x.getBoundingClientRect();
      if (place.height && !places.has(x.dataset.art)) places.set(x.dataset.art, place);
    });
    from.current = { places, step };
  };
}

// Swiping sideways over the bar. The row follows your finger a little, so you notice that it does something.
function useSwipe(row, onSwipe) {
  const start = useRef(null);
  const swiped = useRef(false);
  const follow = (x) => row.current && (row.current.style.transform = x ? `translateX(${x}px)` : "");
  if (!onSwipe) return {};
  return {
    onPointerDown: (ev) => { start.current = { x: ev.clientX, y: ev.clientY }; swiped.current = false; },
    onPointerMove: (ev) => {
      const x = start.current ? ev.clientX - start.current.x : 0;
      if (Math.abs(x) > 8 && Math.abs(x) > Math.abs(ev.clientY - start.current.y)) follow(Math.sign(x) * Math.min(36, Math.abs(x) * 0.4));
    },
    onPointerUp: (ev) => {
      if (!start.current) return;
      const x = ev.clientX - start.current.x, y = ev.clientY - start.current.y;
      start.current = null;
      follow(0);
      if (Math.abs(x) < SWIPE || Math.abs(x) < Math.abs(y)) return;
      swiped.current = true; // the click that follows is not a tap
      setTimeout(() => { swiped.current = false; }, 80);
      onSwipe(x < 0 ? 1 : -1);
    },
    onPointerCancel: () => { start.current = null; follow(0); },
    onPointerLeave: (ev) => { if (ev.pointerType === "mouse") { start.current = null; follow(0); } },
    onClickCapture: (ev) => { if (swiped.current) { ev.preventDefault(); ev.stopPropagation(); swiped.current = false; } },
  };
}

// What plays, floating above the tab bar on every tab (nowplaying.js says when). One more: its cover is beside it and a tap swaps them.
// Two or more others: a pile that opens as a list.
export default function PlayingBar({ playing }) {
  const detail = useDetail();
  const [chosen, setChosen] = useState(null);
  const [wantsOpen, setOpen] = useState(false);
  const root = useRef(null);
  const row = useRef(null);
  const [front, ...others] = withFront(playing, chosen);
  const id = front?.e.entity_id;
  const remember = useFlight(root, id);
  const isPile = others.length > 1;
  const open = wantsOpen && isPile;
  const bringToFront = (next, step) => {
    remember(step);
    setChosen(next);
    setOpen(false);
  };
  const swipe = useSwipe(row, others.length && !open ? (step) => bringToFront(turnTo(playing, id, step), step) : null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (ev) => ev.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (chosen && chosen !== id) setChosen(null); // it left the bar
  if (!front) return null;
  return (
    <>
      {isPile && <div className={`playing-shade ${open ? "is-open" : ""}`} onClick={() => setOpen(false)} aria-hidden />}
      <div ref={root} className={`playing-bar ${open ? "is-open" : ""}`} role="region" aria-label="Speelt nu">
        <Glass strong className="playing-card" {...swipe}>
          {isPile && (
            <div className="playing-list" inert={open ? undefined : ""}>
              <div>{others.map((x) => <Guard key={x.e.entity_id} name={x.e.entity_id} watch={[x.e]}><Item playing={x} label="vooraan zetten" onOpen={() => bringToFront(x.e.entity_id)} /></Guard>)}</div>
            </div>
          )}
          <div ref={row} className="playing-front">
            <Guard key={id} name={id} watch={[front.e]}><Item playing={front} label="speler openen" next={!isPile} onOpen={() => (fillsPlayer(front.e) ? detail.openPlayer(front.tile) : detail.open(front.tile))} /></Guard>
          </div>
        </Glass>
        {others.length > 0 && (
          <Glass
            as="button" type="button" strong className="playing-side" inert={open ? "" : undefined}
            {...(isPile
              ? { "aria-label": `Nog ${others.length} spelers tonen`, "aria-expanded": open, onClick: () => setOpen(true) }
              : { "aria-label": `Wisselen met ${titleOf(others[0].e) ?? nameOf(others[0])}`, onClick: () => bringToFront(others[0].e.entity_id) })}
          >
            <Art e={others[0].e} />
            {isPile && <span className="playing-art playing-count">+{others.length - 1}</span>}
          </Glass>
        )}
      </div>
    </>
  );
}

// The players for the bar. Looks again every half minute, because a paused player leaves after a while.
export function usePlaying(tabs) {
  const { hass } = useHass();
  const now = useNow();
  return nowPlaying(hass, tabs, Math.max(now.getTime(), Date.now()));
}
