import { useEffect, useMemo, useState } from "react";
import { CaretRight } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import SearchField from "../components/SearchField/SearchField.jsx";
import Section from "../components/Section/Section.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack } from "../hass/navigation.js";
import { entityName } from "../hass/selectors.js";
import { CATALOG, iconName } from "../icons/catalog.js";
import { entityIcon, iconById, tileIcon } from "../icons/index.js";
import { PathIcon, loadIcons } from "../icons/library.jsx";
import { searchIcons, suggestIcons } from "../icons/search.js";
import { badgesOf, subtitleOf } from "../settings/header.js";
import { KINDS, itemName } from "../hass/now.js";
import { useNowTile } from "./SettingsNowPage.jsx";
import { isLink, targetOf } from "../settings/links.js";
import { setBadges, setSubtitle, tabsFrom, tileName, updateTab, updateTile, withOption } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { RowIcon, SettingsScreen, settingsPath } from "./parts.jsx";

// Every icon with its name below it. data: the big set (null = not there yet, false = could not be loaded).
function IconGrid({ label, ids, selected, automatic: Auto, data, onPick }) {
  const cell = (id, name, icon) => (
    <button key={id ?? "auto"} type="button" role="radio" aria-checked={(selected ?? null) === id} onClick={() => onPick(id ?? undefined)}>
      <span>{icon}</span><small>{name}</small>
    </button>
  );
  const draw = (id) => {
    if (id.startsWith("ph:")) return <PathIcon size={26} weight="fill" paths={data ? data[id.slice(3)] : undefined} />;
    const Icon = iconById(id);
    return <Icon size={26} weight="fill" />;
  };
  // Without the big set there is nothing to show for its icons, so then they are left out.
  const shown = data === false ? ids.filter((id) => !id.startsWith("ph:")) : ids;
  return (
    <div className="icon-grid" role="radiogroup" aria-label={label}>
      {Auto && cell(null, "Automatisch", <Auto size={26} weight="fill" />)}
      {shown.map((id) => cell(id, iconName(id), draw(id)))}
    </div>
  );
}

// Pick an icon: suggestions first, the rest in groups that open one at a time, and searching goes through everything.
// automatic: the icon when nothing is chosen; without it (a tab) there is no automatic choice.
function IconScreen({ exists, subtitle, name, e, selected, automatic, backTo, onChange }) {
  const back = useGoBack(backTo);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const [data, setData] = useState(null);
  useEffect(() => {
    let current = true;
    loadIcons().then((d) => current && setData(d), () => current && setData(false));
    return () => void (current = false);
  }, []);
  const suggested = useMemo(() => (exists ? suggestIcons(e, name) : []), [exists, name, e?.entity_id]);
  const found = useMemo(() => searchIcons(query, data), [query, data]);
  const pick = (id) => {
    back();
    onChange(id);
  };
  const grid = { selected, data, onPick: pick };
  // What is chosen now is always in sight. The same drawing as "Automatisch" would only be there twice.
  const others = suggested.filter((id) => id === selected || !automatic || iconById(id) !== automatic);
  const top = selected && !others.includes(selected) ? [selected, ...others] : others;
  return (
    <SettingsScreen title="Icoon" subtitle={subtitle} backTo={backTo} exists={exists}>
      <SearchField value={query} onChange={setQuery} placeholder="Zoek een icoon" />
      {data === false && <p className="section-note">Niet alle iconen konden geladen worden. Controleer je verbinding en open deze pagina opnieuw.</p>}
      {query.trim() ? (
        <Section note={found.length ? undefined : "Niets gevonden. Probeer een ander woord, of het Engelse woord."}>
          {found.length > 0 && <Glass className="list-group"><IconGrid label="Gevonden iconen" ids={found.map((i) => i.id)} {...grid} /></Glass>}
        </Section>
      ) : (
        <>
          {(automatic || top.length > 0) && <Section title="Voorgesteld"><Glass className="list-group"><IconGrid label="Voorgesteld" ids={top} automatic={automatic} {...grid} /></Glass></Section>}
          <Section title="Alle iconen" note="Er zijn er nog veel meer: die vind je met zoeken, op hun Engelse naam.">
            {CATALOG.map((g) => {
              const isOpen = open === g.label;
              return (
                <Glass key={g.label} className="list-group">
                  <button type="button" className={`list-row room-row ${isOpen ? "is-open" : ""}`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.label)}>
                    <RowIcon icon={iconById(g.icon)} tone="indigo" />
                    <span className="list-row-label">{g.label}</span>
                    <span className="list-row-value">{g.items.length}</span>
                    <CaretRight size={14} weight="bold" className="list-row-chevron" />
                  </button>
                  {isOpen && <IconGrid label={g.label} ids={g.items.map((i) => i.id)} {...grid} />}
                </Glass>
              );
            })}
          </Section>
        </>
      )}
    </SettingsScreen>
  );
}

// Gear › tab › icon
export function TabIconPage({ tabId }) {
  const { hass } = useHass();
  const tab = tabsFrom(useSettings().values).find((t) => t.id === tabId);
  return (
    <IconScreen
      exists={Boolean(tab)} subtitle={tab?.name} name={tab?.name} selected={tab?.icon} backTo={settingsPath(tabId)}
      onChange={(icon) => updateTab(hass, tabId, (t) => ({ ...t, icon }))}
    />
  );
}

// Gear › tab › group › tile › icon: a device, a bundle or a shortcut
export function TileIconPage({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const tabs = tabsFrom(useSettings().values);
  const tile = tabs.find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
  const e = tile && hass.states[tile.entity];
  const name = tile && tileName(hass, tile);
  const automatic = tile && (isLink(tile) ? targetOf(hass, tabs, tile.link).icon : tileIcon(hass, tile, null));
  return (
    <IconScreen
      exists={Boolean(tile)} subtitle={name} name={name} e={e} selected={tile?.icon} automatic={automatic} backTo={settingsPath(tabId, groupId, tileId)}
      onChange={(icon) => updateTile(hass, tabId, groupId, tileId, (x) => withOption(x, "icon", icon))}
    />
  );
}

// Gear › tab › group › the block "Nu" › one part › icon
export function NowIconPage({ itemId, ...ids }) {
  const { hass, tile, updateItem } = useNowTile(ids);
  const item = tile?.items.find((x) => x.id === itemId);
  const e = item && hass.states[item.entity];
  const name = item && itemName(hass, item);
  return (
    <IconScreen
      exists={Boolean(item)} subtitle={name} name={name} e={e} selected={item?.icon} automatic={item && (item.kind ? iconById(KINDS[item.kind]?.icon) : entityIcon(item.entity, e, undefined, item.name))}
      backTo={settingsPath(ids.tabId, ids.groupId, ids.tileId, "item", itemId)} onChange={(icon) => updateItem(itemId, (x) => withOption(x, "icon", icon))}
    />
  );
}

// Gear › tab › subtitle and badges › an entity › icon
export function HeaderIconPage({ tabId, kind, itemId }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const tab = tabs.find((t) => t.id === tabId);
  const badges = kind === "badges";
  const list = tab ? (badges ? badgesOf(hass, tab, tabs.indexOf(tab), values) : subtitleOf(tab, tabs.indexOf(tab), values)) : [];
  const item = list.find((x) => x.id === itemId && x.entity);
  const e = item && hass.states[item.entity];
  const name = item && (item.name || (e ? entityName(e) : item.entity));
  return (
    <IconScreen
      exists={Boolean(item)} subtitle={name} name={name} e={e} selected={item?.icon} automatic={item && entityIcon(item.entity, e, undefined, item.name)}
      backTo={settingsPath(tabId, "header", kind, itemId)}
      onChange={(icon) => (badges ? setBadges : setSubtitle)(hass, tabId, list.map((x) => (x.id === itemId ? withOption(x, "icon", icon) : x)))}
    />
  );
}
