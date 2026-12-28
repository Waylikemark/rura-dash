import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, X } from "@phosphor-icons/react";
import LevelSlider from "../controls/LevelSlider/LevelSlider.jsx";
import Cover from "../Music/Cover.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { setVolume } from "../../hass/actions.js";
import { clockText } from "../../hass/nowplaying.js";
import { TIMER_MINUTES, canChangeQueue, canStopAfterSong, changeQueue, hasVolume, joinSpeaker, leaderCanLeave, leaveGroup, moveMusic, setTimer, speakersOf, targetsOf, timerOf } from "../../hass/playerExtras.js";
import { entityName } from "../../hass/selectors.js";

const time = (d) => d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });

// What comes next. Tap a song to jump to it, the cross takes it out.
export function QueuePanel({ host, queue, say }) {
  const { hass } = useHass();
  const [busy, setBusy] = useState(null);
  const { data, failed, reload, more } = queue;
  const can = canChangeQueue(hass, host);
  const change = async (item, how) => {
    if (busy) return;
    setBusy(item.key);
    try {
      await changeQueue(hass, host, item, how);
    } catch (error) {
      console.error("Changing the queue failed", item, error);
      say(how === "play" ? "Afspelen is niet gelukt" : "Weghalen is niet gelukt", true);
    }
    await reload();
    setBusy(null);
  };
  if (failed) return <div className="player-empty" role="alert"><p>De wachtrij kan nu niet opgehaald worden.</p><button type="button" onClick={reload}>Opnieuw proberen</button></div>;
  if (!data) return <p className="player-empty" role="status">Laden…</p>;
  return (
    <>
      <h3>{data.loose ? "In de wachtrij" : "Hierna"}</h3>
      {!data.items.length && <p className="player-empty">Hierna staat er niets in de wachtrij.</p>}
      <ul className="player-queue">
        {data.items.map((x) => (
          <li key={x.key} className={busy === x.key ? "is-pending" : ""}>
            <button type="button" className="player-song" disabled={!can.play} aria-label={`${x.title} afspelen`} onClick={() => change(x, "play")}>
              <Cover player={host} item={x} />
              <span className="music-text"><b>{x.title}</b>{x.artist && <small>{x.artist}</small>}</span>
              {x.seconds > 0 && <em>{clockText(x.seconds)}</em>}
            </button>
            {can.remove && <button type="button" className="player-remove" aria-label={`${x.title} uit de wachtrij halen`} title="Weghalen" onClick={() => change(x, "remove")}><X size={16} weight="bold" /></button>}
          </li>
        ))}
      </ul>
      {data.total > data.items.length && data.items.length > 1 && <button type="button" className="player-wide" onClick={more}>Meer tonen</button>}
    </>
  );
}

// Which speakers play along, how loud each of them is, and moving the music. A tick is what Home Assistant reports; until then it is pending.
const JOIN_MS = 15_000;
export function SpeakersPanel({ host, say, follow }) {
  const { hass } = useHass();
  const [wanted, setWanted] = useState({}); // entity id -> true | false, until it is reported
  const [moving, setMoving] = useState(null);
  const timers = useRef({});
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);
  const rows = speakersOf(hass, host);
  const targets = targetsOf(hass, host);
  const forget = (id) => {
    clearTimeout(timers.current[id]);
    setWanted(({ [id]: _done, ...rest }) => rest);
  };
  useEffect(() => {
    for (const { e, joined } of rows) if (wanted[e.entity_id] === joined) forget(e.entity_id);
  });
  const toggle = async ({ e, joined }) => {
    const id = e.entity_id;
    if (wanted[id] != null) return;
    const no = () => (forget(id), say(joined ? `${entityName(e)} speelt nog mee` : `${entityName(e)} kan niet meespelen`, true));
    setWanted((w) => ({ ...w, [id]: !joined }));
    timers.current[id] = setTimeout(no, JOIN_MS);
    try {
      await (joined ? leaveGroup(hass, e) : joinSpeaker(hass, host, e));
    } catch (error) {
      console.error("Changing the group failed", id, error);
      no();
    }
  };
  const move = async (target) => {
    if (moving) return;
    setMoving(target.entity_id);
    try {
      await moveMusic(hass, host, target);
      say(`Verplaatst naar ${entityName(target)}`);
      follow(target);
    } catch (error) {
      console.error("Moving the music failed", target.entity_id, error);
      say("Verplaatsen is niet gelukt", true);
      setMoving(null);
    }
  };
  return (
    <>
      {rows.length > 0 && (
        <>
          <h3>Speelt mee</h3>
          <ul className="player-speakers">
            {rows.map((row) => {
              const { e, leads, joined } = row;
              const fixed = leads && !leaderCanLeave(hass, host);
              return (
                <li key={e.entity_id}>
                  <button type="button" role="checkbox" aria-checked={joined} disabled={fixed} className={`player-check ${wanted[e.entity_id] != null ? "is-pending" : ""}`} onClick={() => toggle(row)}>
                    <span className="player-tick" aria-hidden>{joined && <Check size={15} weight="bold" />}</span>
                    <span>{entityName(e)}</span>
                    {joined && hasVolume(e) && <em>{Math.round(e.attributes.volume_level * 100)}%</em>}
                  </button>
                  {joined && hasVolume(e) && <LevelSlider className="slim" label={`Volume ${entityName(e)}`} value={Math.round(e.attributes.volume_level * 100)} requested={e._requested?.volume} onChange={(p) => setVolume(hass, e, p)} />}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {targets.length > 0 && (
        <>
          <h3>Muziek verplaatsen naar</h3>
          <ul className="player-options">
            {targets.map((e) => <li key={e.entity_id}><button type="button" className={moving === e.entity_id ? "is-pending" : ""} onClick={() => move(e)}><span>{entityName(e)}</span><ArrowRight size={18} weight="bold" aria-hidden /></button></li>)}
          </ul>
        </>
      )}
      {!rows.length && !targets.length && <p className="player-empty">Er is geen andere luidspreker die mee kan spelen.</p>}
    </>
  );
}

// Stop by itself. Whether a timer runs is only here if Home Assistant reports it.
export function TimerPanel({ host, say, close }) {
  const { hass } = useHass();
  const [busy, setBusy] = useState(false);
  const timer = timerOf(hass, host);
  const set = async (minutes) => {
    if (busy) return;
    setBusy(true);
    try {
      await setTimer(hass, host, minutes);
      say(minutes == null ? "Slaaptimer uitgezet" : minutes === "song" ? "Stopt na dit nummer" : `Stopt over ${minutes} minuten`);
      close();
    } catch (error) {
      console.error("Setting the sleep timer failed", error);
      say("De slaaptimer is niet gelukt", true);
      setBusy(false);
    }
  };
  const options = [...TIMER_MINUTES.map((m) => [m, `${m} minuten`]), canStopAfterSong(hass, host) && ["song", "Na dit nummer"]].filter(Boolean);
  return (
    <>
      <h3>Slaaptimer</h3>
      {timer && <p className="player-note">{!timer.on ? "Er loopt geen slaaptimer." : timer.until ? `Stopt om ${time(timer.until)}.` : timer.mode === "end_of_chapter" ? "Stopt na dit hoofdstuk." : timer.mode === "end_of_item" ? "Stopt na dit nummer." : "Er loopt een slaaptimer."}</p>}
      <ul className="player-options">
        {options.map(([value, label]) => <li key={value}><button type="button" disabled={busy} onClick={() => set(value)}><span>{label}</span></button></li>)}
      </ul>
      {timer?.on !== false && <button type="button" className="player-wide" disabled={busy} onClick={() => set(null)}>Slaaptimer uitzetten</button>}
      {!timer && <p className="player-note">Deze speler meldt niet of er al een slaaptimer loopt.</p>}
    </>
  );
}
