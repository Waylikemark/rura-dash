import { Fan, Power } from "@phosphor-icons/react";
import LevelSlider from "../LevelSlider/LevelSlider.jsx";
import Segmented from "../Segmented/Segmented.jsx";
import { useHass } from "../../../hass/HassContext.jsx";
import { MAX_BUTTONS, fanSpeed, speedCount, speedIndex, speedPct, speedText } from "../../../hass/fans.js";
import { setFanSpeed } from "../../../hass/actions.js";

const FAN_COLORS = { "--fill": "var(--color)", "--on-fill": "#fff" };
const MAX_NAMED = 3;

// The speed as a slider that stops at the real speeds of the fan. The fill is what the fan reports; if it does not say how fast it runs
// (on a preset, for example), nothing is filled.
function SpeedSlider({ e, label, tall }) {
  const { hass } = useHass();
  const step = 100 / speedCount(e);
  return (
    <LevelSlider
      className={tall ? "tall" : "tile-slider"} orientation={tall ? "vertical" : "horizontal"} style={FAN_COLORS} label={`Snelheid ${label}`}
      step={step} keyStep={step < 5 ? 5 * step : step} value={fanSpeed(e)} requested={e._requested?.speed}
      format={(v) => speedText(e, v)} onChange={(v) => setFanSpeed(hass, e, speedPct(e, speedIndex(e, v)))}
      content={(v, dragging) => <span className="slider-content"><Fan size={tall ? 34 : 20} weight="fill" />{dragging && <b>{speedText(e, v)}</b>}</span>}
    />
  );
}

export const FanSpeedSlider = (props) => <SpeedSlider tall {...props} />;

// In a tile: buttons for a fan with a few speeds, as long as they fit; otherwise a slider.
export default function FanSpeed({ e, label, narrow }) {
  const { hass } = useHass();
  const count = speedCount(e);
  if (count > (narrow ? MAX_NAMED : MAX_BUTTONS)) return <SpeedSlider e={e} label={label} />;
  const speed = fanSpeed(e);
  const options = [
    { value: 0, name: "Uit", icon: Power },
    ...Array.from({ length: count }, (_, i) => {
      const name = speedText(e, speedPct(e, i + 1));
      return { value: i + 1, name, label: count <= MAX_NAMED && !narrow ? name : i + 1 };
    }),
  ];
  return (
    <Segmented
      label={`Snelheid ${label}`} options={options} value={speed == null ? null : speedIndex(e, speed)} requested={e._requested?.speed == null ? undefined : speedIndex(e, e._requested.speed)}
      onChange={(i) => setFanSpeed(hass, e, speedPct(e, i))}
    />
  );
}
