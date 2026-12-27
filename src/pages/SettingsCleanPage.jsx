import { useState } from "react";
import { ArrowsIn, Check, TextAa } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Section from "../components/Section/Section.jsx";
import SizePicker from "../components/SizePicker/SizePicker.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useRemote } from "../components/Detail/useRemote.js";
import { useHass } from "../hass/HassContext.jsx";
import { roomIcon } from "../hass/rooms.js";
import { entityName } from "../hass/selectors.js";
import { cleanName, loadRooms } from "../hass/vacuum.js";
import { cleanIcon, iconById } from "../icons/index.js";
import { tabsFrom, updateTile, withOption } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { MorePanel } from "./SettingsTilePage.jsx";
import { ColorPicker, FieldRow, IconRow, RowIcon, SettingsScreen, SizeFields, settingsPath } from "./parts.jsx";

const PARTS = [{ value: "rooms", label: "Ruimtes" }, { value: "size", label: "Formaat" }, { value: "look", label: "Uiterlijk" }, { value: "more", label: "Meer" }];

// Gear › tab › group › a tile that cleans rooms: which ones, and what it looks like.
export default function SettingsCleanPage({ tile, ids }) {
  const { hass } = useHass();
  const tabs = tabsFrom(useSettings().values);
  const [part, setPart] = useState("rooms");
  const { data: linked, failed } = useRemote(() => loadRooms(hass, tile.entity), [tile.entity], tile.entity);
  const update = (fn) => updateTile(hass, ids.tabId, ids.groupId, ids.tileId, fn);
  const set = (key, value) => update((x) => withOption(x, key, value));
  const toggle = (id) => update((x) => ({ ...x, clean: x.clean.includes(id) ? x.clean.filter((y) => y !== id) : [...x.clean, id] }));
  // A chosen room that is no longer linked stays in the list, so you can take it out.
  const rooms = [...(linked ?? []), ...tile.clean.filter((id) => linked && !linked.some((r) => r.id === id)).map((id) => ({ id, name: hass.areas?.[id]?.name ?? id, gone: true }))];
  const robot = hass.states[tile.entity];
  return (
    <SettingsScreen title={tile.name || cleanName(hass, tile)} subtitle={robot ? entityName(robot) : tile.entity} backTo={settingsPath(ids.tabId, ids.groupId)}>
      <SizePicker tile={tile} onChange={(size) => update((x) => ({ ...x, ...size }))} />
      <Segmented label="Onderdeel" value={part} options={PARTS} onChange={setPart} />
      {part === "rooms" && (
        <>
          <Section
            title="Welke ruimtes?"
            note={failed ? "De ruimtes kunnen niet geladen worden." : !linked ? "Laden…" : rooms.length ? "De cijfers zijn de volgorde waarin je tikt. Niet elke robot houdt zich daaraan."
              : "Er zijn nog geen ruimtes gekoppeld. Open de stofzuiger in Home Assistant en tik op Schoonmaken per ruimte."}
          >
            {rooms.length > 0 && (
              <Glass className="list-group" role="group" aria-label="Welke ruimtes?">
                {rooms.map((r) => {
                  const order = tile.clean.indexOf(r.id) + 1;
                  return (
                    <button key={r.id} type="button" role="checkbox" aria-checked={order > 0} className="list-row" onClick={() => toggle(r.id)}>
                      <RowIcon icon={iconById(roomIcon(r.name))} tone="teal" />
                      <span className="list-row-label">{r.name}{r.gone && <small className="settings-sub">Niet meer gekoppeld</small>}</span>
                      {order > 0 && (tile.clean.length > 1 ? <span className="list-row-value">{order}</span> : null)}
                      {order > 0 && <Check size={18} weight="bold" color="var(--blue)" />}
                    </button>
                  );
                })}
              </Glass>
            )}
          </Section>
          <Section note="Je moet dan twee keer tikken. De robot gebruikt de zuigkracht en stand die op dat moment zijn ingesteld.">
            <ListGroup rows={[{ icon: Check, tone: "orange", label: "Eerst bevestigen", value: <Switch checked={Boolean(tile.confirm)} label="Eerst bevestigen" onChange={(v) => set("confirm", v)} /> }]} />
          </Section>
        </>
      )}
      {part === "size" && (
        <Section title="Formaat" note="Sleep aan de blauwe hoek hierboven, of kies hier.">
          <SizeFields tiles={[tile]} onChange={(size) => update((x) => ({ ...x, ...size }))} />
          {(tile.columns || tile.rows) && (
            <ListGroup rows={[{ icon: ArrowsIn, tone: "gray", label: "Terug naar standaardformaat", onClick: () => update(({ columns: _c, rows: _r, ...x }) => x) }]} />
          )}
        </Section>
      )}
      {part === "look" && (
        <>
          <Section title="Naam" note="Laat leeg voor de namen van de ruimtes.">
            <FieldRow icon={TextAa} label="Naam" value={tile.name ?? ""} placeholder={cleanName(hass, tile)} onChange={(t) => set("name", t)} />
          </Section>
          <Section title="Kleur van het icoon"><ColorPicker value={tile.color} onChange={(c) => set("color", c)} /></Section>
          <Section title="Icoon"><IconRow selected={tile.icon} automatic={cleanIcon(hass, tile, null)} to={settingsPath(ids.tabId, ids.groupId, ids.tileId, "icon")} /></Section>
        </>
      )}
      {part === "more" && <MorePanel hass={hass} tile={tile} tabs={tabs} ids={ids} set={set} />}
    </SettingsScreen>
  );
}
