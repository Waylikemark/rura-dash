import { useState } from "react";
import { MusicNotes } from "@phosphor-icons/react";

// The cover, as the player gives it. None, or it cannot be loaded: an icon.
export default function Artwork({ e, size = 20, icon: Icon = MusicNotes }) {
  const url = e.attributes.entity_picture;
  const [failed, setFailed] = useState(null);
  return url && failed !== url ? <img src={url} alt="" draggable={false} onError={() => setFailed(url)} /> : <span className="no-art"><Icon size={size} weight="fill" aria-hidden /></span>;
}
