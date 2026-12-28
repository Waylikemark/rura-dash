import { CaretLeft } from "@phosphor-icons/react";
import GlassButton from "../components/GlassButton/GlassButton.jsx";
import Guard from "../components/Guard/Guard.jsx";
import Page from "../components/Page/Page.jsx";
import PlayingBar, { usePlaying } from "../components/PlayingBar/PlayingBar.jsx";
import { Folder, KindList, MusicProvider, MusicStart, PlayerChoice, Problem } from "../components/Music/Library.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { KINDS, defaultMusicPlayer, itemOf, rememberPlayer } from "../hass/music.js";
import { tabsFrom } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";

export const musicPath = (entityId, ...steps) => `/music/${[entityId, ...steps].map(encodeURIComponent).join("/")}`;

// The music library of one player: the start, a kind, or an item. steps: the way you came (hass/music.js), the last one is what you see.
export default function MusicPage({ entityId, steps }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const parent = steps.length ? musicPath(entityId, ...steps.slice(0, -1)) : "/";
  const back = useGoBack(parent);
  const player = hass.states[entityId] ?? defaultMusicPlayer(hass);
  const here = { groups: [{ tiles: player ? [{ id: "music", entity: player.entity_id }] : [] }] };
  const playing = usePlaying([...tabsFrom(useSettings().values), here]); // also a player that is on no tab: you are looking at it now
  const step = steps.at(-1);
  const item = step?.startsWith("~") ? itemOf(step) : null;
  const pictured = item && ["album", "playlist", "artist"].includes(item.kind);
  const title = item?.title ?? KINDS[step] ?? (step === "more" ? "Bladeren per bron" : "Muziek");
  const choose = (id) => {
    rememberPlayer(id);
    navigate(musicPath(id), { replace: true });
  };
  return (
    <div className="music-page">
      <Page title={title} hero={pictured ? <span /> : undefined} leading={<GlassButton icon={CaretLeft} label="Terug" onClick={() => back()} />}>
        {!player ? <Problem>Er is geen speler waarmee je muziek kunt kiezen.</Problem> : (
          <MusicProvider player={player} open={(next) => navigate(musicPath(player.entity_id, ...steps, next))}>
            {!step && <PlayerChoice player={player} onChange={choose} />}
            {!step ? <MusicStart key={player.entity_id} /> : KINDS[step] ? <KindList kind={step} /> : step === "more" ? <Folder /> : item ? <Folder item={item} /> : <Problem>Dit bestaat niet meer.</Problem>}
          </MusicProvider>
        )}
      </Page>
      <div className="bars is-low"><Guard name="what plays" watch={[playing.length]} fallback={null}><PlayingBar playing={playing} /></Guard></div>
    </div>
  );
}
