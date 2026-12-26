import { useState } from "react";
import { CaretDown, CaretRight, CaretUp, Drop, Fire, WarningCircle } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import Guard from "../Guard/Guard.jsx";
import { useDetail } from "../Detail/Detail.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNow } from "../../hass/useNow.js";
import { alarmName, alarmsOf } from "../../hass/alarms.js";
import { alarmColor, entityName, momentText } from "../../hass/selectors.js";

const ICONS = { smoke: Fire, gas: Fire, moisture: Drop };
const iconOf = (e) => ICONS[e.attributes.device_class] ?? WarningCircle;

const colorStyle = (color) => ({ "--alarm": `var(--${color})` });

const Row = ({ icon: Icon, title, text, end: End, ...button }) => (
  <button type="button" className="alarm-row" {...button}>
    <span className="alarm-icon"><Icon size={22} weight="fill" /></span>
    <span className="alarm-text"><b>{title}</b><small>{text}</small></span>
    <End className="alarm-end" size={14} weight="bold" aria-hidden />
  </button>
);

function AlarmRow({ alarm: { e, tile } }) {
  const detail = useDetail();
  const now = useNow();
  const since = e.last_changed && momentText(e.last_changed, now)?.replace(/^om /, "");
  const name = tile.name && tile.name !== alarmName(e) ? tile.name : entityName(e); // not the same word twice
  return <Row style={colorStyle(alarmColor(e))} icon={iconOf(e)} title={alarmName(e)} text={[name, since && `sinds ${since}`].filter(Boolean).join(" · ")} end={CaretRight} onClick={() => detail.open(tile)} />;
}

// What is wrong right now, floating above the tab bar so it stays in sight on every tab. It cannot be dismissed: it goes away when the
// sensor reports that it is over. More than one: a summary that opens to a list.
export default function AlarmBar({ alarms }) {
  const [open, setOpen] = useState(false);
  const several = alarms.length > 1;
  const color = alarms.some((a) => alarmColor(a.e) === "red") ? "red" : "orange"; // the worst one counts
  const row = (a) => <Guard key={a.e.entity_id} name={a.e.entity_id} watch={[a.e]}><AlarmRow alarm={a} /></Guard>;
  return (
    <div className="alarm-wrap" role="alert">
      {alarms.length > 0 && (
        <Glass strong className="alarm-bar" style={colorStyle(color)}>
          {several && open && <div className="alarm-list">{alarms.map(row)}</div>}
          {several ? (
            <Row
              icon={WarningCircle} title={`${alarms.length} meldingen`} text={[...new Set(alarms.map((a) => alarmName(a.e, true)))].join(" · ")}
              end={open ? CaretDown : CaretUp} aria-expanded={open} onClick={() => setOpen(!open)}
            />
          ) : row(alarms[0])}
        </Glass>
      )}
    </div>
  );
}

// The alarms of every sensor that is on one of the tabs.
export function useAlarms(tabs) {
  const { hass } = useHass();
  return alarmsOf(hass, tabs);
}
