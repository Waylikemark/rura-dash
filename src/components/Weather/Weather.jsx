import { Fragment, useState } from "react";
import { CloudSun, Drop, NavigationArrow, Wind } from "@phosphor-icons/react";
import WeatherIcon from "./WeatherIcon.jsx";
import DayChart from "./DayChart.jsx";
import Segmented from "../controls/Segmented/Segmented.jsx";
import { useDetail } from "../Detail/Detail.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNow } from "../../hass/useNow.js";
import { WEATHER_TEXT, entityName, formatNumber } from "../../hass/selectors.js";
import { bearing, comingDays, comingHours, dayName, givesDays, givesHours, hourName, isNight, isToday, modesOf, skyOf, sunTimes, temperatureColor, unitText, useDays, useHours } from "../../hass/weather.js";

const deg = (n) => (n == null ? "–" : `${formatNumber(n, 0)}°`);
const amount = (n) => formatNumber(n, n > 0 && n < 10 ? 1 : 0);
export const knows = (e) => !["unavailable", "unknown"].includes(e.state);
const MODES = {
  type: { name: "Weertype", icon: CloudSun }, rain: { name: "Neerslag", icon: Drop }, wind: { name: "Wind", icon: Wind },
};
const isSet = (n) => typeof n === "number";

const WET = ["rainy", "pouring", "hail", "snowy", "snowy-rainy", "lightning-rainy"];
// How likely rain is, and otherwise how much. A small chance is only under Neerslag, otherwise there is a number at every cloud.
function RainText({ x, unit }) {
  if (isSet(x.precipitation_probability)) return x.precipitation_probability >= 20 || (WET.includes(x.condition) && x.precipitation_probability > 0) ? <em>{formatNumber(x.precipitation_probability, 0)}%</em> : null;
  return x.precipitation > 0 ? <em>{amount(x.precipitation)} {unit}</em> : null;
}
// The arrow points to where the wind blows.
const Arrow = ({ value, size = 15 }) => {
  const from = bearing(value);
  return from && <NavigationArrow size={size} weight="fill" style={{ transform: `rotate(${from.degrees + 180 + 45}deg)` }} aria-hidden />;
};
const Bar = ({ part }) => <span className="weather-bar"><i style={{ height: `${Math.min(100, part * 100)}%` }} /></span>;

function Hours({ e, hours, mode, now, sun }) {
  const a = e.attributes;
  const most = Math.max(mode === "rain" ? 2 : 0, ...hours.map((x) => x.precipitation ?? 0)); // a light shower does not fill the bar
  const cells = [];
  if (mode === "type") cells.push(<li key="now"><b>Nu</b><span className="weather-look"><WeatherIcon condition={e.state} night={isNight(sun, now.getTime())} /></span><strong>{deg(a.temperature)}</strong></li>);
  if (mode === "wind" && isSet(a.wind_speed)) cells.push(<li key="now"><b>Nu</b><Arrow value={a.wind_bearing} /><strong>{formatNumber(a.wind_speed, 0)}</strong><small>{isSet(a.wind_gust_speed) ? `tot ${formatNumber(a.wind_gust_speed, 0)}` : ""}</small></li>);
  const events = mode === "type" && sun ? [[sun.rise, "Zon op", true], [sun.set, "Zon onder", false]] : [];
  hours.forEach((x, i) => {
    const at = Date.parse(x.datetime), before = i ? Date.parse(hours[i - 1].datetime) : now.getTime();
    for (const [when, text, rises] of events) if (when > before && when <= at) cells.push(
      <li key={text} className="weather-sun"><b>{new Date(when).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}</b><span className="weather-look"><SunEdge rises={rises} /></span><strong>{text}</strong></li>,
    );
    cells.push(
      <li key={x.datetime}>
        <b>{hourName(x)}</b>
        {mode === "type" && <><span className="weather-look"><WeatherIcon condition={x.condition} night={isNight(sun, at)} /><RainText x={x} unit={a.precipitation_unit} /></span><strong>{deg(x.temperature)}</strong></>}
        {mode === "rain" && <>{isSet(x.precipitation) && <Bar part={x.precipitation / most} />}<strong>{isSet(x.precipitation) ? amount(x.precipitation) : ""}</strong>{isSet(x.precipitation_probability) && <em>{formatNumber(x.precipitation_probability, 0)}%</em>}</>}
        {mode === "wind" && <><Arrow value={x.wind_bearing} /><strong>{isSet(x.wind_speed) ? formatNumber(x.wind_speed, 0) : "–"}</strong><small>{isSet(x.wind_gust_speed) ? `tot ${formatNumber(x.wind_gust_speed, 0)}` : ""}</small></>}
      </li>,
    );
  });
  return <ul className="weather-hours" tabIndex={0} aria-label="Komende uren">{cells}</ul>;
}
const SunEdge = ({ rises }) => (
  <svg viewBox="0 0 32 32" width={28} height={28} aria-hidden fill="none" stroke="#ffd33d" strokeWidth="2" strokeLinecap="round">
    <path d="M10 23a6 6 0 0 1 12 0Z" fill="#ffd33d" stroke="none" /><path d="M4 26.5h24" stroke="#fff" />
    <path d="M6.4 21.6l-1.8-.6M25.6 21.6l1.8-.6M9.2 16.2 8 14.8M22.8 16.2l1.2-1.4" /><path d={rises ? "M16 12V5.4M13.2 8 16 5.2 18.8 8" : "M16 5v6.6M13.2 9 16 11.8 18.8 9"} stroke="#fff" />
  </svg>
);

function Days({ e, days, mode, now }) {
  const a = e.attributes;
  const temps = days.flatMap((x) => [x.templow, x.temperature]).filter(isSet);
  const [low, high] = [Math.min(...temps), Math.max(...temps)];
  const place = (t) => (high > low ? ((t - low) / (high - low)) * 100 : 0);
  const most = Math.max(5, ...days.map((x) => x.precipitation ?? 0));
  return (
    <ul className={`weather-days is-${mode}`} aria-label="Komende dagen">
      {days.map((x) => (
        <li key={x.datetime}>
          <b>{dayName(x, now)}</b>
          {mode === "type" && (
            <>
              <span className="weather-look"><WeatherIcon condition={x.condition} size={26} /><RainText x={x} unit={a.precipitation_unit} /></span>
              <small aria-label="Laagste">{isSet(x.templow) ? deg(x.templow) : ""}</small>
              <span className="weather-range">
                {isSet(x.templow) && isSet(x.temperature) && <i style={{ left: `${place(x.templow)}%`, right: `${100 - place(x.temperature)}%`, background: `linear-gradient(90deg, ${temperatureColor(x.templow, a.temperature_unit)}, ${temperatureColor(x.temperature, a.temperature_unit)})` }} />}
                {isToday(x, now) && isSet(a.temperature) && a.temperature >= x.templow && a.temperature <= x.temperature && <u style={{ left: `${place(a.temperature)}%` }} />}
              </span>
              <strong aria-label="Hoogste">{deg(x.temperature)}</strong>
            </>
          )}
          {mode === "rain" && (
            <>
              <span className="weather-range">{x.precipitation > 0 && <i style={{ left: 0, right: `${100 - (x.precipitation / most) * 100}%`, background: "#5ac8fa" }} />}</span>
              <strong>{isSet(x.precipitation) ? `${amount(x.precipitation)} ${a.precipitation_unit ?? ""}` : ""}</strong>
              {isSet(x.precipitation_probability) && <em>{formatNumber(x.precipitation_probability, 0)}%</em>}
            </>
          )}
          {mode === "wind" && (
            <>
              <span className="weather-look is-row"><Arrow value={x.wind_bearing} /><small>{bearing(x.wind_bearing)?.text}</small></span>
              <strong>{isSet(x.wind_speed) ? `${formatNumber(x.wind_speed, 0)} ${unitText(a.wind_speed_unit)}` : "–"}</strong>
              <small>{isSet(x.wind_gust_speed) ? `tot ${formatNumber(x.wind_gust_speed, 0)}` : ""}</small>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

const missing = ({ failed }, what) => <p className="weather-note">{failed ? `De verwachting per ${what} is nu niet beschikbaar.` : "Laden…"}</p>;

// The card with the sky: now, the hours and the days. show: "now" | "hours" | "days" | "all".
function Sky({ e, show, name, children, open }) {
  const { hass } = useHass();
  const now = useNow();
  const [chosen, setChosen] = useState("type");
  const wantsHours = ["hours", "all"].includes(show) && givesHours(e);
  const wantsDays = ["days", "all"].includes(show) && givesDays(e);
  const hourly = useHours(e, wantsHours);
  const daily = useDays(e); // also for the highest and lowest of today
  const hours = comingHours(hourly.data, now), days = comingDays(daily.data, now);
  const sun = sunTimes(hass);
  const night = isNight(sun, now.getTime());
  const a = e.attributes;
  const today = days.find((x) => isToday(x, now));
  const modes = modesOf(wantsHours && hours, wantsDays && days);
  const mode = modes.includes(chosen) ? chosen : "type";
  const unit = { type: `Temperatuur (${a.temperature_unit ?? "°"})`, rain: `Hoeveelheid (${a.precipitation_unit ?? "mm"})`, wind: `Snelheid (${unitText(a.wind_speed_unit)})` }[mode];
  const head = (
    <>
      <span className="weather-now">{name && <b>{name}</b>}<span>{deg(a.temperature)}</span></span>
      <span className="weather-today">
        <WeatherIcon condition={e.state} night={night} size={36} />
        <b>{WEATHER_TEXT[e.state] ?? e.state}</b>
        {isSet(a.apparent_temperature) && <small>Voelt als {deg(a.apparent_temperature)}</small>}
        {today && <small>{[`Max ${deg(today.temperature)}`, isSet(today.templow) && `Min ${deg(today.templow)}`].filter(Boolean).join(" · ")}</small>}
      </span>
    </>
  );
  return (
    <div className={`weather sky-${skyOf(e.state, night)}`} onClick={open && ((ev) => ev.target.closest("button, .weather-hours") || open())}>
      {open ? <button type="button" className="weather-head" aria-label={`${name}: weer openen`} onClick={open}>{head}</button> : <div className="weather-head">{head}</div>}
      {(wantsHours || wantsDays) && (
        <div className="weather-panel">
          <div className="weather-choice">
            <span><b>{MODES[mode].name}</b><small>{unit}</small></span>
            {modes.length > 1 && <Segmented label="Wat wil je zien?" value={mode} onChange={setChosen} options={modes.map((m) => ({ value: m, name: MODES[m].name, icon: MODES[m].icon }))} />}
          </div>
          {wantsHours && (hours.length ? <Hours {...{ e, hours, mode, now, sun }} /> : missing({ failed: hourly.failed || hourly.data }, "uur"))}
          {wantsDays && (days.length ? <Days {...{ e, days, mode, now }} /> : missing({ failed: daily.failed || daily.data }, "dag"))}
        </div>
      )}
      {show !== "now" && !wantsHours && !wantsDays && <p className="weather-note">Deze bron geeft geen verwachting per {show === "days" ? "dag" : "uur"}.</p>}
      {children}
    </div>
  );
}

// The block on a tab.
export default function WeatherBlock({ tile }) {
  const { hass } = useHass();
  const detail = useDetail();
  const e = hass.states[tile.entity];
  const name = tile.name || (e ? entityName(e) : "Weer");
  if (!e || !knows(e)) return <div className="weather sky-gray"><div className="weather-head"><span className="weather-now"><b>{name}</b><small>{e ? "Weer niet bereikbaar" : "Weer niet gevonden"}</small></span></div></div>;
  return <Sky key={e.entity_id} e={e} show={tile.forecast} name={name} open={() => detail.open(tile)} />;
}

// In a regular tile: the icon on its own piece of sky.
export function WeatherBadge({ e, size = 28 }) {
  const { hass } = useHass();
  const night = isNight(sunTimes(hass), Date.now());
  return <span className={`weather-badge sky-${skyOf(e.state, night)}`}><WeatherIcon condition={e.state} night={night} size={size} /></span>;
}

const FACTS = [
  ["apparent_temperature", "Gevoelstemperatuur", (v) => deg(v)],
  ["humidity", "Vochtigheid", (v) => `${formatNumber(v, 0)}%`],
  ["wind_speed", "Wind", (v, a) => [`${formatNumber(v, 0)} ${unitText(a.wind_speed_unit)}`, bearing(a.wind_bearing)?.text].filter(Boolean).join(" ")],
  ["wind_gust_speed", "Windvlagen", (v, a) => `${formatNumber(v, 0)} ${unitText(a.wind_speed_unit)}`],
  ["uv_index", "Uv-index", (v) => formatNumber(v, 0)],
  ["dew_point", "Dauwpunt", (v) => deg(v)],
  ["pressure", "Luchtdruk", (v, a) => `${formatNumber(v, 0)} ${a.pressure_unit ?? ""}`],
  ["visibility", "Zicht", (v, a) => `${formatNumber(v, 0)} ${a.visibility_unit ?? ""}`],
  ["cloud_coverage", "Bewolking", (v) => `${formatNumber(v, 0)}%`],
];

// In the detail sheet: everything, a graph per day and what the source says about now.
export function WeatherDetail({ e }) {
  const now = useNow();
  const hourly = useHours(e);
  const facts = FACTS.filter(([key]) => isSet(e.attributes[key]));
  return (
    <Fragment key={e.entity_id}>
      <Sky e={e} show="all" />
      <DayChart e={e} hours={hourly.data} now={now} />
      {facts.length > 0 && <dl className="weather-facts">{facts.map(([key, name, text]) => <div key={key}><dt>{name}</dt><dd>{text(e.attributes[key], e.attributes)}</dd></div>)}</dl>}
    </Fragment>
  );
}
