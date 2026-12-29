import { useEffect, useRef, useState } from "react";
import { CaretRight } from "@phosphor-icons/react";
import { useDetail } from "../Detail/Detail.jsx";
import PlayButton from "../Player/PlayButton.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { fillsPlayer, isVideo } from "../../hass/nowplaying.js";
import { formOf, rainSource, rowsOf } from "../../hass/now.js";
import { scoped } from "../../hass/scope.jsx";
import { useNow } from "../../hass/useNow.js";
import { useHours } from "../../hass/weather.js";
import { tabsFrom } from "../../settings/layout.js";
import { useSettings } from "../../settings/store.js";
import "./Now.css";

const NO_WEATHER = { entity_id: "", attributes: {} };
const LEAVE_MS = 320;
const WARM = { orange: "#5c0b14", yellow: "#4a2200" }; // mixed with black these turn brown

// The rows that are true now. Also used by the settings page, which has to say it when there are none.
export function useNowRows(tile) {
  const { hass } = useHass();
  const now = useNow();
  const tabs = tabsFrom(useSettings().values);
  const rain = tile.items.find((x) => x.kind === "rain");
  const source = rain && rainSource(hass, rain);
  const { data: hours } = useHours(source ?? NO_WEATHER, Boolean(source));
  return rowsOf(hass, tile.items, { now, tabs, hours });
}

// What is over stays a moment longer, so that it can close instead of vanish. [{ row, leaving }]
function useLeaving(rows) {
  const [shown, setShown] = useState(rows.map((row) => ({ row, leaving: false })));
  const ids = rows.map((r) => r.id).join();
  const before = shown.filter((x) => !x.leaving).map((x) => x.row.id).join();
  if (ids !== before) {
    const next = rows.map((row) => ({ row, leaving: false }));
    shown.forEach((x, i) => !rows.some((r) => r.id === x.row.id) && next.splice(Math.min(i, next.length), 0, { ...x, leaving: true }));
    setShown(next);
  }
  const some = shown.some((x) => x.leaving);
  useEffect(() => {
    if (!some) return undefined;
    const timer = setTimeout(() => setShown((s) => s.filter((x) => !x.leaving)), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [some, ids]);
  // the text of what stays is always that of now
  return shown.map((x) => ({ ...x, row: rows.find((r) => r.id === x.row.id) ?? x.row }));
}

// onOpen: what a tap does; without it (an example) there is nothing to tap. A row about more than one device shows that there is more behind it,
// a player has a button to pause.
const canOpen = (row, onOpen) => Boolean(onOpen && (row.entity || row.members));
const More = ({ row, onOpen, size }) => (onOpen && row.members ? <CaretRight className="now-caret" size={size} weight="bold" aria-hidden /> : null);
const Pause = ({ row, onOpen, size }) => (onOpen && row.player ? <PauseButton id={row.entity} size={size} /> : null);
function PauseButton({ id, size }) {
  const { hass } = useHass();
  return <PlayButton e={hass.states[id]} size={size} className="now-pause" />;
}

function Row({ row, leaving, isNew, size = 20, onOpen }) {
  const Tag = canOpen(row, onOpen) ? "button" : "div";
  const Icon = row.icon;
  return (
    <Tag {...(Tag === "button" && { type: "button", onClick: () => onOpen(row) })} className={`now-row ${leaving ? "is-leaving" : ""} ${isNew ? "is-new" : ""}`} style={{ "--color": `var(--${row.color})` }}>
      <span className="now-row-in">
        <span className="now-icon"><Icon size={size} weight="fill" aria-hidden /></span>
        <span className="now-text">
          <b>{row.title}</b>
          {row.sub && <small>{row.sub}</small>}
          {row.share != null && <span className="now-bar" aria-hidden><i style={{ transform: `scaleX(${row.share / 100})` }} /></span>}
        </span>
        <More row={row} onOpen={onOpen} size={15} />
      </span>
    </Tag>
  );
}

// form: see hass/now.js. rows: what to show, in order. In "big" the first is large and the rest is one line each.
export function NowView({ form, rows, onOpen }) {
  const all = useLeaving(rows);
  const first = useRef(true);
  const seen = useRef(new Set(rows.map((r) => r.id)));
  useEffect(() => {
    first.current = false;
    seen.current = new Set(rows.map((r) => r.id));
  });
  if (!all.length) return null;
  const isNew = (row) => !first.current && !seen.current.has(row.id);
  if (form === "big") {
    const [main, ...rest] = all.filter((x) => !x.leaving).length ? all.filter((x) => !x.leaving) : all;
    return (
      <div className="now is-big" style={{ "--color": `var(--${main.row.color})`, ...(WARM[main.row.color] && { "--now-deep": WARM[main.row.color] }) }}>
        <div key={main.row.id} className="now-line"><Row {...main} isNew={isNew(main.row)} size={28} onOpen={onOpen} /><Pause row={main.row} onOpen={onOpen} size={20} /></div>
        {rest.length > 0 && (
          <div className="now-rest">
            {rest.map(({ row }) => {
              const Tag = canOpen(row, onOpen) ? "button" : "span";
              return (
                <div key={row.id} className="now-line">
                  <Tag className="now-small" {...(Tag === "button" && { type: "button", onClick: () => onOpen(row) })}>
                    <row.icon size={15} weight="fill" aria-hidden /><span>{row.title}{row.sub && <small> · {row.sub}</small>}</span><More row={row} onOpen={onOpen} size={13} />
                  </Tag>
                  <Pause row={row} onOpen={onOpen} size={16} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  return <div className={`now is-${form}`}>{all.map((x) => <div key={x.row.id} className={`now-line ${x.leaving ? "is-leaving" : ""}`}><Row {...x} isNew={isNew(x.row)} onOpen={onOpen} />{!x.leaving && <Pause row={x.row} onOpen={onOpen} size={18} />}</div>)}</div>;
}

// Nothing to say: then there is no block, and no title above it either (Group.css).
export default scoped(NowBlock);
function NowBlock({ tile }) {
  const detail = useDetail();
  const rows = useNowRows(tile);
  const { hass } = useHass();
  // As from the bar at the bottom: music opens the large player, a tv its controls.
  const open = (row) => {
    if (row.members) return detail.openMembers(row.members);
    const e = hass.states[row.entity], tile = { id: row.id, entity: row.entity };
    return row.player && fillsPlayer(e) && !isVideo(hass, e) ? detail.openPlayer(tile) : detail.open(tile);
  };
  return <NowView form={formOf(tile)} rows={rows} onOpen={open} />;
}
