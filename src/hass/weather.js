// The forecast of a weather entity. Home Assistant sends it separately from the state. Every source gives something else: Buienradar only
// days, Met.no hours too, and not all of them say how likely rain is. What a source does not give is not there, we never make it up.
import { useEffect, useState } from "react";
import { useHass } from "./HassContext.jsx";
import { domainOf } from "./selectors.js";

export const isWeather = (entityId) => domainOf(entityId ?? "") === "weather";
const bit = (e, n) => ((e?.attributes.supported_features ?? 0) & n) !== 0;
export const givesHours = (e) => bit(e, 2);
export const givesDays = (e) => bit(e, 1) || bit(e, 4);

// What a weather tile shows (tile.forecast). Nothing chosen: a regular tile.
export const FORECASTS = { now: "Nu", hours: "Uren", days: "Dagen", all: "Alles" };
// Only what this source can give.
export const forecastsOf = (e) => ["now", givesHours(e) && "hours", givesDays(e) && "days", givesHours(e) && givesDays(e) && "all"].filter(Boolean);
export const isForecast = (tile) => isWeather(tile?.entity) && Object.hasOwn(FORECASTS, tile.forecast ?? "");

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const time = (x) => Date.parse(x.datetime);
const dayOf = (t) => new Date(t).toDateString();

// { data: [...] | null, failed }. type: "hourly" | "daily" | "twice_daily", or null for nothing.
function useForecast(e, type) {
  const { connection } = useHass().hass;
  const id = e.entity_id;
  const key = `${id}|${type}`;
  const [state, setState] = useState({});
  useEffect(() => {
    if (!type || !connection) return undefined;
    let current = true;
    const stop = connection.subscribeMessage(
      (m) => current && setState({ key, data: Array.isArray(m.forecast) ? m.forecast.filter((x) => !Number.isNaN(time(x))) : [] }),
      { type: "weather/subscribe_forecast", entity_id: id, forecast_type: type },
    );
    stop.catch((error) => (console.error("Getting the forecast failed", key, error), current && setState({ key, failed: true })));
    return () => {
      current = false;
      stop.then((f) => f()).catch(() => {}); // the connection may be gone already
    };
  }, [connection, id, type, key]);
  return state.key === key ? { data: state.data ?? null, failed: Boolean(state.failed) } : { data: null, failed: false };
}
export function useHours(e, wanted = true) {
  return useForecast(e, wanted && givesHours(e) ? "hourly" : null);
}
export function useDays(e, wanted = true) {
  const half = !bit(e, 1);
  const { data, failed } = useForecast(e, wanted && givesDays(e) ? (half ? "twice_daily" : "daily") : null);
  return { data: data && half ? daysOfHalves(data) : data, failed };
}

// Some sources give a day and a night apart. The night after a day has its lowest temperature.
export function daysOfHalves(list) {
  return list.flatMap((x, i) => {
    if (x.is_daytime === false) return [];
    const night = list[i + 1]?.is_daytime === false ? list[i + 1] : null;
    return [{ ...x, ...(x.templow == null && night?.temperature != null && { templow: night.temperature }) }];
  });
}

// What is still to come: hours after this one, days from today on.
export const comingHours = (list, now, count = 24) => (list ?? []).filter((x) => time(x) > now.getTime()).slice(0, count);
export const comingDays = (list, now) => (list ?? []).filter((x) => time(x) >= now.getTime() - DAY && (dayOf(time(x)) === now.toDateString() || time(x) > now.getTime()));
export const isToday = (x, now) => dayOf(time(x)) === now.toDateString();
export const dayName = (x, now, style = "short") => {
  if (isToday(x, now)) return "Vandaag";
  const name = new Date(time(x)).toLocaleDateString("nl-NL", { weekday: style });
  return name[0].toUpperCase() + name.slice(1);
};
export const hourName = (x) => String(new Date(time(x)).getHours()).padStart(2, "0");

// The hours per day, for the graph: only days with enough of them. [{ key, date, items }]
export function hoursPerDay(list, now) {
  const days = new Map();
  for (const x of list ?? []) {
    const key = dayOf(time(x));
    if (time(x) < now.getTime() - DAY && key !== now.toDateString()) continue;
    if (!days.has(key)) days.set(key, { key, date: new Date(time(x)), items: [] });
    days.get(key).items.push({ ...x, hour: new Date(time(x)).getHours() + new Date(time(x)).getMinutes() / 60 });
  }
  return [...days.values()].filter((d) => d.items.length > 1);
}

// Sun or moon in the icon: from the sun of Home Assistant, which gives its next rise and set. After those it repeats a day later: close
// enough for an icon. Without a sun there: null, then the icon is that of the day.
export function sunTimes(hass) {
  const { next_rising: rise, next_setting: set } = hass.states["sun.sun"]?.attributes ?? {};
  const [a, b] = [Date.parse(rise), Date.parse(set)];
  return Number.isNaN(a) || Number.isNaN(b) ? null : { rise: a, set: b };
}
export function isNight(sun, at) {
  if (!sun) return false;
  const since = (from) => (((at - from) % DAY) + DAY) % DAY;
  return since(sun.set) < since(sun.rise); // the last thing that happened was that it set
}

// What there is to say about the hours or days, for the choice at the top. "wind" only if the source gives it.
const has = (list, ...keys) => (list || []).some((x) => keys.some((k) => typeof x[k] === "number"));
export const modesOf = (...lists) => ["type", ...(lists.some((l) => has(l, "precipitation", "precipitation_probability")) ? ["rain"] : []), ...(lists.some((l) => has(l, "wind_speed")) ? ["wind"] : [])];

// Units as Home Assistant gives them; only this one is English.
export const unitText = (unit) => (unit === "km/h" ? "km/u" : unit ?? "");

const POINTS = ["N", "NO", "O", "ZO", "Z", "ZW", "W", "NW"];
// The bearing is in degrees or as letters (in English). It is where the wind comes from.
const ENGLISH = { N: 0, NNE: 22.5, NE: 45, ENE: 67.5, E: 90, ESE: 112.5, SE: 135, SSE: 157.5, S: 180, SSW: 202.5, SW: 225, WSW: 247.5, W: 270, WNW: 292.5, NW: 315, NNW: 337.5 };
export function bearing(value) {
  const degrees = typeof value === "number" ? value : ENGLISH[String(value ?? "").toUpperCase()] ?? parseFloat(value);
  return Number.isFinite(degrees) ? { degrees, text: POINTS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8] } : null;
}

// The color of a temperature, from cold to hot.
const COLORS = [[-15, [94, 92, 230]], [-3, [64, 156, 255]], [6, [90, 200, 235]], [13, [98, 212, 170]], [19, [190, 212, 92]], [25, [250, 200, 60]], [31, [255, 149, 40]], [38, [245, 70, 60]]];
export function temperatureColor(value, unit = "°C") {
  const t = unit.includes("F") ? ((value - 32) * 5) / 9 : value;
  const i = COLORS.findIndex(([x]) => t <= x);
  if (i === 0) return `rgb(${COLORS[0][1].join()})`;
  if (i < 0) return `rgb(${COLORS.at(-1)[1].join()})`;
  const [[a, from], [b, to]] = [COLORS[i - 1], COLORS[i]];
  return `rgb(${from.map((c, k) => Math.round(c + ((to[k] - c) * (t - a)) / (b - a))).join()})`;
}

// The sky behind it.
export function skyOf(condition, night) {
  if (condition === "clear-night") return "night";
  const wet = ["rainy", "pouring", "lightning", "lightning-rainy", "hail", "snowy", "snowy-rainy"].includes(condition);
  const gray = wet || ["cloudy", "fog", "exceptional"].includes(condition);
  return night ? (gray ? "night-gray" : "night") : wet ? "rain" : gray ? "gray" : "day";
}
