import { useEffect, useRef, useState } from "react";
import { Books, FolderSimple, MicrophoneStage, MusicNotes, Playlist, Radio, User, VinylRecord } from "@phosphor-icons/react";
import { configEntryOf } from "../../hass/appletv.js";
import { useHass } from "../../hass/HassContext.jsx";
import { fetchCover, isLocalCover } from "../../hass/music.js";

const ICONS = { artist: User, album: VinylRecord, playlist: Playlist, radio: Radio, podcast: MicrophoneStage, episode: MicrophoneStage, audiobook: Books, directory: FolderSimple, folder: FolderSimple };

// The cover of something in the library, only fetched once it comes into view. None, or it fails: an icon for what it is.
export default function Cover({ player, item, size = 24 }) {
  const { hass } = useHass();
  const box = useRef(null);
  const [near, setNear] = useState(false);
  const [local, setLocal] = useState(null); // { url, src }
  const [failed, setFailed] = useState(null);
  const url = item.image;
  const throughHome = isLocalCover(url);
  useEffect(() => {
    if (near || !box.current) return;
    if (typeof IntersectionObserver === "undefined") return setNear(true);
    const watch = new IntersectionObserver((seen) => seen.some((x) => x.isIntersecting) && setNear(true), { rootMargin: "300px" });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [near]);
  useEffect(() => {
    if (!near || !throughHome) return;
    let current = true;
    configEntryOf(hass, player.entity_id)
      .then((entry) => fetchCover(hass, entry, url))
      .then((src) => current && setLocal({ url, src }), () => current && setFailed(url));
    return () => void (current = false);
  }, [near, url]); // eslint-disable-line react-hooks/exhaustive-deps
  const src = !near || !url || failed === url ? null : throughHome ? local?.url === url && local.src : url;
  const Icon = ICONS[item.kind] ?? (item.canOpen && !item.canPlay ? FolderSimple : MusicNotes);
  return (
    <span ref={box} className={`music-cover ${item.kind === "artist" ? "is-round" : ""}`} aria-hidden>
      {src ? <img src={src} alt="" decoding="async" draggable={false} onError={() => setFailed(url)} /> : <Icon size={size} weight="fill" />}
    </span>
  );
}
