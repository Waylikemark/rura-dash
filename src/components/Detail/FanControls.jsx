import { Power } from "@phosphor-icons/react";
import { FanSpeedSlider } from "../controls/FanSpeed/FanSpeed.jsx";
import Segmented from "../controls/Segmented/Segmented.jsx";
import Select from "../controls/Select/Select.jsx";
import TallSwitch from "../controls/TallSwitch/TallSwitch.jsx";
import { setDirection, setOscillating, setPreset, toggle, turn } from "../../hass/actions.js";
import { DIRECTIONS, fanCan, presetText } from "../../hass/fans.js";
import { useHass } from "../../hass/HassContext.jsx";
import { isAssumed, isOn } from "../../hass/selectors.js";
import OnOffButtons from "./OnOffButtons.jsx";
import RoundButton from "./RoundButton.jsx";

const Row = ({ label, pending, children }) => (
  <div className="detail-row"><span>{label}</span><span className={pending ? "is-pending" : ""}>{children}</span></div>
);

// Fan: speed as one large surface, on and off, and what else this fan can do.
export default function FanControls({ e, label, icon, color = "teal" }) {
  const { hass } = useHass();
  const can = fanCan(e);
  const a = e.attributes;
  const on = isOn(e);
  const pending = e._requested?.on != null;
  const unsure = e.state === "unknown" || isAssumed(e); // then a switch could be in the wrong position, see OnOffButtons
  return (
    <>
      {can.speed && <div className="detail-control" style={{ "--color": `var(--${color})` }}><FanSpeedSlider e={e} label={label} /></div>}
      {unsure ? <OnOffButtons on={e.state === "unknown" ? null : on} label={label} pending={pending} color={color} onChoose={(x) => turn(hass, e, x)} />
        : can.speed ? (
          <div className="round-buttons" style={{ "--light": `var(--${color})`, "--on-light": "#fff" }}>
            <RoundButton icon={Power} role="switch" label={label} selected={on} pending={pending} onClick={() => toggle(hass, e)} />
          </div>
        ) : (
          <div className="detail-control" style={{ "--color": `var(--${color})` }}><TallSwitch on={on} pending={pending} label={label} icon={icon} onChange={() => toggle(hass, e)} /></div>
        )}
      {can.preset && (
        <Row label="Programma" pending={e._requested?.preset != null}>
          <Select
            label="Programma" value={a.preset_modes.includes(a.preset_mode) ? a.preset_mode : null} placeholder={a.preset_mode ? presetText(hass, e, a.preset_mode) : "Geen"}
            options={a.preset_modes.map((p) => ({ value: p, label: presetText(hass, e, p) }))} onChange={(p) => p && setPreset(hass, e, p)}
          />
        </Row>
      )}
      {can.oscillate && (
        <Row label="Zwenken">
          <Segmented label="Zwenken" options={[{ value: false, label: "Uit" }, { value: true, label: "Aan" }]} value={a.oscillating} requested={e._requested?.oscillating} onChange={(x) => setOscillating(hass, e, x)} />
        </Row>
      )}
      {can.direction && (
        <Row label="Draairichting">
          <Segmented label="Draairichting" options={DIRECTIONS} value={a.direction} requested={e._requested?.direction} onChange={(x) => setDirection(hass, e, x)} />
        </Row>
      )}
    </>
  );
}
