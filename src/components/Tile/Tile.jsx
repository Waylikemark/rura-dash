import { useEffect, useRef, useState } from "react";
import { Check, X } from "@phosphor-icons/react";
import Bundle from "../Bundle/Bundle.jsx";
import Guard, { PROBLEM } from "../Guard/Guard.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { scoped } from "../../hass/scope.jsx";
import { useNow } from "../../hass/useNow.js";
import { contentText } from "../../hass/content.js";
import { isFan } from "../../hass/fans.js";
import { entityIcon, isFanIcon } from "../../icons/index.js";
import { sizeOf } from "./size.js";
import { Rolling, motionOf, movingIcon, useChanged, useMoves } from "./motion.jsx";
import { controlLayout } from "./controls.js";
import { useTileActions } from "./tapActions.js";
import Control from "./Control.jsx";
import LinkTile from "./LinkTile.jsx";
import { isLink } from "../../settings/links.js";
import { alarmColor, domainOf, formatNumber, brightnessPct, isOn, isAlarm, isPlayerOn, isUnavailable, lampStyle, entityName, kindOf, statusText, thermostatNow, mediaCan, WEATHER_TEXT } from "../../hass/selectors.js";
import Artwork from "../Player/Artwork.jsx";
import { TV_SOUND, isTvSound } from "../../hass/nowplaying.js";
import { cleanName, cleanProblem, isBusy, isClean, useVacuumJob } from "../../hass/vacuum.js";
import { cleanIcon } from "../../icons/index.js";
import WeatherBlock, { WeatherBadge, knows } from "../Weather/Weather.jsx";
import { isForecast, isWeather } from "../../hass/weather.js";
import { isStreamer } from "../../hass/appletv.js";
import { setPower, playPause, moveCover, cleanRooms, sendVacuum, toggle, execute } from "../../hass/actions.js";

const COLOR = { switch: "green", fan: "teal", cover: "blue", vacuum: "teal", input_boolean: "green" };
const colorStyle = (tile) => ({ "--color": `var(--${tile.color ?? COLOR[domainOf(tile.entity)] ?? "blue"})` });

export const sizeClasses = ({ columns, rows }) =>
  [rows > 1 && "is-tall", columns <= 4 && "is-narrow", columns <= 4 && rows === 1 && "is-small"].filter(Boolean).join(" ");

// Text instead of the tile itself. Uses nothing of the entity: that may be what went wrong.
function EmptyTile({ tile, status }) {
  return (
    <div className={`tile is-bare is-unavailable ${sizeClasses(sizeOf(tile))}`}>
      <span className="tile-in">
        <TileText icon={entityIcon(tile.entity ?? "group.x", null, tile.icon)} name={tile.name || tile.entity || (isLink(tile) ? "Snelkoppeling" : "Gegroepeerde kaart")} status={status} />
      </span>
    </div>
  );
}

// A tile that cannot be drawn says so; the others are not affected.
export default scoped(Tile);
function Tile({ tile }) {
  const { hass } = useHass();
  return (
    <Guard name={tile.entity ?? tile.id} watch={[tile, hass.states[tile.entity]]} fallback={<EmptyTile tile={tile} status={PROBLEM} />}>
      <TileOf tile={tile} />
    </Guard>
  );
}

// One tile on a tab. The entity decides what it looks like, size.js how large it is,
// controls.js what is in it and tapActions.js what happens when you touch it.
function TileOf({ tile }) {
  const { hass } = useHass();
  const size = sizeOf(tile);
  if (tile.members) return <Bundle tile={tile} size={size} />;
  if (isLink(tile)) return <LinkTile tile={tile} />;
  if (isForecast(tile)) return <WeatherBlock tile={tile} />;
  const e = hass.states[tile.entity];
  if (!e) return <EmptyTile tile={tile} status="Niet gevonden" />;
  const props = { e, tile, label: tile.name || entityName(e) };
  if (isClean(tile)) return <CleanTile {...props} label={tile.name || cleanName(hass, tile)} />;
  if (isWeather(tile.entity)) return <WeatherTile {...props} />;
  if (domainOf(tile.entity) === "light") return <LampTile {...props} />;
  switch (kindOf(tile.entity)) {
    case "thermostat": return <ThermostatTile {...props} />;
    case "media": return <MediaTile {...props} />;
    case "action": return <ActionTile {...props} />;
    case "cover": return <CoverTile {...props} />;
    case "vacuum": return <VacuumTile {...props} />;
    case "toggle": return <SwitchTile {...props} />;
    default: return <Card {...props} className={isAlarm(e) ? "is-alarm" : ""} filled={isAlarm(e)} style={isAlarm(e) ? { ...colorStyle(tile), "--alarm": `var(--${alarmColor(e)})` } : undefined} />;
  }
}

// live: an icon of which a part moves (motion.jsx). rolling: digits that change roll.
export function TileText({ icon: Icon, name: n, status, filled = false, image, live, rolling }) {
  return (
    <>
      {image ?? <span className="tile-icon">{live ?? <Icon size={22} weight={filled ? "fill" : "regular"} />}</span>}
      <span className="tile-text">
        <span className="tile-name">{n}</span>
        {status && <span className="tile-status">{rolling && typeof status === "string" ? <Rolling text={status} /> : status}</span>}
      </span>
    </>
  );
}

const NUMBERS = ["digits", "burn"]; // their text is a number that rolls
// The structure all tiles share: icon with name and text, controls beside it (one row) or below it (taller).
// onToggle: what "toggle" does here. message: temporary text that always takes precedence.
function Card({ e, tile, label, status, message, className = "", style, filled, on, pending, onToggle, image, icon, behind }) {
  const { hass } = useHass();
  const now = useNow();
  const size = sizeOf(tile);
  const unavailable = isUnavailable(e);
  const { beside, below } = controlLayout(tile, e);
  const text = message ?? contentText(hass, e, tile.content, status !== undefined ? status : statusText(hass, e, now), now);
  const renderControl = (type, beside) => unavailable && beside && ["light", "fan"].includes(domainOf(e.entity_id)) ? null : <Control key={type} type={type} e={e} tile={tile} label={label} columns={size.columns} beside={beside} />;
  const actions = useTileActions(tile, e, onToggle);
  const motion = useMoves(tile) && !unavailable ? motionOf(e, tile) : null;
  const changed = useChanged(motion && !NUMBERS.includes(motion) ? e.state : null);
  const live = motion && !icon ? movingIcon(hass, e, tile, { filled }) : {};
  return (
    <div className={`tile ${className} ${live.className ?? ""} ${changed ? (motion === "glow" ? "is-blooming" : "is-popping") : ""} ${unavailable ? "is-unavailable" : ""} ${below.length ? "" : "is-bare"} ${beside ? "has-beside" : ""} ${sizeClasses(size)}`} style={style ?? colorStyle(tile)}>
      {behind?.(Boolean(beside))}
      {changed && motion === "glow" && on && <span className="lamp-bloom" aria-hidden />}
      <button type="button" className={`tile-in tile-head ${pending ? "is-pending" : ""}`} aria-pressed={on} {...actions}>
        <TileText icon={icon ?? entityIcon(e.entity_id, e, tile.icon, label, tile.coverType)} name={label} status={text} filled={filled} image={image} live={live.icon} rolling={NUMBERS.includes(motion) && !message} />
      </button>
      {beside && renderControl(beside, true)}
      {below.length > 0 && <div className="tile-below">{below.map((type) => renderControl(type, false))}</div>}
    </div>
  );
}

// Lamp: the whole card takes the color of the light and, on one row without controls, the fill is the brightness. Dimming is a bar (BrightnessBar), beside the text or below it.
function LampTile(props) {
  const { hass } = useHass();
  const { e, tile } = props;
  const on = isOn(e);
  const moves = useMoves(tile);
  // A lamp that is off has no color and no brightness. The light that goes out keeps the last one, or it would be gone at once.
  const light = useRef(null);
  if (on || !light.current) light.current = { "--glow": lampStyle(e)["--light"], "--level": brightnessPct(e) / 100 };
  return (
    <Card
      {...props} filled on={on} className={`lamp ${on ? "is-lit" : ""} ${moves ? "" : "is-calm"}`} pending={e._requested?.on != null} onToggle={() => toggle(hass, e)}
      style={{ ...lampStyle(e), ...light.current }}
      behind={(beside) => <span className="lamp-light" aria-hidden>{sizeOf(tile).rows === 1 && !beside && <span className="lamp-fill" />}</span>}
    />
  );
}

function SwitchTile(props) {
  const { hass } = useHass();
  const { e, tile } = props;
  const on = isOn(e);
  const moves = useMoves(tile);
  const spins = on && moves && isFan(e) && isFanIcon(entityIcon(e.entity_id, e, tile.icon));
  return <Card {...props} filled={on} on={on} className={`${on ? "is-on" : ""} ${spins ? `is-spinning ${e.attributes.direction === "reverse" ? "is-reversed" : ""}` : ""}`} pending={Boolean(e._requested)} onToggle={() => toggle(hass, e)} />;
}

// Script, button or scene. The check mark only appears once Home Assistant has accepted the command. A script has only just begun by then
// (after this it says "Bezig" for as long as it runs).
const DONE_TEXT = { script: "Gestart" };
function ActionTile({ send, refuse, status, icon, done, ...props }) {
  const { hass } = useHass();
  const { e, tile } = props;
  const [phase, setPhase] = useState(null); // null | "refused" | "confirm" | "busy" | "done" | "error"
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => void (mounted.current = false);
  }, []);
  useEffect(() => {
    const ms = { refused: 3000, confirm: 3000, done: 1800, error: 3000 }[phase];
    if (!ms) return;
    const t = setTimeout(() => setPhase(null), ms);
    return () => clearTimeout(t);
  }, [phase]);

  const run = async () => {
    if (phase === "busy") return;
    if (refuse) return setPhase("refused"); // the reason why it cannot now
    if (tile.confirm && phase !== "confirm") return setPhase("confirm");
    setPhase("busy");
    const succeeded = await (send ? send() : execute(hass, e));
    if (!mounted.current) return;
    if (succeeded) navigator.vibrate?.(15);
    setPhase(succeeded ? "done" : "error");
  };
  const running = domainOf(e.entity_id) === "script" && isOn(e);
  return (
    <Card
      {...props} filled className={phase ? `is-${phase}` : ""} pending={phase === "busy"} onToggle={run}
      message={{ refused: refuse ?? "Mislukt", confirm: "Tik nogmaals", busy: "Versturen…", done: done ?? DONE_TEXT[domainOf(e.entity_id)] ?? "Uitgevoerd", error: "Mislukt" }[phase]}
      status={status ?? (isUnavailable(e) ? "Niet bereikbaar" : running ? "Bezig" : null)}
      icon={phase === "done" ? Check : phase === "error" ? X : icon}
    />
  );
}

// Cleans the chosen rooms. Below the name is what the robot reports; it does not say in which room it is.
function CleanTile(props) {
  const { hass } = useHass();
  const now = useNow();
  const { e, tile } = props;
  const problem = cleanProblem(hass, tile);
  const job = useVacuumJob(hass, tile.entity);
  return (
    <ActionTile
      {...props} send={() => cleanRooms(hass, e, tile.clean)} refuse={problem ?? (isBusy(e, job) ? "Nog bezig" : undefined)} done="Gestart"
      status={problem ?? statusText(hass, e, now)} icon={cleanIcon(hass, tile)}
    />
  );
}

function CoverTile(props) {
  const { hass } = useHass();
  const { e } = props;
  const active = ["open", "opening", "closing"].includes(e.state);
  return <Card {...props} filled={active} className={active ? "is-active" : ""} onToggle={() => moveCover(hass, e, e.state === "closed" || e.state === "closing" ? "open" : "close")} />;
}

function VacuumTile(props) {
  const { hass } = useHass();
  const { e } = props;
  const active = ["cleaning", "returning"].includes(e.state);
  return <Card {...props} filled={active} className={active ? "is-active" : ""} onToggle={() => sendVacuum(hass, e, e.state === "cleaning" ? "return_to_base" : "start")} />;
}

// Thermostat: only colored while it is really heating or cooling (hvac_action).
function ThermostatTile(props) {
  const a = props.e.attributes;
  const now = thermostatNow(props.e);
  return (
    <Card
      {...props} filled className={`thermostat ${now.color !== "gray" ? "is-active" : ""}`} style={{ "--color": `var(--${now.color})` }}
      status={[a.current_temperature != null && `${formatNumber(a.current_temperature)}°`, now.text].filter(Boolean).join(" · ")}
    />
  );
}

// Weather: the temperature and what it is like. An icon you chose yourself stays.
function WeatherTile(props) {
  const { e, tile } = props;
  const t = e.attributes.temperature;
  if (!knows(e)) return <Card {...props} />;
  return <Card {...props} status={[t != null && `${formatNumber(t, 0)}°`, WEATHER_TEXT[e.state] ?? e.state].filter(Boolean).join(" · ")} image={tile.icon ? undefined : <span className="tile-art"><WeatherBadge e={e} size={30} /></span>} />;
}

// Media player: cover art, title and artist while something plays. If it does not play the state is in front ("Gepauzeerd · …"), so a title
// without a word means it plays. Nothing going on: only the name and the state, even if the player still reports its last title.
function MediaTile(props) {
  const { hass } = useHass();
  const { e, label } = props;
  const a = e.attributes;
  const tv = isTvSound(e) && e.state === "playing";
  const title = !tv && isPlayerOn(e) && e.state !== "idle" && a.media_title;
  const streamer = isStreamer(hass, e); // its text is "Aan · …" (selectors.js), the name stays the name
  const Fallback = entityIcon(e.entity_id, e, props.tile?.icon, label); // the chosen icon; music notes by default
  return (
    <Card
      {...props} label={title && !streamer ? title : label} onToggle={isTvSound(e) ? undefined : () => (!isPlayerOn(e) && mediaCan(e).power ? setPower(hass, e, true) : playPause(hass, e))}
      status={title && !streamer ? [e.state !== "playing" && statusText(hass, e), a.media_artist, label].filter(Boolean).join(" · ") : tv ? TV_SOUND : undefined}
      image={<span className="tile-art">{title ? <Artwork e={e} size={22} icon={Fallback} /> : <Fallback size={22} weight="fill" />}</span>}
    />
  );
}
