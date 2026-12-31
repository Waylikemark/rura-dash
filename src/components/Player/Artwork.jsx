import { useState } from "react";
import { MusicNotes, Television } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import { coverOf, isVideo } from "../../hass/nowplaying.js";

// The cover, as the player gives it. None, or it cannot be loaded: an icon, a tv for what you watch.
export default function Artwork({ e, size = 20, icon }) {
  const { hass } = useHass();
  const Icon = icon ?? (isVideo(hass, e) ? Television : MusicNotes);
  const url = coverOf(e);
  const [failed, setFailed] = useState(null);
  return url && failed !== url ? <img src={url} alt="" draggable={false} onError={() => setFailed(url)} /> : <span className="no-art"><Icon size={size} weight="fill" aria-hidden /></span>;
}
