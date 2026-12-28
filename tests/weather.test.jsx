// The weather: what each source gives, what is still to come, and nothing that Home Assistant did not say.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Tile from "../src/components/Tile/Tile.jsx";
import { axisOf } from "../src/components/Weather/DayChart.jsx";
import WeatherIcon from "../src/components/Weather/WeatherIcon.jsx";
import { HassProvider } from "../src/hass/HassContext.jsx";
import { WEATHER_TEXT } from "../src/hass/selectors.js";
import { bearing, comingDays, comingHours, dayName, daysOfHalves, forecastsOf, hoursPerDay, isForecast, isNight, modesOf, skyOf, sunTimes, temperatureColor } from "../src/hass/weather.js";

const make = (state, attributes = {}) => ({ entity_id: "weather.home", state, attributes: { friendly_name: "Thuis", ...attributes } });
const now = new Date(2026, 11, 28, 19, 20);
const at = (day, hour) => new Date(2026, 11, day, hour).toISOString();
const html = (e, tile) => renderToStaticMarkup(<HassProvider value={{ hass: { states: e ? { "weather.home": e } : {} } }}><Tile tile={{ id: "w", entity: "weather.home", ...tile }} /></HassProvider>);

describe("what a source gives", () => {
  it("decides what you can choose", () => {
    expect(forecastsOf(make("sunny", { supported_features: 1 }))).toEqual(["now", "days"]); // Buienradar
    expect(forecastsOf(make("sunny", { supported_features: 3 }))).toEqual(["now", "hours", "days", "all"]); // Met.no
    expect(forecastsOf(make("sunny", { supported_features: 4 }))).toEqual(["now", "days"]);
    expect(forecastsOf(make("sunny"))).toEqual(["now"]);
    expect(isForecast({ entity: "weather.home", forecast: "days" })).toBe(true);
    expect(isForecast({ entity: "weather.home" })).toBe(false);
    expect(isForecast({ entity: "light.a", forecast: "days" })).toBe(false);
  });
  it("offers rain and wind only if they are in it", () => {
    expect(modesOf([{ temperature: 1 }])).toEqual(["type"]);
    expect(modesOf([{ precipitation: 0 }], [{ wind_speed: 3 }])).toEqual(["type", "rain", "wind"]);
    expect(modesOf(false, null)).toEqual(["type"]);
  });
  it("puts a day and its night together", () => {
    const list = [{ is_daytime: false, temperature: 1 }, { is_daytime: true, temperature: 9 }, { is_daytime: false, temperature: 4 }, { is_daytime: true, temperature: 8 }];
    expect(daysOfHalves(list).map((x) => [x.temperature, x.templow])).toEqual([[9, 4], [8, undefined]]);
  });
});

describe("what is still to come", () => {
  it("leaves out what is over, and keeps today", () => {
    const hours = [18, 19, 20, 21].map((h) => ({ datetime: at(28, h) }));
    expect(comingHours(hours, now)).toHaveLength(2);
    const days = [27, 28, 29].map((d) => ({ datetime: at(d, 12) }));
    expect(comingDays(days, now).map((x) => dayName(x, now))).toEqual(["Vandaag", "Di"]);
    expect(comingDays([{ datetime: at(28, 0) }], now)).toHaveLength(1);
  });
  it("groups the hours per day, without days that are over or have only one", () => {
    const list = [...[10, 12].map((h) => ({ datetime: at(27, h) })), ...[20, 21].map((h) => ({ datetime: at(28, h) })), { datetime: at(29, 0) }];
    expect(hoursPerDay(list, now).map((d) => d.items.map((x) => x.hour))).toEqual([[20, 21]]);
    expect(hoursPerDay(null, now)).toEqual([]);
  });
});

describe("sun, sky and wind", () => {
  const sun = sunTimes({ states: { "sun.sun": { attributes: { next_rising: at(29, 8), next_setting: at(29, 16) } } } });
  it("knows when it is dark, from the sun of Home Assistant", () => {
    const dark = (d, h) => isNight(sun, Date.parse(at(d, h)));
    expect([dark(28, 15), dark(28, 20), dark(29, 5), dark(29, 9), dark(29, 17), dark(30, 9)]).toEqual([false, true, true, false, true, false]);
    expect(sunTimes({ states: {} })).toBe(null);
    expect(isNight(null, 0)).toBe(false);
  });
  it("has a sky and an icon for every condition", () => {
    for (const c of Object.keys(WEATHER_TEXT)) {
      expect(["day", "gray", "rain", "night"]).toContain(skyOf(c, false));
      expect(renderToStaticMarkup(<WeatherIcon condition={c} />)).toMatch(/<(path|circle)/);
    }
    expect(renderToStaticMarkup(<WeatherIcon condition="made-up" />)).not.toMatch(/<(path|circle)/);
  });
  it("reads a bearing in degrees or letters", () => {
    expect(bearing(225).text).toBe("ZW");
    expect(bearing("SE").text).toBe("ZO");
    expect(bearing(359).text).toBe("N");
    expect([bearing(undefined), bearing("variable")]).toEqual([null, null]);
  });
  it("gives a temperature the same color in both units", () => expect(temperatureColor(50, "°F")).toBe(temperatureColor(10, "°C")));
  it("has round numbers beside the graph, also if everything is the same", () => {
    expect(axisOf([7, 7])).toMatchObject({ from: 4, to: 10 });
    expect(axisOf([0, 0.3], { zero: true, least: 2 }).ticks).toEqual([0, 0.5, 1, 1.5, 2]);
    expect(axisOf([20, 80], { zero: true, least: 100 }).ticks).toEqual([0, 20, 40, 60, 80, 100]);
  });
});

describe("on the screen", () => {
  it("shows what is reported, and leaves out what is not", () => {
    const out = html(make("partlycloudy", { temperature: 6.2, supported_features: 1 }), { forecast: "now" });
    expect(out).toContain("6°");
    expect(out).toContain("Half bewolkt");
    expect(out).not.toContain("Voelt als");
    expect(html(make("sunny", { temperature: 21 }))).toContain("21° · Zonnig");
  });
  it("says so when the weather is not reachable or gone, without old numbers", () => {
    const out = html(make("unavailable", { temperature: 6 }), { forecast: "all" });
    expect(out).toContain("Weer niet bereikbaar");
    expect(out).not.toContain("6°");
    expect(html(null, { forecast: "all" })).toContain("Weer niet gevonden");
  });
  it("says that a source has no hours", () => expect(html(make("sunny", { supported_features: 1 }), { forecast: "hours" })).toContain("geen verwachting per uur"));
});
