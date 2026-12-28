// Invented weather for the demo house, always around now.
const HOUR = 3600_000;
const nextAt = (hour, minute) => {
  const t = new Date();
  t.setHours(hour, minute, 0, 0);
  if (t <= new Date()) t.setDate(t.getDate() + 1);
  return t.toISOString();
};
export const sunTimes = () => ({ friendly_name: "Zon", next_rising: nextAt(8, 41), next_setting: nextAt(16, 34) });

const DAYS = [["rainy", 3, 7, 2.4, 65], ["cloudy", 2, 6, 0, 10], ["partlycloudy", -2, 4, 0, 5], ["sunny", -3, 5, 0, 0], ["pouring", 3, 9, 11.2, 95], ["snowy-rainy", 0, 3, 4.1, 80], ["lightning-rainy", 4, 11, 7.5, 85]];
export function forecast(type) {
  const start = new Date();
  if (type === "daily") {
    start.setHours(12, 0, 0, 0);
    return DAYS.map(([condition, templow, temperature, precipitation, precipitation_probability], i) => ({ datetime: new Date(start.getTime() + i * 24 * HOUR).toISOString(), condition, templow, temperature, precipitation, precipitation_probability, wind_bearing: 200 + i * 25, wind_speed: 14 + ((i * 7) % 17), wind_gust_speed: 28 + ((i * 11) % 25) }));
  }
  start.setMinutes(0, 0, 0);
  return Array.from({ length: 60 }, (_, i) => {
    const at = new Date(start.getTime() + i * HOUR), h = at.getHours();
    const warm = Math.cos(((h - 15) / 24) * 2 * Math.PI), rain = Math.max(0, Math.sin(i / 3.1) - 0.45) * 2.4;
    const condition = rain > 0.9 ? "pouring" : rain > 0 ? "rainy" : i % 7 < 3 ? "partlycloudy" : i % 7 < 5 ? "cloudy" : h > 8 && h < 17 ? "sunny" : "clear-night";
    const temperature = Math.round((4.5 + warm * 2.8 + Math.sin(i / 9)) * 10) / 10;
    return { datetime: at.toISOString(), condition, temperature, apparent_temperature: Math.round((temperature - 3) * 10) / 10, precipitation: Math.round(rain * 10) / 10, precipitation_probability: rain ? Math.min(100, 40 + Math.round(rain * 40)) : 0, wind_bearing: (210 + i * 4) % 360, wind_speed: Math.round(15 + Math.sin(i / 5) * 6), wind_gust_speed: Math.round(30 + Math.sin(i / 5) * 9) };
  });
}
