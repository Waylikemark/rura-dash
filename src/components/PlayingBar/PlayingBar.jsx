import { SkipForward } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import Guard from "../Guard/Guard.jsx";
import Artwork from "../Player/Artwork.jsx";
import PlayButton from "../Player/PlayButton.jsx";
import { useDetail } from "../Detail/Detail.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { nextTrack } from "../../hass/actions.js";
import { fillsPlayer, nowPlaying, isTvSound, othersOf, playerCan, positionOf, stateWord, titleOf } from "../../hass/nowplaying.js";
import { entityName } from "../../hass/selectors.js";
import { useNow } from "../../hass/useNow.js";
import "./PlayingBar.css";

// Its own component, so the clock does not draw the rest again.
function Progress({ e }) {
  const now = useNow(1000);
  const at = positionOf(e, now.getTime());
  return at != null && <i className="playing-progress" aria-hidden><i style={{ transform: `scaleX(${at / e.attributes.media_duration})` }} /></i>;
}

function Item({ playing: { e, tile } }) {
  const { hass } = useHass();
  const detail = useDetail();
  const title = titleOf(e), artist = e.attributes.media_artist;
  const others = othersOf(e);
  const name = `${tile.name || entityName(e)}${others ? ` +${others}` : ""}`;
  return (
    <div className="playing-item">
      <button type="button" className="playing-open" aria-label={`${title ?? name}, speler openen`} onClick={() => (fillsPlayer(e) ? detail.openPlayer(tile) : detail.open(tile))}>
        <span className="playing-art"><Artwork e={e} /></span>
        <span className="playing-text"><b>{title ?? name}</b><small>{[stateWord(e), artist, title && name].filter(Boolean).join(" · ")}</small></span>
      </button>
      {!isTvSound(e) && <PlayButton e={e} size={24} className="playing-button" />}
      {playerCan(e).next && <button type="button" className="playing-button" aria-label="Volgende" title="Volgende" onClick={() => nextTrack(hass, e)}><SkipForward size={22} weight="fill" /></button>}
      <Progress e={e} />
    </div>
  );
}

// What plays, floating above the tab bar on every tab (nowplaying.js says when). More than one: swipe sideways, the dots say how many.
export default function PlayingBar({ playing }) {
  if (!playing.length) return null;
  return (
    <Glass strong className="playing-bar" role="region" aria-label="Speelt nu">
      <div className="playing-track">
        {playing.map((x) => <Guard key={x.e.entity_id} name={x.e.entity_id} watch={[x.e]}><Item playing={x} /></Guard>)}
      </div>
      {playing.length > 1 && <span className="playing-more" aria-hidden>{playing.map((x) => <i key={x.e.entity_id} />)}</span>}
    </Glass>
  );
}

// The players for the bar. Looks again every half minute, because a paused player leaves after a while.
export function usePlaying(tabs) {
  const { hass } = useHass();
  const now = useNow();
  return nowPlaying(hass, tabs, Math.max(now.getTime(), Date.now()));
}
