import { useId, useState } from "react";
import Segmented from "../controls/Segmented/Segmented.jsx";
import { formatNumber } from "../../hass/selectors.js";
import { hoursPerDay, temperatureColor, unitText } from "../../hass/weather.js";

const W = 240, H = 120; // the drawing stretches; the text beside it does not
const isSet = (n) => typeof n === "number";
const x = (hour) => (hour / 24) * W;

// { name, unit, keys: [line, second line], bars, zero }: what you can look at.
const KINDS = [
  { value: "temperature", label: "Temp.", keys: ["temperature"], unit: (a) => a.temperature_unit },
  { value: "apparent_temperature", label: "Gevoel", keys: ["apparent_temperature"], unit: (a) => a.temperature_unit },
  { value: "precipitation", label: "Neerslag", keys: ["precipitation"], bars: true, zero: true, least: 2, unit: (a) => a.precipitation_unit },
  { value: "precipitation_probability", label: "Kans", keys: ["precipitation_probability"], zero: true, least: 100, unit: () => "%" },
  { value: "wind_speed", label: "Wind", keys: ["wind_speed", "wind_gust_speed"], zero: true, least: 10, unit: (a) => unitText(a.wind_speed_unit) },
];

// Round numbers beside the graph, four or five of them.
export function axisOf(values, { zero = false, least = 6 } = {}) {
  let low = zero ? 0 : Math.min(...values), high = Math.max(...values);
  if (high - low < least) zero ? (high = least) : ((low -= (least - (high - low)) / 2), (high = low + least));
  const step = [0.5, 1, 2, 3, 5, 10, 20, 25, 50, 100, 200].find((s) => (high - low) / s <= 5) ?? 500;
  const from = Math.floor(low / step) * step, to = Math.ceil(high / step) * step;
  return { from, to, ticks: Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step) };
}

// One day, hour by hour. Only days of which the source gives the hours, and only what it gives.
export default function DayChart({ e, hours, now }) {
  const id = useId();
  const days = hoursPerDay(hours, now);
  const [day, setDay] = useState(null);
  const [kind, setKind] = useState("temperature");
  if (!days.length) return null;
  const shown = days.find((d) => d.key === day) ?? days.find((d) => d.items.length > 11) ?? days[0]; // the rest of today can be short
  const kinds = KINDS.filter((k) => shown.items.some((p) => isSet(p[k.keys[0]])));
  const k = kinds.find((y) => y.value === kind) ?? kinds[0];
  if (!k) return null;
  const series = k.keys.map((key) => shown.items.filter((p) => isSet(p[key])).map((p) => ({ hour: p.hour, v: p[key] })));
  const { from, to, ticks } = axisOf(series.flat().map((p) => p.v), k);
  const y = (v) => H - ((v - from) / (to - from)) * H;
  const line = (points) => points.map((p, i) => `${i ? "L" : "M"}${x(p.hour).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");
  const main = series[0];
  const top = main.reduce((a, b) => (b.v > a.v ? b : a)), bottom = main.reduce((a, b) => (b.v < a.v ? b : a));
  const warm = k.value.includes("temperature");
  const unit = k.unit(e.attributes) ?? "";
  const color = warm ? `url(#${id}-line)` : "#32ade6";
  const text = (v) => `${formatNumber(v, v % 1 ? 1 : 0)}${warm ? "°" : ""}`;
  return (
    <section className="weather-day">
      <div className="weather-dates" role="radiogroup" aria-label="Dag">
        {days.map((d) => (
          <button key={d.key} type="button" role="radio" aria-checked={d === shown} aria-label={d.date.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })} className={d.key === now.toDateString() ? "is-today" : ""} onClick={() => setDay(d.key)}>
            <small>{d.date.toLocaleDateString("nl-NL", { weekday: "short" })}</small><b>{d.date.getDate()}</b>
          </button>
        ))}
      </div>
      {kinds.length > 1 && <Segmented label="Wat wil je zien?" value={k.value} onChange={setKind} options={kinds.map(({ value, label }) => ({ value, label }))} />}
      <p className="weather-sum">
        <b>{k.bars ? `Hoogste ${text(top.v)} ${unit} per uur` : `${text(bottom.v)} – ${text(top.v)}${warm ? "" : unit === "%" ? unit : ` ${unit}`}`}</b>
        <small>{shown.date.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })}{k.value === "wind_speed" && series[1].length > 0 && " · lichte lijn: windvlagen"}</small>
      </p>
      <div className="weather-graph">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${k.label}: ${text(bottom.v)} tot ${text(top.v)} ${unit}`}>
          {warm && (
            <linearGradient id={`${id}-line`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={H} y2="0">
              {ticks.map((t) => <stop key={t} offset={(t - from) / (to - from)} stopColor={temperatureColor(t, unit)} />)}
            </linearGradient>
          )}
          {ticks.map((t) => <path key={t} className="weather-grid" d={`M0 ${y(t)}H${W}`} />)}
          {[6, 12, 18].map((h) => <path key={h} className="weather-grid is-hour" d={`M${x(h)} 0V${H}`} />)}
          {k.bars ? main.map((p) => <rect key={p.hour} x={x(p.hour) + 1.2} width={W / 24 - 2.4} y={y(p.v)} height={H - y(p.v)} rx="1.5" fill={color} />) : (
            <>
              <path d={`${line(main)}L${x(main.at(-1).hour)} ${H}L${x(main[0].hour)} ${H}Z`} fill={color} opacity="0.3" />
              {series[1]?.length > 1 && <path className="weather-line" d={line(series[1])} stroke={color} opacity="0.45" />}
              <path className="weather-line" d={line(main)} stroke={color} />
            </>
          )}
        </svg>
        <div className="weather-ticks" aria-hidden>{ticks.map((t) => <span key={t} style={{ bottom: `${((t - from) / (to - from)) * 100}%` }}>{text(t)}</span>)}</div>
        <div className="weather-times" aria-hidden>{["00", "06", "12", "18"].map((h) => <span key={h}>{h}</span>)}</div>
      </div>
    </section>
  );
}
