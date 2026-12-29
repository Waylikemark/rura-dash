import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CaretRight, DotsThree, FolderSimple, Play, Queue, Shuffle, SkipForward, SpeakerHifi } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import SearchField from "../SearchField/SearchField.jsx";
import Section from "../Section/Section.jsx";
import Segmented from "../controls/Segmented/Segmented.jsx";
import Select from "../controls/Select/Select.jsx";
import Cover from "./Cover.jsx";
import { ServiceIcon, Services } from "./ServiceIcon.jsx";
import { useLoad } from "./useLoad.js";
import { useHass } from "../../hass/HassContext.jsx";
import { startedFrom } from "../../hass/playerExtras.js";
import { chooseSource, playsAs, sourceName, sourcesAt, useChosenSource, useSources, validSource, wantedSource } from "../../hass/musicSources.js";
import { KINDS, PAGE, canSearch, isMusicAssistant, libraryOf, musicPlayers, openMusic, playMusic, rememberPlayer, searchMusic, stepOf, waysToPlay } from "../../hass/music.js";
import { entityName, isUnavailable } from "../../hass/selectors.js";
import "./Music.css";

const MusicContext = createContext(null);
const useMusic = () => useContext(MusicContext);
const GRID = ["album", "artist", "playlist", "radio", "podcast", "audiobook"];
const KIND_TEXT = { album: "Album", artist: "Artiest", playlist: "Afspeellijst", track: "Nummer", radio: "Radio", podcast: "Podcast", audiobook: "Luisterboek", episode: "Aflevering" };

// What every part of the library needs: the player, how to go deeper, how to play, and the menu of one item.
// open(step): go to a kind or an item (music.js: stepOf).
export function MusicProvider({ player, open, children }) {
  const { hass } = useHass();
  const root = useRef(null);
  const [menu, setMenu] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (text, isProblem) => {
    clearTimeout(timer.current);
    setNotice({ text, isProblem });
    timer.current = setTimeout(() => setNotice(null), isProblem ? 5000 : 2200);
  };
  // You chose one service, but the music comes from another: say so. It matters, because most services play in one place at a time.
  const check = async (wanted) => {
    const via = await startedFrom(hass, player).catch(() => null);
    if (via && via !== wanted) say(`Speelt via ${sourceName(via, sources)}, niet via ${sourceName(wanted, sources)}`, true);
  };
  // options.source: through this service, whatever you chose above.
  const play = async (item, options = {}) => {
    if (busy) return;
    setBusy((options.from ?? item).id);
    rememberPlayer(player.entity_id);
    try {
      const wanted = wantedSource(item, sources, options.source ?? source);
      await playMusic(hass, player, item, { ...options, as: playsAs(wanted, sources) });
      if (wanted && !["next", "add"].includes(options.how)) check(wanted);
      if (options.how === "next") say("Speelt hierna");
      if (options.how === "add") say("Achteraan in de wachtrij gezet");
    } catch (error) {
      console.error("Playing failed", item, error);
      say("Afspelen is niet gelukt", true);
    } finally {
      setBusy(null);
    }
  };
  const mass = isMusicAssistant(hass, player);
  const { list: sources, ready } = useSources(hass, player.entity_id, mass && !isUnavailable(player));
  const source = validSource(useChosenSource(), sources);
  const app = root.current?.closest(".app");
  return (
    <MusicContext.Provider value={{ player, open, play, busy, showMenu: setMenu, sources, source, ready }}>
      <div className="music" ref={root}>{children}</div>
      {menu && app && createPortal(<ItemMenu item={menu} player={player} sources={sources} close={() => setMenu(null)} play={play} />, app)}
      {app && createPortal(<div className="music-notice-wrap" role="status">{notice && <Glass strong className={`music-notice ${notice.isProblem ? "is-problem" : ""}`}>{notice.text}</Glass>}</div>, app)}
    </MusicContext.Provider>
  );
}

const WAY_ICONS = { play: Play, next: SkipForward, add: Queue, radio: Shuffle };
function ItemMenu({ item, player, sources, close, play }) {
  const { hass } = useHass();
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const onKey = (ev) => ev.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ways = [...waysToPlay(hass, player), isMusicAssistant(hass, player) && ["track", "album", "artist", "playlist"].includes(item.kind) && ["radio", "Radio met muziek die hierop lijkt"]].filter(Boolean);
  // At more than one service: choose which.
  const at = (sources ?? []).filter((s) => item.sources?.includes(s.id) && s.play_as);
  const via = at.length > 1 ? at : [];
  return (
    <div className="detail" role="dialog" aria-modal="true" aria-label={item.title}>
      <div className="detail-backdrop" onClick={close} />
      <Glass strong className="detail-sheet music-menu">
        <div className="music-row is-static"><Cover player={player} item={item} /><Texts item={item} from={sourcesAt(item, sources)} /></div>
        <div className="detail-options">
          {ways.map(([how, label], i) => {
            const Icon = WAY_ICONS[how];
            return <button key={how} ref={i ? undefined : first} type="button" onClick={() => (close(), play(item, { how }))}><span>{label}</span><Icon size={20} weight="fill" aria-hidden /></button>;
          })}
          {via.map((s) => <button key={s.id} type="button" onClick={() => (close(), play(item, { source: s.id }))}><span className="service"><ServiceIcon service={s} size={18} />Afspelen via {s.name}</span><Play size={20} weight="fill" aria-hidden /></button>)}
        </div>
        <button type="button" className="detail-more" onClick={close}>Annuleer</button>
      </Glass>
    </div>
  );
}

// from: the services it comes from, on a line of its own so they are never cut off by a long name.
const Texts = ({ item, second, from = [] }) => {
  const text = second ?? (item.artist || KIND_TEXT[item.kind]);
  return <span className="music-text"><b>{item.title}</b>{text && <small>{text}</small>}{from.length > 0 && <small className="music-from"><Services list={from} /></small>}</span>;
};
// Opens what has something in it, plays the rest. inside: the album or playlist this song is in, so the rest follows after it.
function useTap(item, inside) {
  const { open, play } = useMusic();
  if (item.canOpen) return () => open(stepOf(item));
  if (item.canPlay) return () => (inside?.canPlay ? play(inside, { from: item }) : play(item));
  return undefined;
}

function Card({ item }) {
  const { player, busy, sources } = useMusic();
  const tap = useTap(item);
  return (
    <button type="button" className={`music-card ${busy === item.id ? "is-pending" : ""}`} disabled={!tap} onClick={tap}>
      <Cover player={player} item={item} size={44} />
      <Texts item={item} second={item.artist || undefined} from={sourcesAt(item, sources)} />
    </button>
  );
}

// In an album or playlist the service is at the top: the whole list comes from there.
function Row({ item, inside, number, second }) {
  const { player, busy, showMenu, sources } = useMusic();
  const tap = useTap(item, inside);
  return (
    <div className={`music-row ${busy === item.id ? "is-pending" : ""}`}>
      <button type="button" className="music-row-main" disabled={!tap} onClick={tap}>
        {number ? <span className="music-number">{number}</span> : <Cover player={player} item={item} />}
        <Texts item={item} second={second} from={inside ? [] : sourcesAt(item, sources)} />
        {item.canOpen && !item.canPlay && <CaretRight size={14} weight="bold" aria-hidden />}
      </button>
      {item.canPlay && <button type="button" className="music-more" aria-label={`Meer voor ${item.title}`} title="Meer" onClick={() => showMenu(item)}><DotsThree size={24} weight="bold" /></button>}
    </div>
  );
}

const Strip = ({ items }) => <div className="music-strip">{items.map((x) => <Card key={x.id} item={x} />)}</div>;
export function Items({ items, inside, numbers }) {
  if (items.every((x) => GRID.includes(x.kind))) return <div className="music-grid">{items.map((x) => <Card key={x.id} item={x} />)}</div>;
  return <Glass className="list-group music-list">{items.map((x, i) => <Row key={`${x.id}|${i}`} item={x} inside={inside} number={numbers && i + 1} second={numbers ? "" : undefined} />)}</Glass>;
}

export const Loading = () => <p className="music-state" role="status">Laden…</p>;
export const Problem = ({ retry, children = "De muziek kan nu niet opgehaald worden." }) => (
  <div className="music-state" role="alert"><p>{children}</p>{retry && <button type="button" className="detail-more" onClick={retry}>Opnieuw proberen</button>}</div>
);

// Which speaker the music goes to.
export function PlayerChoice({ player, onChange }) {
  const { hass } = useHass();
  const all = musicPlayers(hass);
  const list = all.some((x) => x.entity_id === player.entity_id) ? all : [player, ...all];
  return (
    <label className="music-player">
      <SpeakerHifi size={20} weight="fill" aria-hidden />
      <Select label="Speelt op" value={player.entity_id} options={list.map((x) => ({ value: x.entity_id, label: `${entityName(x)}${isUnavailable(x) ? " (niet bereikbaar)" : ""}` }))} onChange={onChange} />
    </label>
  );
}

// From which service. Only there if you have more than one.
export function SourceChoice() {
  const { sources, source } = useMusic();
  if (!(sources?.length > 1)) return null;
  const all = (label) => [{ value: null, label }, ...sources.map((s) => ({ value: s.id, label: s.name, ...(s.icon && { icon: () => <ServiceIcon service={s} size={16} /> }) }))];
  const options = all("Alles");
  const short = options.length <= 3 && options.every((o) => o.label.length <= 14);
  return short ? <Segmented label="Muziekdienst" value={source} options={options} onChange={chooseSource} /> : (
    <label className="music-player"><FolderSimple size={20} weight="fill" aria-hidden /><Select label="Muziekdienst" value={source} options={all("Alle diensten")} onChange={chooseSource} /></label>
  );
}

// ---- The start: search, the kinds, and a few rows ----
// Ordered by what was played last, so what you use is in front. Home Assistant does not say when that was (or if it ever was), so neither do we.
const ROWS = [
  ["playlist", KINDS.playlist, "last_played_desc"], ["album", KINDS.album, "last_played_desc"], ["album", "Nieuw in je bibliotheek", "timestamp_added_desc"],
  ["artist", KINDS.artist, "last_played_desc"], ["radio", KINDS.radio, "last_played_desc"], ["podcast", KINDS.podcast, "last_played_desc"], ["audiobook", KINDS.audiobook, "last_played_desc"],
];
const IN_ROW = 12;

export function MusicStart({ active = true }) {
  const { hass } = useHass();
  const { player } = useMusic();
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setText(query.trim()), query ? 450 : 0);
    return () => clearTimeout(t);
  }, [query]);
  if (isUnavailable(player)) return <Problem>Deze speler is nu niet bereikbaar.</Problem>;
  return (
    <>
      {canSearch(hass, player) && <SearchField value={query} onChange={setQuery} placeholder="Zoek muziek" />}
      <SourceChoice />
      {text && query ? <Results text={text} /> : isMusicAssistant(hass, player) ? <Rows active={active} /> : <Folder active={active} />}
    </>
  );
}

function Chips({ value, options, onChange, label }) {
  return <div className="music-chips" role="group" aria-label={label}>{options.map((o) => <button key={o.value ?? ""} type="button" aria-pressed={value === undefined ? undefined : o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>;
}

function Rows({ active }) {
  const { hass } = useHass();
  const { player, open, source, sources, ready } = useMusic();
  // One kind that fails does not take the others with it.
  const { data, failed, retry } = useLoad(active && ready ? `${player.entity_id}|${source}` : null, async () => {
    const all = await Promise.allSettled(ROWS.map(([kind, , order]) => libraryOf(hass, player, kind, { limit: IN_ROW, order, source })));
    if (all.every((x) => x.status === "rejected")) throw all[0].reason;
    return all.map((x) => x.value ?? []);
  });
  if (failed) return <Problem retry={retry} />;
  if (!data) return <Loading />;
  // With only a few albums, "new" would show the same ones again.
  const rows = ROWS.map(([kind, title, order], i) => ({ kind, title, order, items: data[i] })).filter((r) => r.items.length && (r.order !== "timestamp_added_desc" || r.items.length === IN_ROW));
  return (
    <>
      <Chips label="Soort muziek" options={Object.entries(KINDS).filter(([kind]) => kind === "track" || rows.some((r) => r.kind === kind)).map(([value, label]) => ({ value, label }))} onChange={open} />
      {!rows.length && <Problem>{source ? `Van ${sources.find((s) => s.id === source)?.name} staat er nog niets in je bibliotheek. Je kunt hierboven wel zoeken.` : "Je bibliotheek is nog leeg. Koppel een muziekdienst in Music Assistant, of zoek hierboven."}</Problem>}
      {rows.map((r) => (
        <Section key={r.title} title={r.title} action={r.order !== "timestamp_added_desc" && r.items.length === IN_ROW && <button type="button" className="music-all" aria-label={`Alle ${r.title.toLowerCase()}`} onClick={() => open(r.kind)}>Alles</button>}>
          <Strip items={r.items} />
        </Section>
      ))}
      <Glass className="list-group">
        <button type="button" className="list-row" onClick={() => open("more")}>
          <span className="list-row-icon" style={{ background: "var(--indigo)" }}><FolderSimple size={18} weight="fill" /></span>
          <span className="list-row-label">Bladeren per bron</span>
          <CaretRight size={14} weight="bold" className="list-row-chevron" />
        </button>
      </Glass>
    </>
  );
}

function Results({ text }) {
  const { hass } = useHass();
  const { player, source, ready } = useMusic();
  const [kind, setKind] = useState(null);
  const mass = isMusicAssistant(hass, player);
  const { data, failed, retry } = useLoad(ready ? `${player.entity_id}|${kind}|${text}|${source}` : null, () => searchMusic(hass, player, text, kind, source));
  return (
    <>
      {mass && <Chips label="Zoek in" value={kind} options={[{ value: null, label: "Alles" }, ...Object.entries(KINDS).map(([value, label]) => ({ value, label }))]} onChange={setKind} />}
      {failed ? <Problem retry={retry}>Zoeken is niet gelukt.</Problem> : !data ? <Loading /> : !data.length ? <p className="music-state">Niets gevonden voor "{text}".</p> : data.map((g) => (
        <Section key={g.kind ?? "all"} title={KINDS[g.kind]}>
          {!kind && GRID.includes(g.kind) ? <Strip items={g.items} /> : <Items items={g.items} />}
        </Section>
      ))}
    </>
  );
}

// ---- One kind, in pieces while you scroll ----
export function KindList({ kind }) {
  const { hass } = useHass();
  const { player, source, ready } = useMusic();
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setText(query.trim()), query ? 450 : 0);
    return () => clearTimeout(t);
  }, [query]);
  const get = (offset) => libraryOf(hass, player, kind, { offset, search: text, source });
  const key = `${player.entity_id}|${kind}|${text}|${source}`;
  const { data, failed, retry } = useLoad(ready ? key : null, () => get(0));
  const [more, setMore] = useState({ key: null }); // { key, items, done, failed }
  const extra = more.key === key ? more : { items: [], done: false };
  const busy = useRef(false);
  const end = useRef(null);
  const full = data?.length === PAGE && !extra.done;
  const next = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const items = await get(PAGE + extra.items.length);
      setMore({ key, items: [...extra.items, ...items], done: items.length < PAGE });
    } catch {
      setMore({ ...extra, key, failed: true });
    } finally {
      busy.current = false;
    }
  };
  const latest = useRef();
  latest.current = next;
  useEffect(() => {
    if (!full || extra.failed || !end.current || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver((seen) => seen.some((x) => x.isIntersecting) && latest.current(), { rootMargin: "600px" });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [key, full, extra.items.length, extra.failed]);
  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder={`Zoek in ${KINDS[kind].toLowerCase()}`} />
      <SourceChoice />
      {failed ? <Problem retry={retry} /> : !data ? <Loading /> : !data.length ? <p className="music-state">{text ? `Niets gevonden voor "${text}".` : "Hier staat nog niets."}</p> : <Items items={[...data, ...extra.items]} />}
      {extra.failed ? <Problem retry={() => setMore({ ...extra, failed: false })}>De rest kan nu niet opgehaald worden.</Problem> : full && <div ref={end}><Loading /></div>}
    </>
  );
}

// ---- An album, playlist, artist or folder. Without an item: the start of a player that is not Music Assistant ----
export function Folder({ item, active = true }) {
  const { hass } = useHass();
  const { player, play, busy, source, sources, ready } = useMusic();
  const only = item?.kind === "artist" ? source : null; // an artist can be at several services
  const { data, failed, retry } = useLoad(active && ready ? `${player.entity_id}|${item?.id ?? ""}|${only}` : null, () => openMusic(hass, player, item, only));
  const items = data?.items ?? [];
  const songs = items.length > 0 && items.every((x) => x.kind === "track" || x.kind === "episode");
  const artist = item?.artist || (item?.kind === "album" && songs && items.every((x) => x.artist === items[0].artist) ? items[0].artist : "");
  const canPlay = item && (data ? data.canPlay : item.canPlay);
  const pictured = item && ["album", "playlist", "artist"].includes(item.kind);
  // The page only knows the name; the cover comes from the first song that has one.
  const image = item?.image ?? items.find((x) => x.image)?.image ?? null;
  return (
    <>
      {pictured && (
        <header className="music-head">
          <Cover player={player} item={{ ...item, image: item.kind === "artist" ? item.image : image }} size={72} />
          <h1>{item.title}</h1>
          <p>{artist || KIND_TEXT[item.kind]}</p>
          {sourcesAt(item, sources).length > 0 && <p className="music-from"><Services list={sourcesAt(item, sources)} /></p>}
        </header>
      )}
      {canPlay && (
        <div className="music-play">
          <button type="button" className="is-main" disabled={Boolean(busy)} onClick={() => play(item)}><Play size={19} weight="fill" aria-hidden />Afspelen</button>
          <button type="button" disabled={Boolean(busy)} onClick={() => play(item, { shuffle: true })}><Shuffle size={19} weight="bold" aria-hidden />Willekeurig</button>
        </div>
      )}
      {failed ? <Problem retry={retry} /> : !data ? <Loading /> : !items.length ? <p className="music-state">Hier staat niets in.</p> : (
        item?.kind === "artist" ? <Section title="Albums"><Items items={items} /></Section> : <Items items={items} inside={songs ? { ...item, canPlay } : undefined} numbers={item?.kind === "album" && songs} />
      )}
    </>
  );
}
