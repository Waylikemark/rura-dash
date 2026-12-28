import { MusicNotes, Power, SkipBack, SkipForward, SpeakerHifi, SpeakerHigh } from "@phosphor-icons/react";
import Artwork from "../Player/Artwork.jsx";
import PlayButton from "../Player/PlayButton.jsx";
import LevelSlider from "../controls/LevelSlider/LevelSlider.jsx";
import Select from "../controls/Select/Select.jsx";
import OnOffButtons from "./OnOffButtons.jsx";
import RemotePad from "./RemotePad.jsx";
import VolumeButtons from "./VolumeButtons.jsx";
import { useDetail } from "./Detail.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNavigate } from "../../hass/navigation.js";
import { musicPath } from "../../pages/MusicPage.jsx";
import { nextTrack, previousTrack, selectSource, setPower, setVolume } from "../../hass/actions.js";
import { appOf, isStreamer, remoteOf, sourcesOf } from "../../hass/appletv.js";
import { musicPlayerOf } from "../../hass/music.js";
import { fillsPlayer, isTvSound, isVideo, othersOf, playerCan, stateWord, titleOf } from "../../hass/nowplaying.js";
import { hostOf, speakersOf, targetsOf } from "../../hass/playerExtras.js";
import { isAssumed, isPlayerOn, mediaCan, stepsVolume } from "../../hass/selectors.js";
import "./MediaControls.css";

const withTitle = (e) => Boolean(e.attributes.media_title) && ["playing", "paused", "buffering", "idle"].includes(e.state);

// The top of the sheet of a media player: what plays is the title, with the player below it. A tap opens the large player,
// if that has more to show.
// Nothing with a name plays: the player is the title, with its state. status: that state, in words.
export function MediaHead({ e, label, icon: Icon, status, onOpen }) {
  const { hass } = useHass();
  const titled = withTitle(e);
  const others = othersOf(e);
  const a = e.attributes;
  const below = titled ? [stateWord(e), a.media_series_title ?? (isVideo(hass, e) ? null : a.media_artist), `${label}${others ? ` +${others}` : ""}`].filter(Boolean).join(" · ") : status;
  const inside = (
    <>
      <span className="media-art">{titled ? <Artwork e={e} size={26} /> : <span className="no-art"><Icon size={26} weight="fill" aria-hidden /></span>}</span>
      <span className="media-text"><h2>{titled ? titleOf(e) : label}</h2><p>{below}</p></span>
    </>
  );
  const power = mediaCan(e).power && !isAssumed(e);
  const on = isPlayerOn(e);
  return (
    <>
      {titled && fillsPlayer(e) ? <button type="button" className="media-head" title="Speler openen" onClick={onOpen}>{inside}</button> : <div className="media-head">{inside}</div>}
      {power && (
        <button
          type="button" role="switch" aria-checked={on} aria-label={on ? "Uitzetten" : "Aanzetten"} title={on ? "Uitzetten" : "Aanzetten"}
          className={`media-power ${on ? "is-on" : ""} ${e._requested?.power != null ? "is-pending" : ""}`} onClick={() => setPower(hass, e, !on)}
        >
          <Power size={21} weight="bold" />
        </button>
      )}
    </>
  );
}

// Below it, in the same order as every other sheet: the large upright surface (volume, or the remote of a streaming box), the buttons, and
// then where to go from here. Only what Home Assistant offers for this player.
export default function MediaControls({ e, tile }) {
  const { hass } = useHass();
  const detail = useDetail();
  const navigate = useNavigate();
  const can = playerCan(e);
  const volume = mediaCan(e).volume && e.attributes.volume_level != null;
  const steps = stepsVolume(e);
  const remote = remoteOf(hass, e, tile);
  const active = withTitle(e) || ["playing", "paused", "buffering"].includes(e.state);
  const video = active && isVideo(hass, e);
  const sources = sourcesOf(e);
  const source = appOf(e);
  const what = isStreamer(hass, e) ? "App" : "Bron";
  const music = musicPlayerOf(hass, e, tile);
  const host = hostOf(hass, e, tile);
  const speakers = (!video || isTvSound(e)) && (speakersOf(hass, host).length > 0 || targetsOf(hass, host).length > 0);
  const ways = [sources.length > 0, music, speakers].filter(Boolean).length;
  return (
    <>
      {mediaCan(e).power && isAssumed(e) && (
        <OnOffButtons on={e.state === "unknown" ? null : isPlayerOn(e)} label="Aan of uit" pending={e._requested?.power != null} onChoose={(on) => setPower(hass, e, on)} />
      )}
      {volume && (
        <div className="detail-control">
          <LevelSlider
            className="tall" orientation="vertical" label="Volume" value={Math.round(e.attributes.volume_level * 100)} requested={e._requested?.volume}
            onChange={(p) => setVolume(hass, e, p)} content={() => <span className="slider-content"><SpeakerHigh size={34} weight="fill" /></span>}
          />
        </div>
      )}
      {remote && <RemotePad e={e} remote={remote} volume={steps} />}
      {!remote && active && !isTvSound(e) && (
        <div className="media-buttons">
          {can.previous && <button type="button" aria-label="Vorige" title="Vorige" onClick={() => previousTrack(hass, e)}><SkipBack size={28} weight="fill" /></button>}
          <PlayButton e={e} size={28} className="is-play" />
          {can.next && <button type="button" aria-label="Volgende" title="Volgende" onClick={() => nextTrack(hass, e)}><SkipForward size={28} weight="fill" /></button>}
        </div>
      )}
      {steps && !remote && <VolumeButtons e={e} />}
      {ways > 0 && (
        <div className={`media-ways ${ways > 2 ? "is-many" : ""}`}>
          {sources.length > 0 && (
            <Select
              className={e._requested?.source ? "is-pending" : ""} label={what} value={sources.includes(source) ? source : null} placeholder={source ?? what} disabled={e._requested?.source != null}
              options={sources.map((s) => ({ value: s, label: s }))} onChange={(v) => selectSource(hass, e, v)}
            />
          )}
          {music && <button type="button" onClick={() => (detail.close(), navigate(musicPath(music.entity_id)))}><MusicNotes size={18} weight="fill" aria-hidden />Muziek</button>}
          {speakers && <button type="button" onClick={(ev) => detail.openPlayer(tile, { view: "speakers", from: ev.currentTarget.closest(".detail-sheet") })}><SpeakerHifi size={18} weight="fill" aria-hidden />Luidsprekers</button>}
        </div>
      )}
    </>
  );
}
