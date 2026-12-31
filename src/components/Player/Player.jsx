import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CaretDown, Heart, MoonStars, MusicNotes, Queue, Repeat, RepeatOnce, Shuffle, SkipBack, SkipForward, SlidersHorizontal, SpeakerHifi, SpeakerSimpleHigh, SpeakerSimpleLow } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import GlassButton from "../GlassButton/GlassButton.jsx";
import LevelSlider from "../controls/LevelSlider/LevelSlider.jsx";
import VolumeButtons from "../Detail/VolumeButtons.jsx";
import { useDetail } from "../Detail/Detail.jsx";
import { morph } from "../Detail/morph.js";
import { usePullDown } from "../Detail/usePullDown.js";
import Artwork from "./Artwork.jsx";
import PlayButton from "./PlayButton.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { nextTrack, previousTrack, seekTo, setRepeat, setShuffle, setVolume } from "../../hass/actions.js";
import { isMusicAssistant, musicPlayerOf } from "../../hass/music.js";
import { ServiceIcon } from "../Music/ServiceIcon.jsx";
import { sourceName, useSources } from "../../hass/musicSources.js";
import { useNavigate } from "../../hass/navigation.js";
import { musicPath } from "../../pages/MusicPage.jsx";
import { NEXT_REPEAT, clockText, coverOf, isTvSound, isVideo, othersOf, playerCan, positionOf, stateWord, titleOf } from "../../hass/nowplaying.js";
import { entityName, mediaCan, stepsVolume } from "../../hass/selectors.js";
import { favoriteButtonOf, favoriteOf, hostOf, setFavorite, speakersOf, targetsOf, timerOf, timerPlayerOf } from "../../hass/playerExtras.js";
import { SpeakersPanel, TimerPanel } from "./Panels.jsx";
import QueuePanel from "./QueuePanel.jsx";
import { useQueue } from "./useQueue.js";
import { useNow } from "../../hass/useNow.js";
import "./Player.css";

const OWN_GESTURE = 'button, a, [role="slider"], .player-panel';

// Where it is in the song. Dragging shows the time under your finger; only when you let go it jumps there. A player that cannot jump, or
// something without an end (radio), gets a line or nothing.
function Progress({ e, can }) {
  const { hass } = useHass();
  const now = useNow(1000);
  const [preview, setPreview] = useState(null);
  const at = positionOf(e, now.getTime());
  if (at == null) return null;
  const length = e.attributes.media_duration;
  const shown = preview ?? at;
  return (
    <div className="player-progress">
      <LevelSlider
        className="slim" label="Voortgang" value={at} max={length} keyStep={10} format={(v) => `${clockText(v)} van ${clockText(length)}`}
        disabled={!can.seek} requested={e._requested?.seek} onPreview={setPreview} onChange={(s) => seekTo(hass, e, s)}
      />
      <div className="player-times" aria-hidden><span>{clockText(shown)}</span><span>−{clockText(length - Math.floor(shown))}</span></div>
    </div>
  );
}

function Volume({ e }) {
  const { hass } = useHass();
  if (mediaCan(e).volume && e.attributes.volume_level != null) {
    return (
      <div className="player-volume">
        <SpeakerSimpleLow size={18} weight="fill" aria-hidden />
        <LevelSlider className="slim" label="Volume" value={Math.round(e.attributes.volume_level * 100)} requested={e._requested?.volume} onChange={(p) => setVolume(hass, e, p)} />
        <SpeakerSimpleHigh size={18} weight="fill" aria-hidden />
      </div>
    );
  }
  return stepsVolume(e) ? <VolumeButtons e={e} /> : null;
}

// Makes what plays a favorite, or takes it back. Filled only if Music Assistant says it is one; until we know, it cannot be pressed.
// queue: of useQueue. Without one we do not know what plays, but the button of Music Assistant does.
function Favorite({ host, button, queue, say }) {
  const { hass } = useHass();
  const { data } = queue;
  const now = data?.now, uri = now?.uri ?? null;
  const waits = queue.has && !data && !queue.failed;
  const [busy, setBusy] = useState(false);
  const [known, setKnown] = useState({}); // { uri, is, direct }
  const turn = useRef(0); // an answer that comes late does not replace a newer one
  const ask = async () => {
    const mine = ++turn.current;
    const answer = await favoriteOf(hass, host, data).catch((error) => (console.error("Asking for the favorites failed", error), { is: null, direct: false }));
    if (mine === turn.current) setKnown({ uri, ...answer });
    return answer;
  };
  useEffect(() => {
    if (!waits && !busy) ask();
    return () => void turn.current++;
  }, [now, waits]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = !waits && known.uri === uri;
  const is = ready && known.is === true;
  const press = async () => {
    if (is && !known.direct) return say("Weghalen kan vanaf Music Assistant 2.12", true);
    turn.current++;
    setBusy(true);
    try {
      const answer = await setFavorite(hass, host, button, data, known.direct, !is);
      setKnown({ uri, ...answer });
      if (answer.is === is) say(is ? "Weghalen is niet gelukt" : "Music Assistant heeft het niet opgeslagen", true);
      else say(is ? "Uit je favorieten gehaald" : "Toegevoegd aan je favorieten");
    } catch (error) {
      console.error("Changing a favorite failed", error);
      // Music Assistant keeps it first and then tells the service: that can go wrong halfway.
      const after = await ask();
      if (after.is === !is) say(is ? "Alleen weg in Music Assistant, niet bij de muziekdienst" : "Alleen opgeslagen in Music Assistant, niet bij de muziekdienst", true);
      else say(is ? "Weghalen is niet gelukt" : "Favoriet maken is niet gelukt", true);
    }
    setBusy(false);
  };
  const label = is ? "Uit favorieten halen" : "Favoriet maken";
  return <button type="button" className={`player-heart ${is ? "is-on" : ""} ${busy || !ready ? "is-pending" : ""}`} aria-pressed={is} aria-label={label} title={label} disabled={busy || !ready} onClick={press}><Heart size={24} weight={is ? "fill" : "bold"} /></button>;
}

const REPEAT_TEXT = { off: "Herhalen: uit", all: "Herhalen: alles", one: "Herhalen: dit nummer" };

// What plays, large, in the colors of its cover. For every media player; what a player does not support is not there.
// view: what it opens with, see Large.
export default function Player({ tile, view, from, close }) {
  const { hass } = useHass();
  const detail = useDetail();
  const navigate = useNavigate();
  const { root, sheet, dismiss, handlers } = usePullDown(close, OWN_GESTURE);
  const [movedTo, setMovedTo] = useState(null); // the music went to another speaker: this screen goes along
  const e = hass.states[movedTo ?? tile.entity];
  return e ? <Large {...{ hass, detail, navigate, root, sheet, dismiss, handlers, e, setMovedTo }} opensWith={view} from={from} tile={movedTo ? { entity: movedTo } : tile} /> : null;
}

function Large({ hass, detail, navigate, root, sheet, dismiss, handlers, e, tile, opensWith, from: before, setMovedTo }) {
  const [view, setView] = useState(opensWith ?? null); // null (the cover) | "queue" | "speakers" | "timer"
  const [notice, setNotice] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => morph(root.current, sheet.current, before), []); // eslint-disable-line react-hooks/exhaustive-deps
  const say = (text, isProblem) => {
    clearTimeout(timer.current);
    setNotice({ text, isProblem });
    timer.current = setTimeout(() => setNotice(null), isProblem ? 5000 : 2500);
  };
  const a = e.attributes;
  const title = titleOf(e), cover = coverOf(e);
  // Watching something: then nothing here is about the music that this player could play too.
  const video = Boolean(title) && e.state !== "idle" && isVideo(hass, e);
  const can = playerCan(e);
  const host = hostOf(hass, e, tile);
  const queue = useQueue(host);
  const timerPlayer = timerPlayerOf(hass, host);
  const heart = title && !video ? favoriteButtonOf(hass, host) : null;
  const tabs = [
    !video && queue.has && ["queue", "Wachtrij", Queue],
    (speakersOf(hass, host).length > 0 || targetsOf(hass, host).length > 0) && ["speakers", "Luidsprekers", SpeakerHifi],
    !video && timerPlayer && ["timer", timerOf(hass, timerPlayer)?.on ? "Timer aan" : "Slaaptimer", MoonStars],
  ].filter(Boolean);
  const shown = tabs.some(([key]) => key === view) ? view : null;
  const source = video ? null : musicPlayerOf(hass, e, tile);
  const others = othersOf(e);
  const name = `${tile.name || entityName(e)}${others ? ` +${others}` : ""}`;
  const below = [a.media_artist ?? a.media_series_title, stateWord(e)].filter(Boolean).join(" · ");
  const album = a.media_album_name || a.media_playlist || a.media_channel || a.app_name;
  const via = !video && title && queue.data?.via;
  const { list: services } = useSources(hass, host.entity_id, Boolean(via) && isMusicAssistant(hass, host));
  const service = via && services?.length > 1 ? { name: sourceName(via, services), ...services.find((s) => s.id === via) } : null;
  const repeat = a.repeat;
  return (
    <div className="detail" ref={root}>
      <div className="detail-backdrop" onClick={() => dismiss()} />
      <div ref={sheet} className={`detail-sheet player ${shown ? "has-panel" : ""}`} style={{ "--sheet-t": 1 }} role="dialog" aria-modal="true" aria-label={`Speler ${name}`} {...handlers}>
        <div className="player-back" aria-hidden>{cover && title && <img key={cover} src={cover} alt="" />}</div>
        <span className="detail-grabber" aria-hidden />
        <div className="player-top">
          <GlassButton icon={CaretDown} label="Sluiten" onClick={() => dismiss()} />
          <p><b>{name}</b>{((album && album !== title) || service) && <span>{album !== title && album}{album && album !== title && service && " · "}{service && <><ServiceIcon service={service} size={14} />{service.name}</>}</span>}</p>
          <GlassButton icon={SlidersHorizontal} label="Alle bediening" onClick={() => detail.open(tile, sheet.current)} />
        </div>
        {shown ? (
          <div className="player-panel" key={shown}>
            {shown === "queue" && <QueuePanel host={host} queue={queue} say={say} />}
            {shown === "speakers" && <SpeakersPanel host={host} say={say} follow={(target) => (setView(null), setMovedTo(target.entity_id))} />}
            {shown === "timer" && <TimerPanel host={timerPlayer} say={say} close={() => setView(null)} />}
          </div>
        ) : <div className={`player-art ${isVideo(hass, e) ? "is-video" : ""}`}><div>{title ? <Artwork e={e} size={84} /> : <Artwork e={{ attributes: {} }} size={84} />}</div></div>}
        <div className="player-controls">
          <div className="player-title">
            {shown && title && <span className="playing-art"><Artwork e={e} /></span>}
            <div><h2>{title ?? (e.state === "playing" ? "Speelt" : "Er speelt niets")}</h2><p>{below}</p></div>
            {heart && <Favorite host={host} button={heart} queue={queue} say={say} />}
          </div>
          {title && !shown && <Progress key={`${title}|${a.media_duration}`} e={e} can={can} />}
          {!isTvSound(e) && <div className="player-buttons">
            {can.shuffle && !video && (
              <button type="button" className={`player-mode ${a.shuffle ? "is-on" : ""} ${e._requested?.shuffle != null ? "is-pending" : ""}`} aria-pressed={a.shuffle} aria-label="Willekeurig" title="Willekeurig" onClick={() => setShuffle(hass, e, !a.shuffle)}>
                <Shuffle size={22} weight="bold" />
              </button>
            )}
            {can.previous && <button type="button" aria-label="Vorige" title="Vorige" onClick={() => previousTrack(hass, e)}><SkipBack size={34} weight="fill" /></button>}
            <PlayButton e={e} size={38} className="player-play" Tag={Glass} />
            {can.next && <button type="button" aria-label="Volgende" title="Volgende" onClick={() => nextTrack(hass, e)}><SkipForward size={34} weight="fill" /></button>}
            {can.repeat && !video && (
              <button type="button" className={`player-mode ${repeat !== "off" ? "is-on" : ""} ${e._requested?.repeat != null ? "is-pending" : ""}`} aria-label={REPEAT_TEXT[repeat] ?? "Herhalen"} title={REPEAT_TEXT[repeat] ?? "Herhalen"} onClick={() => setRepeat(hass, e, NEXT_REPEAT[repeat] ?? "off")}>
                {repeat === "one" ? <RepeatOnce size={22} weight="bold" /> : <Repeat size={22} weight="bold" />}
              </button>
            )}
          </div>}
          {!shown && <Volume e={e} />}
          {(source || tabs.length > 0) && (
            <div className="player-foot">
              {source && <button type="button" onClick={() => dismiss(() => navigate(musicPath(source.entity_id)))}><MusicNotes size={22} weight="fill" aria-hidden />Muziek</button>}
              {tabs.map(([key, label, Icon]) => <button key={key} type="button" aria-pressed={shown === key} onClick={() => setView(shown === key ? null : key)}><Icon size={22} weight="fill" aria-hidden />{label}</button>)}
            </div>
          )}
        </div>
        <div className="player-notice" role="status">{notice && <span className={notice.isProblem ? "is-problem" : ""}>{notice.text}</span>}</div>
      </div>
    </div>
  );
}
