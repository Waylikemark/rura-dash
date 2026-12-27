import { useEffect, useRef, useState } from "react";
import { House, MapPin, Pause, Play, Stop } from "@phosphor-icons/react";
import Select from "../controls/Select/Select.jsx";
import RoundButton from "./RoundButton.jsx";
import { useRemote } from "./useRemote.js";
import { cleanRooms, selectOption, sendVacuum, setSuction } from "../../hass/actions.js";
import { useHass } from "../../hass/HassContext.jsx";
import { useNow } from "../../hass/useNow.js";
import { canCleanRooms, canLocate, canSuction, loadRooms, mapOf, mapUrl, selectsOf, shortName, suctionText } from "../../hass/vacuum.js";
import { momentText, statusText, vacuumCan } from "../../hass/selectors.js";
import { roomIcon } from "../../hass/rooms.js";
import { iconById } from "../../icons/index.js";
import "./VacuumControls.css";

const Setting = ({ label, pending, children }) => (
  <div className="detail-row"><span>{label}</span><span className={pending ? "is-pending" : ""}>{children}</span></div>
);

// Robot vacuum: the whole house, chosen rooms, suction and the pick lists of the robot.
export default function VacuumControls({ e }) {
  const { hass } = useHass();
  const can = vacuumCan(e);
  const cleaning = e.state === "cleaning";
  const rooms = canCleanRooms(e);
  const suction = e.attributes.fan_speed;
  const buttons = [
    cleaning && can.pause ? ["Pauze", Pause, "pause"] : can.start && [e.state === "paused" ? "Verder" : rooms ? "Alles" : "Start", Play, "start", cleaning],
    can.stop && ["Stop", Stop, "stop", ["docked", "idle"].includes(e.state)],
    can.return_to_base && ["Naar station", House, "return_to_base", e.state === "returning"],
    canLocate(e) && ["Zoeken", MapPin, "locate"],
  ].filter(Boolean);
  const selects = selectsOf(hass, e);
  return (
    <>
      {buttons.length > 0 && (
        <div className="vacuum-buttons">
          {buttons.map(([label, icon, service, disabled]) => (
            <span key={service}>
              <RoundButton icon={icon} label={label} disabled={disabled} onClick={() => sendVacuum(hass, e, service)} />
              <small aria-hidden>{label}</small>
            </span>
          ))}
        </div>
      )}
      {rooms && <Rooms e={e} />}
      {(canSuction(e) || selects.length > 0) && (
        <div>
          {canSuction(e) && (
            <Setting label="Zuigkracht" pending={e._requested?.suction != null}>
              <Select
                label="Zuigkracht" value={e.attributes.fan_speed_list.includes(suction) ? suction : null} placeholder={suction ? suctionText(hass, e, suction) : "Onbekend"}
                options={e.attributes.fan_speed_list.map((s) => ({ value: s, label: suctionText(hass, e, s) }))} onChange={(s) => s && setSuction(hass, e, s)}
              />
            </Setting>
          )}
          {selects.map((s) => {
            const options = s.attributes.options ?? [];
            return (
              <Setting key={s.entity_id} label={shortName(hass, s)} pending={s._requested?.mode != null}>
                <Select
                  label={shortName(hass, s)} value={options.includes(s.state) ? s.state : null} placeholder={statusText(hass, s)}
                  options={options.map((o) => ({ value: o, label: statusText(hass, { ...s, state: o }) }))} onChange={(o) => o && selectOption(hass, s, o)}
                />
              </Setting>
            );
          })}
        </div>
      )}
    </>
  );
}

// Choose rooms, in the order in which you tap them, and start. Which room the robot is in is not known, so that is not shown either.
function Rooms({ e }) {
  const { hass } = useHass();
  const [chosen, setChosen] = useState([]);
  const [phase, setPhase] = useState(null); // null | "busy" | "done" | "error"
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => void (mounted.current = false);
  }, []);
  useEffect(() => {
    if (phase !== "done" && phase !== "error") return;
    const t = setTimeout(() => setPhase(null), 3000);
    return () => clearTimeout(t);
  }, [phase]);
  const { data: rooms, failed } = useRemote(() => loadRooms(hass, e.entity_id), [e.entity_id], e.entity_id);
  const toggle = (id) => {
    setPhase(null);
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  };
  const start = async () => {
    if (phase === "busy") return;
    setPhase("busy");
    const ok = await cleanRooms(hass, e, chosen);
    if (!mounted.current) return;
    if (ok) setChosen([]);
    setPhase(ok ? "done" : "error");
  };
  if (failed) return <p className="vacuum-note">De ruimtes kunnen niet geladen worden.</p>;
  if (!rooms) return null;
  if (!rooms.length) {
    return (
      <p className="vacuum-note">
        {hass.user?.is_admin ? "Er zijn nog geen ruimtes gekoppeld. Tik onderaan op Meer in Home Assistant en dan op Schoonmaken per ruimte." : "Er zijn nog geen ruimtes gekoppeld. Een beheerder kan dat doen in Home Assistant."}
      </p>
    );
  }
  const text = { busy: "Versturen…", done: "Gestart", error: "Starten is mislukt" }[phase]
    ?? (chosen.length ? `Start in ${chosen.length} ${chosen.length === 1 ? "ruimte" : "ruimtes"}` : "Kies een ruimte");
  return (
    <section className="vacuum-rooms" aria-label="Ruimtes">
      <h3>Ruimtes</h3>
      <div className="vacuum-grid">
        {rooms.map((r) => {
          const order = chosen.indexOf(r.id) + 1;
          const Icon = iconById(roomIcon(r.name));
          return (
            <button key={r.id} type="button" aria-pressed={order > 0} onClick={() => toggle(r.id)}>
              <Icon size={22} weight={order ? "fill" : "regular"} />
              <span>{r.name}</span>
              {order > 0 && chosen.length > 1 && <b aria-label={`nummer ${order}`}>{order}</b>}
            </button>
          );
        })}
      </div>
      <button type="button" className={`vacuum-start ${phase ? `is-${phase}` : ""}`} disabled={!chosen.length} onClick={start}><span aria-live="polite">{text}</span></button>
      {chosen.length > 1 && <p className="vacuum-note">Niet elke robot houdt zich aan de volgorde.</p>}
    </section>
  );
}

// The map as the robot last sent it, with when that was.
export function VacuumMap({ e }) {
  const { hass } = useHass();
  const now = useNow();
  const [broken, setBroken] = useState(null); // the address that could not be loaded
  const map = mapOf(hass, e);
  if (!map) return null;
  const url = mapUrl(map);
  const when = momentText(map.state, now);
  return (
    <section className="vacuum-map">
      <h3>Kaart</h3>
      {broken === url ? <p className="vacuum-note">De kaart kan niet geladen worden.</p> : <img src={url} alt="Kaart van de robot" onError={() => setBroken(url)} />}
      {broken !== url && when && <p className="vacuum-note">Bijgewerkt {when}</p>}
    </section>
  );
}
