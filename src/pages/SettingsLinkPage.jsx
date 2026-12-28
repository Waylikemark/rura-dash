import { useState } from "react";
import { ArrowsIn, Check, TextAa } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Section from "../components/Section/Section.jsx";
import SizePicker from "../components/SizePicker/SizePicker.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { musicPlayers } from "../hass/music.js";
import { entityName } from "../hass/selectors.js";
import { iconById } from "../icons/index.js";
import { tabsFrom, updateTile, withOption } from "../settings/layout.js";
import { pagesOf, targetOf } from "../settings/links.js";
import { useSettings } from "../settings/store.js";
import { MorePanel } from "./SettingsTilePage.jsx";
import { ColorPicker, FieldRow, IconRow, RowIcon, SettingsScreen, SizeFields, settingsPath } from "./parts.jsx";

const PARTS = [{ value: "target", label: "Bestemming" }, { value: "size", label: "Formaat" }, { value: "look", label: "Uiterlijk" }, { value: "more", label: "Meer" }];

function Destinations({ title, note, items, link, onPick }) {
  return (
    <Section title={title} note={note}>
      <Glass className="list-group" role="radiogroup" aria-label={title}>
        {items.map((x) => (
          <button key={x.link} type="button" role="radio" aria-checked={x.link === link} className="list-row" onClick={() => onPick(x.link)}>
            <RowIcon icon={x.icon} tone="blue" />
            <span className="list-row-label">{x.name}{x.adminOnly && <small className="settings-sub">Alleen voor beheerders</small>}</span>
            {x.link === link && <Check size={18} weight="bold" color="var(--blue)" />}
          </button>
        ))}
      </Glass>
    </Section>
  );
}

// Gear › tab › group › a shortcut: where it goes and what it looks like.
export default function SettingsLinkPage({ tile, ids }) {
  const { hass, panel } = useHass();
  const tabs = tabsFrom(useSettings().values);
  const [part, setPart] = useState("target");
  const update = (fn) => updateTile(hass, ids.tabId, ids.groupId, ids.tileId, fn);
  const set = (key, value) => update((x) => withOption(x, key, value));
  const target = targetOf(hass, tabs, tile.link);
  const goTo = (link) => update((x) => ({ ...x, link }));
  // The tab the tile is on itself is no destination.
  const tabItems = tabs.filter((t) => t.id !== ids.tabId || tile.link === `tab:${t.id}`).map((t) => ({ link: `tab:${t.id}`, name: t.name, icon: iconById(t.icon) ?? target.icon }));
  const musicItems = [{ link: "music:", name: "Automatisch", icon: iconById("music") }, ...musicPlayers(hass).map((e) => ({ link: `music:${e.entity_id}`, name: entityName(e), icon: iconById("speaker") }))];
  return (
    <SettingsScreen title={tile.name || target.name} subtitle={target.problem ?? "Snelkoppeling"} backTo={settingsPath(ids.tabId, ids.groupId)}>
      <SizePicker tile={tile} onChange={(size) => update((x) => ({ ...x, ...size }))} />
      <Segmented label="Onderdeel" value={part} options={PARTS} onChange={setPart} />
      {part === "target" && (
        <>
          {tabItems.length > 0 && <Destinations title="Tabbladen" items={tabItems} link={tile.link} onPick={goTo} />}
          {(musicItems.length > 1 || tile.link.startsWith("music:")) && <Destinations title="Muziek" note="Automatisch: de speler die speelt, of die je het laatst gebruikte." items={musicItems} link={tile.link} onPick={goTo} />}
          <Destinations title="Home Assistant" note="Terug naar dit dashboard ga je via de zijbalk." items={pagesOf(hass, panel?.url_path ?? "rura-dash")} link={tile.link} onPick={goTo} />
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
          <Section title="Naam" note="Laat leeg voor de naam van de bestemming.">
            <FieldRow icon={TextAa} label="Naam" value={tile.name ?? ""} placeholder={target.name} onChange={(t) => set("name", t)} />
          </Section>
          <Section title="Kleur van het icoon"><ColorPicker value={tile.color} onChange={(c) => set("color", c)} /></Section>
          <Section title="Icoon"><IconRow selected={tile.icon} automatic={target.icon} to={settingsPath(ids.tabId, ids.groupId, ids.tileId, "icon")} /></Section>
        </>
      )}
      {part === "more" && <MorePanel hass={hass} tile={tile} tabs={tabs} ids={ids} set={set} />}
    </SettingsScreen>
  );
}
