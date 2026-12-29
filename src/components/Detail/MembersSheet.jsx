// The devices behind a row of the block "Nu" that is about more than one ("7 lampen aan"), as ordinary tiles, by room.
// The sheet of one of them opens on top of this one.
import { useRef } from "react";
import { Power, X } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import GlassButton from "../GlassButton/GlassButton.jsx";
import { Tiles } from "../Group/Group.jsx";
import { usePullDown } from "./usePullDown.js";
import { useHass } from "../../hass/HassContext.jsx";
import { turn } from "../../hass/actions.js";
import { membersOf, membersText, roomNameOf } from "../../hass/now.js";
import { isOn } from "../../hass/selectors.js";
import { currentTabs, tileFor } from "../../settings/layout.js";
import "./MembersSheet.css";

export default function MembersSheet({ kind, close }) {
  const { hass } = useHass();
  const { root, sheet, dismiss, handlers } = usePullDown(close);
  const tabs = currentTabs();
  // What was in it stays until the sheet closes, so that you can switch a lamp on again.
  const seen = useRef([]);
  for (const e of membersOf(hass, kind, tabs)) if (!seen.current.includes(e.entity_id)) seen.current.push(e.entity_id);
  const ids = seen.current.filter((id) => hass.states[id]);
  const on = ids.map((id) => hass.states[id]).filter(isOn);
  const rooms = new Map();
  for (const id of ids) {
    const name = roomNameOf(hass, id) ?? "Overig";
    rooms.set(name, [...(rooms.get(name) ?? []), id]);
  }
  const { title, sub } = membersText(kind, on.length, ids.length, [...rooms.keys()]);
  return (
    <div className="detail" ref={root}>
      <div className="detail-backdrop" onClick={dismiss} />
      <Glass strong ref={sheet} className="detail-sheet members-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <header {...handlers}>
          <span className="members-grip" aria-hidden />
          <div><h2>{title}</h2><p>{sub}</p></div>
          {kind === "lights" && (
            <button
              type="button" className={`members-off ${on.some((e) => e._requested?.on != null) ? "is-pending" : ""}`} aria-label="Alles uit" title="Alles uit"
              disabled={!on.length} onClick={() => on.forEach((e) => turn(hass, e, false))}
            >
              <Power size={21} weight="bold" />
            </button>
          )}
          <GlassButton icon={X} label="Sluiten" onClick={dismiss} />
        </header>
        <div className="members-in">
          {[...rooms].map(([name, list]) => (
            <section key={name}>
              {rooms.size > 1 && <h3>{name}</h3>}
              <Tiles tiles={list.map((id) => ({ id: `now-${id}`, ...tileFor(tabs, id), entity: id, rows: 1, columns: 12, showIf: undefined }))} />
            </section>
          ))}
        </div>
      </Glass>
    </div>
  );
}
