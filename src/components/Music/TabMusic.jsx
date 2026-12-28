import { useRef, useState } from "react";
import { MusicProvider, MusicStart, PlayerChoice, Problem } from "./Library.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNavigate } from "../../hass/navigation.js";
import { defaultMusicPlayer, rememberPlayer } from "../../hass/music.js";
import { musicPath } from "../../pages/MusicPage.jsx";

// The music library on a tab. choice: the player of the settings of the tab, "" = automatic. Another one you pick here counts until the
// dashboard is loaded again. Only gets something once you have been on the tab.
export default function TabMusic({ choice, active }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const [picked, setPicked] = useState(null);
  const automatic = useRef(null); // not another player because something starts to play while you are browsing
  const seen = useRef(false);
  if (active) seen.current = true;
  if (!hass.states[automatic.current]) automatic.current = defaultMusicPlayer(hass)?.entity_id ?? null;
  const player = hass.states[picked] ?? hass.states[choice] ?? hass.states[automatic.current];
  if (!player) return <Problem>Er is geen speler waarmee je muziek kunt kiezen. Voeg in Home Assistant bijvoorbeeld Music Assistant toe.</Problem>;
  return (
    <MusicProvider player={player} open={(step) => navigate(musicPath(player.entity_id, step))}>
      <PlayerChoice player={player} onChange={(id) => (rememberPlayer(id), setPicked(id))} />
      <MusicStart key={player.entity_id} active={seen.current} />
    </MusicProvider>
  );
}
