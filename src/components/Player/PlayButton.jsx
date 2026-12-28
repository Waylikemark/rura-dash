import { Pause, Play, Stop } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import { playPause, stopPlayer } from "../../hass/actions.js";
import { playerCan } from "../../hass/nowplaying.js";

// Play and pause. A player that plays but cannot pause (some radio) gets stop. The icon is the state that was reported, never what was asked.
export default function PlayButton({ e, size, className = "", Tag = "button" }) {
  const { hass } = useHass();
  const playing = e.state === "playing";
  const can = playerCan(e);
  const stops = playing && !can.pause && can.stop;
  const Icon = stops ? Stop : playing ? Pause : Play;
  const label = stops ? "Stoppen" : playing ? "Pauzeren" : "Afspelen";
  return (
    <Tag {...(Tag === "button" ? {} : { as: "button" })} type="button" className={`${className} ${e._requested?.playing != null ? "is-pending" : ""}`} aria-label={label} title={label} onClick={() => (stops ? stopPlayer : playPause)(hass, e)}>
      <Icon size={size} weight="fill" />
    </Tag>
  );
}
