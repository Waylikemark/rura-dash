import { Fragment, useState } from "react";
import { CaretRight, CheckCircle, Circle } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import SearchField from "../components/SearchField/SearchField.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack } from "../hass/navigation.js";
import { entityName } from "../hass/selectors.js";
import { otherEntity, otherPart } from "../hass/content.js";
import { deviceNameOf, roomIcon, roomOf, roomTree, shortName } from "../hass/rooms.js";
import { entityIcon, iconById } from "../icons/index.js";
import { badgesOf, subtitleOf } from "../settings/header.js";
import { tabsFrom, updateTile, setMember, setBadges, setSubtitle, newId } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { SettingsScreen, RowIcon, settingsPath } from "./parts.jsx";

const MAX = 60; // more rows at once makes it slow and cluttered; searching is faster
const wordsOf = (query) => query.trim().toLowerCase().split(/\s+/).filter(Boolean);
export const matches = (query, text) => wordsOf(query).every((w) => text.toLowerCase().includes(w));

// Everything there is to pick: room › device › entity, as in Home Assistant (hass/rooms.js). Searching goes through all entities at once, and
// is the only way to find hidden ones. onPick(entity, isSelected). choose: tapping goes on to a next screen instead of ticking (the check mark
// then only says that it is there).
export function EntityRooms({ query, selected, onPick, choose = false }) {
  const { hass } = useHass();
  const [open, setOpen] = useState(null); // id of the opened room
  const [openDevice, setOpenDevice] = useState(null);
  const [more, setMore] = useState(null); // the device of which you also see settings and diagnostics
  const isChosen = (e) => selected.includes(e.entity_id);
  // depth: how far it is indented. where: what is in front of the entity id.
  const row = (e, { depth = 0, name = entityName(e), where } = {}) => {
    const on = isChosen(e);
    return (
      <button key={e.entity_id} type="button" className={`list-row is-depth-${depth}`} {...(choose ? {} : { role: "checkbox", "aria-checked": on })} onClick={() => onPick(e, on)}>
        <RowIcon icon={entityIcon(e.entity_id, e)} tone="blue" />
        <span className="list-row-label">
          {name}
          <small className="settings-sub">{[where, e.entity_id].filter(Boolean).join(" · ")}</small>
        </span>
        {on ? <CheckCircle size={24} weight="fill" color="var(--blue)" aria-label={choose ? "Staat in deze groep" : undefined} /> : choose ? <CaretRight size={14} weight="bold" className="list-row-chevron" /> : <Circle size={24} color="var(--label-3)" />}
      </button>
    );
  };
  if (wordsOf(query).length) {
    const roomName = (e) => hass.areas?.[roomOf(hass, e.entity_id)]?.name;
    const found = Object.values(hass.states)
      .filter((e) => matches(query, `${entityName(e)} ${e.entity_id} ${deviceNameOf(hass, e.entity_id) ?? ""} ${roomName(e) ?? ""}`))
      .sort((a, b) => entityName(a).localeCompare(entityName(b), "nl"));
    const where = (e) => [roomName(e) ?? "Zonder ruimte", !entityName(e).startsWith(deviceNameOf(hass, e.entity_id) ?? "") && deviceNameOf(hass, e.entity_id)].filter(Boolean).join(" · ");
    return (
      <Section note={found.length > MAX ? `${MAX} van ${found.length} getoond. Zoek preciezer om de rest te vinden.` : undefined}>
        {found.length ? <Glass className="list-group">{found.slice(0, MAX).map((e) => row(e, { where: where(e) }))}</Glass> : <p className="section-note">Niets gevonden.</p>}
      </Section>
    );
  }
  const rooms = roomTree(hass);
  const amount = (list, total) => {
    const count = list.filter(isChosen).length;
    return count ? `${count} gekozen` : total;
  };
  const device = (d) => {
    const all = [...d.main, ...d.more];
    if (all.length === 1) return row(all[0], { depth: 1, name: d.name }); // nothing to open: the device is this one entity
    const isOpen = openDevice === d.id;
    const showMore = more === d.id || !d.main.length || d.more.some(isChosen);
    return (
      <Fragment key={d.id}>
        <button type="button" className={`list-row room-row is-depth-1 ${isOpen ? "is-open" : ""}`} aria-expanded={isOpen} onClick={() => setOpenDevice(isOpen ? null : d.id)}>
          <RowIcon icon={entityIcon(all[0].entity_id, all[0], undefined, d.name)} tone="teal" />
          <span className="list-row-label">{d.name}{d.model && <small className="settings-sub">{d.model}</small>}</span>
          <span className="list-row-value">{amount(all, all.length)}</span>
          <CaretRight size={14} weight="bold" className="list-row-chevron" />
        </button>
        {isOpen && d.main.map((e) => row(e, { depth: 2, name: shortName(hass, e) }))}
        {isOpen && showMore && d.more.map((e) => row(e, { depth: 2, name: shortName(hass, e) }))}
        {isOpen && !showMore && d.more.length > 0 && (
          <button type="button" className="list-row is-depth-2 more-row" onClick={() => setMore(d.id)}>Nog {d.more.length}: instellingen en diagnose</button>
        )}
      </Fragment>
    );
  };
  return (
    <Section note={rooms.some((r) => r.id !== null) ? "De ruimtes en apparaten komen uit Home Assistant. Verborgen entiteiten vind je met zoeken." : "Verborgen entiteiten vind je met zoeken."}>
      {rooms.map((r) => {
        const isOpen = rooms.length === 1 || open === (r.id ?? "none");
        return (
          <Glass key={r.id ?? "none"} className="list-group">
            <button type="button" className={`list-row room-row ${isOpen ? "is-open" : ""}`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id ?? "none")}>
              <RowIcon icon={iconById(r.id === null ? "squares" : roomIcon(r.name))} tone={r.id === null ? "gray" : "indigo"} />
              <span className="list-row-label">{r.name}</span>
              <span className="list-row-value">{amount([...r.loose, ...r.devices.flatMap((d) => [...d.main, ...d.more])], r.devices.length + r.loose.length)}</span>
              <CaretRight size={14} weight="bold" className="list-row-chevron" />
            </button>
            {isOpen && r.devices.map(device)}
            {isOpen && r.loose.length > 0 && (
              <>
                {r.devices.length > 0 && <p className="room-heading">Zonder apparaat</p>}
                {r.loose.slice(0, MAX).map((e) => row(e, { depth: 1 }))}
              </>
            )}
            {isOpen && r.loose.length > MAX && <p className="section-note room-note">{MAX} van {r.loose.length} getoond. Zoek om de rest te vinden.</p>}
          </Glass>
        );
      })}
    </Section>
  );
}

function EntityList(props) {
  const [query, setQuery] = useState("");
  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder="Zoek op naam, apparaat of ruimte" />
      <EntityRooms query={query} {...props} />
    </>
  );
}

// Pick the entity that decides whether a tile is visible. Its current state is filled in.
export function PickCondition({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const to = settingsPath(tabId, groupId, tileId);
  const goBack = useGoBack(to);
  const tile = tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
  return (
    <SettingsScreen title="Alleen tonen als" subtitle="Waar hangt het van af?" backTo={to} exists={Boolean(tile)}>
      <EntityList
        selected={tile?.showIf ? [tile.showIf.entity] : []}
        onPick={(e) => {
          updateTile(hass, tabId, groupId, tileId, (x) => ({ ...x, showIf: { entity: e.entity_id, state: e.state } }));
          goBack();
        }}
      />
    </SettingsScreen>
  );
}

// Tick which other entities are in the text below the name of a tile. The entity of the tile itself is its own state.
export function PickContent({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const tile = tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
  const partOf = (id) => (id === tile.entity ? "state" : otherPart(id));
  const content = tile?.content ?? ["state"];
  return (
    <SettingsScreen title="Andere entiteit" subtitle="In de tekst onder de naam" backTo={settingsPath(tabId, groupId, tileId)} exists={Boolean(tile?.entity)}>
      <EntityList
        selected={content.map((part) => (part === "state" ? tile?.entity : otherEntity(part))).filter(Boolean)}
        onPick={(e, on) => updateTile(hass, tabId, groupId, tileId, (x) => ({ ...x, content: on ? content.filter((y) => y !== partOf(e.entity_id)) : [...content, partOf(e.entity_id)] }))}
      />
    </SettingsScreen>
  );
}

// Tick which devices share one card.
export function PickMembers({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const tile = tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
  return (
    <SettingsScreen title="Apparaten kiezen" subtitle={tile?.name} backTo={settingsPath(tabId, groupId, tileId)} exists={Boolean(tile?.members)}>
      <EntityList selected={tile?.members?.map((l) => l.entity) ?? []} onPick={(e, on) => setMember(hass, tabId, groupId, tileId, e.entity_id, !on)} />
    </SettingsScreen>
  );
}

// Tick which entities are in the subtitle or the badges of a tab.
export function PickHeader({ tabId, kind }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const tab = tabs.find((t) => t.id === tabId);
  const badges = kind === "badges";
  const current = tab ? (badges ? badgesOf(hass, tab, tabs.indexOf(tab), values) : subtitleOf(tab, tabs.indexOf(tab), values)) : [];
  const chosen = current.filter((x) => badges || x.type === "entity");
  const save = badges ? setBadges : setSubtitle;
  return (
    <SettingsScreen title={badges ? "Badges kiezen" : "Entiteiten kiezen"} subtitle={tab?.name} backTo={settingsPath(tabId, "header")} exists={Boolean(tab)}>
      {tab && (
        <EntityList
          selected={chosen.map((x) => x.entity)}
          onPick={(e, on) =>
            save(hass, tabId, on ? current.filter((x) => !(x.entity === e.entity_id && (badges || x.type === "entity"))) : [...current, badges ? { id: newId(), entity: e.entity_id } : { id: newId(), type: "entity", entity: e.entity_id }])
          }
        />
      )}
    </SettingsScreen>
  );
}
