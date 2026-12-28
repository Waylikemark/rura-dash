import { useState } from "react";
import { CaretRight, ChartBar, NumberCircleOne, Plus, TextAa, Broadcast } from "@phosphor-icons/react";
import ContentChoice from "../components/ContentChoice/ContentChoice.jsx";
import Glass from "../components/Glass/Glass.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import { NowView, useNowRows } from "../components/Now/NowBlock.jsx";
import SearchField from "../components/SearchField/SearchField.jsx";
import Section from "../components/Section/Section.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Select from "../components/controls/Select/Select.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { FORMS, KINDS, colorOf, firstChoice, formOf, hasOwnStates, isNumber, isTrue, itemName, stateName, statesOf, suggestionsOf, waysOf, whenText } from "../hass/now.js";
import { deviceNameOf } from "../hass/rooms.js";
import { entitiesIn, entityName, statusText } from "../hass/selectors.js";
import { givesHours } from "../hass/weather.js";
import { entityIcon, iconById } from "../icons/index.js";
import { inOrder, isNow, newId, tabsFrom, updateTile, withOption } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { EntityRooms } from "./PickPage.jsx";
import { MorePanel } from "./SettingsTilePage.jsx";
import { ColorPicker, DangerButton, FieldRow, IconRow, RowIcon, SettingsScreen, settingsPath } from "./parts.jsx";

const iconOf = (hass, item) => (item.kind ? iconById(item.icon) ?? iconById(KINDS[item.kind]?.icon) : entityIcon(item.entity, hass.states[item.entity], item.icon, item.name)) ?? iconById("squares");

// The block of an address, and changing its items.
export function useNowTile({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const tabs = tabsFrom(useSettings().values);
  const tile = tabs.find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId && isNow(x));
  const setItems = (fn) => updateTile(hass, tabId, groupId, tileId, (x) => ({ ...x, items: fn(x.items) }));
  return { hass, tabs, tile, setItems, updateItem: (id, fn) => setItems((items) => items.map((x) => (x.id === id ? fn(x) : x))) };
}

function Preview({ tile }) {
  const rows = useNowRows(tile);
  return rows.length ? <div inert=""><NowView key={formOf(tile)} form={formOf(tile)} rows={rows} /></div> : <p className="section-note">Er is nu niets te melden. Dan is het blok niet te zien.</p>;
}

// Gear › tab › group › the block "Nu": its form and what can be in it.
export default function SettingsNowPage({ tile, ids }) {
  const { hass, tabs, setItems } = useNowTile(ids);
  const navigate = useNavigate();
  const set = (key, value) => updateTile(hass, ids.tabId, ids.groupId, ids.tileId, (x) => withOption(x, key, value));
  const [part, setPart] = useState("items");
  const to = (...rest) => settingsPath(ids.tabId, ids.groupId, ids.tileId, ...rest);
  return (
    <SettingsScreen title="Nu" subtitle="Alleen wat er op dit moment speelt" backTo={settingsPath(ids.tabId, ids.groupId)}>
      <Section><Preview tile={tile} /></Section>
      <Segmented label="Onderdeel" value={part} options={[{ value: "items", label: "Inhoud" }, { value: "more", label: "Meer" }]} onChange={setPart} />
      {part === "items" && (
        <>
          <Section title="Vorm" note={{ card: "Alles onder elkaar in één kaart.", strip: "Naast elkaar op één regel. Veeg opzij als het er meer zijn. Op een breed scherm staat alles meteen in beeld.", big: "Het bovenste dat iets te melden heeft staat groot, de rest eronder." }[formOf(tile)]}>
            <Segmented label="Vorm" value={formOf(tile)} options={FORMS} onChange={(form) => set("now", form)} />
          </Section>
          <Section title="Wat erin kan staan" note="Elk onderdeel verschijnt alleen als er iets te melden is. Tik om te kiezen wanneer. Sleep aan het greepje voor de volgorde.">
            {tile.items.length > 0 && (
              <SortableList
                items={tile.items.map((x) => ({ ...x, label: itemName(hass, x) }))}
                onReorder={(order) => setItems((items) => inOrder(items, order))} onSelect={(x) => navigate(to("item", x.id))}
                renderRow={(x) => (
                  <>
                    <RowIcon icon={iconOf(hass, x)} tone={colorOf(x)} />
                    <span className="list-row-label">{x.label}<small className="settings-sub">{x.kind ? KINDS[x.kind]?.note : hass.states[x.entity] ? whenText(hass, hass.states[x.entity], x) : "Niet gevonden"}</small></span>
                    <CaretRight size={14} weight="bold" className="list-row-chevron" />
                  </>
                )}
              />
            )}
            <ListGroup rows={[{ icon: Plus, tone: "green", label: "Toevoegen", onClick: () => navigate(to("add")) }]} />
          </Section>
        </>
      )}
      {part === "more" && <MorePanel hass={hass} tile={tile} tabs={tabs} ids={ids} set={set} />}
    </SettingsScreen>
  );
}

// Add something to the block: what we think is useful in this house, or any other device.
export function NowAddPage(ids) {
  const { hass, tabs, tile, setItems } = useNowTile(ids);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const backTo = settingsPath(ids.tabId, ids.groupId, ids.tileId);
  const back = useGoBack(backTo);
  const suggestions = tile ? suggestionsOf(hass, tile.items, tabs) : [];
  const add = (item) => {
    const id = newId();
    setItems((items) => [...items, { id, ...item }]);
    if (item.entity) navigate(settingsPath(ids.tabId, ids.groupId, ids.tileId, "item", id), { replace: true });
    else back();
  };
  const addEntity = (e) => add({ entity: e.entity_id, ...firstChoice(e) });
  return (
    <SettingsScreen title="Toevoegen" subtitle="Aan het blok Nu" backTo={backTo} exists={Boolean(tile)}>
      <SearchField value={query} onChange={setQuery} placeholder="Zoek op naam, apparaat of ruimte" />
      {!query.trim() && suggestions.length > 0 && (
        <Section title="Voorgesteld">
          <Glass className="list-group">
            {suggestions.map((s) => {
              const e = hass.states[s.entity];
              return (
                <button key={s.kind ?? s.entity} type="button" className="list-row" onClick={() => (s.kind ? add(s) : addEntity(e))}>
                  <RowIcon icon={iconOf(hass, s)} tone={colorOf(s)} />
                  <span className="list-row-label">{itemName(hass, s)}<small className="settings-sub">{s.kind ? KINDS[s.kind].note : [deviceNameOf(hass, s.entity), statusText(hass, e)].filter(Boolean).join(" · ")}</small></span>
                  <Plus size={18} weight="bold" color="var(--blue)" aria-hidden />
                </button>
              );
            })}
          </Glass>
        </Section>
      )}
      <EntityRooms query={query} choose selected={tile?.items.map((x) => x.entity).filter(Boolean) ?? []} onPick={addEntity} />
    </SettingsScreen>
  );
}

// One part of the block: when it is there and what it says.
export function NowItemPage({ itemId, ...ids }) {
  const { hass, tile, setItems, updateItem } = useNowTile(ids);
  const backTo = settingsPath(ids.tabId, ids.groupId, ids.tileId);
  const back = useGoBack(backTo);
  const item = tile?.items.find((x) => x.id === itemId);
  const e = item && hass.states[item.entity];
  const update = (fn) => updateItem(itemId, fn);
  const set = (key, value) => update((x) => withOption(x, key, value));
  return (
    <SettingsScreen title={item && itemName(hass, item)} subtitle={item?.kind ? KINDS[item.kind]?.note : item?.entity} backTo={backTo} exists={Boolean(item)}>
      {item && (
        <>
          {e && <When {...{ hass, e, item, update }} />}
          {item.kind === "rain" && <Source hass={hass} item={item} set={set} />}
          <Section title="Naam" note={item.kind ? "Leeg: de tekst past zich aan, zoals “3 lampen aan”." : "Laat leeg voor de naam uit Home Assistant."}>
            <FieldRow icon={TextAa} label="Naam" value={item.name ?? ""} placeholder={itemName(hass, { ...item, name: "" })} onChange={(t) => set("name", t)} />
          </Section>
          {e && (
            <Section title="Tekst onder de naam">
              <ContentChoice e={e} content={item.content} label="Tekst onder de naam" none="Geen" onChange={(list) => update(({ content: _old, ...x }) => (list ? { ...x, content: list } : x))} />
            </Section>
          )}
          {e?.attributes.unit_of_measurement === "%" && (
            <Section><ListGroup rows={[{ icon: ChartBar, tone: "blue", label: "Balkje tonen", value: <Switch checked={Boolean(item.bar)} label="Balkje tonen" onChange={(on) => set("bar", on)} /> }]} /></Section>
          )}
          <Section title="Kleur"><ColorPicker value={item.color} onChange={(c) => set("color", c)} /></Section>
          <Section title="Icoon"><IconRow selected={item.icon} automatic={iconOf(hass, { ...item, icon: undefined })} to={settingsPath(ids.tabId, ids.groupId, ids.tileId, "item", itemId, "icon")} /></Section>
          <Section note={item.kind ? undefined : "Het apparaat zelf blijft gewoon in Home Assistant bestaan."}>
            <DangerButton label="Uit dit blok halen" onClick={() => { back(); setItems((items) => items.filter((x) => x.id !== itemId)); }} />
          </Section>
        </>
      )}
    </SettingsScreen>
  );
}

function When({ hass, e, item, update }) {
  const ways = waysOf(e);
  const way = item.when ?? "states";
  const states = item.states ?? [];
  const status = `Stand op dit moment: ${statusText(hass, e)}. ${isTrue(e, item) ? "Hij staat er nu dus in." : "Hij staat er nu dus niet in."}`;
  return (
    <Section title="Wanneer" note={status}>
      {ways.length > 1 && <Segmented label="Wanneer" value={way} options={ways} onChange={(when) => update((x) => ({ ...x, when, ...(when === "states" && !x.states?.length && { states: firstChoice(e).states }) }))} />}
      {way === "states" && (
        <ListGroup rows={statesOf(e, states).map((s) => ({
          label: stateName(hass, e, s),
          value: <Switch checked={states.includes(s)} label={stateName(hass, e, s)} onChange={(on) => update((x) => ({ ...x, when: "states", states: on ? [...(x.states ?? []), s] : (x.states ?? []).filter((y) => y !== s) }))} />,
        }))} />
      )}
      {way === "states" && !hasOwnStates(e) && (
        <FieldRow key={states.join()} icon={TextAa} label="Andere stand" value="" placeholder="Zoals run" onChange={(t) => t.trim() && update((x) => ({ ...x, when: "states", states: [...new Set([...(x.states ?? []), t.trim()])] }))} />
      )}
      {(way === "above" || way === "below") && isNumber(e) && (
        <FieldRow icon={NumberCircleOne} label={`Waarde${e.attributes.unit_of_measurement ? ` in ${e.attributes.unit_of_measurement}` : ""}`} value={item.value == null ? "" : String(item.value).replace(".", ",")} placeholder={e.state.replace(".", ",")} onChange={(t) => { const n = parseFloat(t.replace(",", ".")); if (Number.isFinite(n)) update((x) => ({ ...x, value: n })); }} />
      )}
    </Section>
  );
}

function Source({ hass, item, set }) {
  const all = entitiesIn(hass, "weather").filter(givesHours);
  if (all.length < 2 && !item.source) return null;
  return (
    <Section title="Bron" note="Alleen weerdiensten die per uur een verwachting geven.">
      <ListGroup rows={[{ icon: Broadcast, tone: "teal", label: "Bron", value: <Select label="Bron" value={item.source ?? null} placeholder="Niet gevonden" options={[{ value: null, label: "Automatisch" }, ...all.map((w) => ({ value: w.entity_id, label: entityName(w) }))]} onChange={(id) => set("source", id ?? undefined)} /> }]} />
    </Section>
  );
}
