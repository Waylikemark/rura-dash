import { useState } from "react";
import { CaretDown, MusicNotes, Repeat, RepeatOnce, Shuffle, SkipBack, SkipForward, SlidersHorizontal, SpeakerSimpleHigh, SpeakerSimpleLow } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import GlassButton from "../GlassButton/GlassButton.jsx";
import LevelSlider from "../controls/LevelSlider/LevelSlider.jsx";
import VolumeButtons from "../Detail/VolumeButtons.jsx";
import { useDetail } from "../Detail/Detail.jsx";
import { usePullDown } from "../Detail/usePullDown.js";
import Artwork from "./Artwork.jsx";
import PlayButton from "./PlayButton.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { nextTrack, previousTrack, seekTo, setRepeat, setShuffle, setVolume } from "../../hass/actions.js";
import { musicPlayerOf } from "../../hass/music.js";
import { useNavigate } from "../../hass/navigation.js";
import { musicPath } from "../../pages/MusicPage.jsx";
import { NEXT_REPEAT, clockText, isVideo, othersOf, playerCan, positionOf, stateWord } from "../../hass/nowplaying.js";
import { entityName, mediaCan, stepsVolume } from "../../hass/selectors.js";
import { useNow } from "../../hass/useNow.js";
import "./Player.css";

const OWN_GESTURE = 'button, a, [role="slider"]';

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
        className="slim" label="Plek in het nummer" value={at} max={length} keyStep={10} format={(v) => `${clockText(v)} van ${clockText(length)}`}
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

const REPEAT_TEXT = { off: "Herhalen: uit", all: "Herhalen: alles", one: "Herhalen: dit nummer" };

// What plays, large, in the colors of its cover. For every media player; what a player does not support is not there.
export default function Player({ tile, close }) {
  const { hass } = useHass();
  const detail = useDetail();
  const navigate = useNavigate();
  const { root, sheet, dismiss, handlers } = usePullDown(close, OWN_GESTURE);
  const e = hass.states[tile.entity];
  if (!e) return null;
  const a = e.attributes;
  const can = playerCan(e);
  const source = musicPlayerOf(hass, e, tile);
  const others = othersOf(e);
  const name = `${tile.name || entityName(e)}${others ? ` +${others}` : ""}`;
  const title = a.media_title;
  const below = [a.media_artist ?? a.media_series_title, stateWord(e)].filter(Boolean).join(" · ");
  const from = a.media_album_name || a.media_playlist || a.media_channel || a.app_name;
  const repeat = a.repeat;
  return (
    <div className="detail" ref={root}>
      <div className="detail-backdrop" onClick={() => dismiss()} />
      <div ref={sheet} className="detail-sheet player" style={{ "--sheet-t": 1 }} role="dialog" aria-modal="true" aria-label={`Speler ${name}`} {...handlers}>
        <div className="player-back" aria-hidden>{a.entity_picture && title && <img key={a.entity_picture} src={a.entity_picture} alt="" />}</div>
        <span className="detail-grabber" aria-hidden />
        <div className="player-top">
          <GlassButton icon={CaretDown} label="Sluiten" onClick={() => dismiss()} />
          <p><b>{name}</b>{from && from !== title && <span>{from}</span>}</p>
          <GlassButton icon={SlidersHorizontal} label="Alle bediening" onClick={() => dismiss(() => detail.open(tile))} />
        </div>
        <div className={`player-art ${isVideo(hass, e) ? "is-video" : ""}`}><div>{title ? <Artwork e={e} size={84} /> : <Artwork e={{ attributes: {} }} size={84} />}</div></div>
        <div className="player-controls">
          <div className="player-title"><h2>{title ?? "Er speelt niets"}</h2><p>{below}</p></div>
          {title && <Progress key={`${title}|${a.media_duration}`} e={e} can={can} />}
          <div className="player-buttons">
            {can.shuffle && (
              <button type="button" className={`player-mode ${a.shuffle ? "is-on" : ""} ${e._requested?.shuffle != null ? "is-pending" : ""}`} aria-pressed={a.shuffle} aria-label="Willekeurig" title="Willekeurig" onClick={() => setShuffle(hass, e, !a.shuffle)}>
                <Shuffle size={22} weight="bold" />
              </button>
            )}
            {can.previous && <button type="button" aria-label="Vorige" title="Vorige" onClick={() => previousTrack(hass, e)}><SkipBack size={34} weight="fill" /></button>}
            <PlayButton e={e} size={38} className="player-play" Tag={Glass} />
            {can.next && <button type="button" aria-label="Volgende" title="Volgende" onClick={() => nextTrack(hass, e)}><SkipForward size={34} weight="fill" /></button>}
            {can.repeat && (
              <button type="button" className={`player-mode ${repeat !== "off" ? "is-on" : ""} ${e._requested?.repeat != null ? "is-pending" : ""}`} aria-label={REPEAT_TEXT[repeat] ?? "Herhalen"} title={REPEAT_TEXT[repeat] ?? "Herhalen"} onClick={() => setRepeat(hass, e, NEXT_REPEAT[repeat] ?? "off")}>
                {repeat === "one" ? <RepeatOnce size={22} weight="bold" /> : <Repeat size={22} weight="bold" />}
              </button>
            )}
          </div>
          <Volume e={e} />
          {source && <button type="button" className="glass player-music" onClick={() => dismiss(() => navigate(musicPath(source.entity_id)))}><MusicNotes size={20} weight="fill" aria-hidden />Muziek kiezen</button>}
        </div>
      </div>
    </div>
  );
}

// In the detail sheet: the way to the music library.
export function ChooseMusic({ e, tile }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const detail = useDetail();
  const source = musicPlayerOf(hass, e, tile);
  if (!source) return null;
  return <div className="detail-buttons"><button type="button" onClick={() => (detail.close(), navigate(musicPath(source.entity_id)))}><MusicNotes size={20} weight="fill" aria-hidden />Muziek kiezen</button></div>;
}

// In the detail sheet: what plays, as the way to the large player.
export function PlayingNow({ e, tile }) {
  const detail = useDetail();
  if (!e.attributes.media_title || !["playing", "paused", "buffering", "idle"].includes(e.state)) return null;
  return (
    <button type="button" className="playing-now" onClick={() => detail.openPlayer(tile)}>
      <span className="playing-art"><Artwork e={e} /></span>
      <span className="playing-text"><b>{e.attributes.media_title}</b><small>{[stateWord(e), e.attributes.media_artist].filter(Boolean).join(" · ")}</small></span>
      <CaretDown size={14} weight="bold" aria-hidden style={{ transform: "rotate(180deg)" }} />
    </button>
  );
}
