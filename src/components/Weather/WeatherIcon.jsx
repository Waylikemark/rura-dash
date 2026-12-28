// Our own weather icons in color: a white cloud with a yellow sun or a pale moon, and blue rain. Meant for the sky behind it (Weather.css).
const SUN = "#ffd33d", MOON = "#e9ecff", RAIN = "#5ac8fa", SNOW = "#ffffff", BOLT = "#ffd33d";

const CLOUD = "M9.2 25.5a5.7 5.7 0 0 1-.7-11.35 8 8 0 0 1 15.35-1.6 6.55 6.55 0 0 1-.35 12.95Z";
const Cloud = ({ small, up = 0, color = "#fff" }) => <path d={CLOUD} fill={color} transform={small ? `translate(-1 ${4.5 - up}) scale(.88)` : `translate(0 ${-up})`} />;
const Sun = ({ x = 16, y = 16, r = 6 }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={SUN} />
    {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${x} ${y - r - 2.4}v-${r * 0.42}`} stroke={SUN} strokeWidth={r * 0.32} strokeLinecap="round" transform={`rotate(${i * 45} ${x} ${y})`} />)}
  </g>
);
const Moon = ({ x = 16, y = 16, s = 1 }) => <path d="M3.2-8.4A8.8 8.8 0 1 0 8.6 3.4 7.4 7.4 0 0 1 3.2-8.4Z" fill={MOON} transform={`translate(${x} ${y}) scale(${s})`} />;
const lines = (xs, length, width = 1.9) => xs.map((x) => <path key={x} d={`M${x} 23.6l-${length * 0.4} ${length}`} stroke={RAIN} strokeWidth={width} strokeLinecap="round" />);
const flakes = (list) => list.map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.5" fill={SNOW} />);
const Bolt = () => <path d="M17.6 19.4l-5 6.2h3.4l-1.5 5 5.4-6.8h-3.5l2.2-4.4Z" fill={BOLT} />;
const Behind = ({ night }) => (night ? <Moon x={22.4} y={9.2} s={0.72} /> : <Sun x={21.4} y={10.6} r={4.7} />);
const stroke = { stroke: "#fff", strokeWidth: 2.2, strokeLinecap: "round", fill: "none" };

const DRAWINGS = {
  sunny: () => <Sun />,
  "clear-night": () => <Moon x={15.4} y={16} s={1.15} />,
  partlycloudy: (night) => <><Behind night={night} /><g className="weather-cut"><Cloud small /></g></>,
  cloudy: () => <Cloud />,
  fog: () => <><Cloud up={5} /><path d="M7 24.2h18M10 28h12" {...stroke} /></>,
  rainy: () => <><Cloud up={5} />{lines([11, 16.4, 21.8], 4.6)}</>,
  pouring: () => <><Cloud up={5} />{lines([9.6, 13.8, 18, 22.2], 6.6, 2.1)}</>,
  hail: () => <><Cloud up={5} />{[[10.5, 25], [16, 28.4], [21.5, 25]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill={RAIN} />)}</>,
  snowy: () => <><Cloud up={5} />{flakes([[10.5, 24.6], [16, 28], [21.5, 24.6]])}</>,
  "snowy-rainy": () => <><Cloud up={5} />{lines([11, 21.8], 4.6)}{flakes([[16, 27]])}</>,
  lightning: () => <><Cloud up={5} /><Bolt /></>,
  "lightning-rainy": () => <><Cloud up={5} />{lines([10.4, 24], 4.6)}<Bolt /></>,
  windy: () => <path d="M5 13.2h14.4a3.4 3.4 0 1 0-3.3-4.3M5 18h19.6a3.5 3.5 0 1 1-3.4 4.4M5 22.8h9.4a2.8 2.8 0 1 1-2.7 3.5" {...stroke} />,
  exceptional: () => <><Cloud up={5} /><path d="M16 22.6v3.6M16 29.4v.1" {...stroke} stroke={BOLT} strokeWidth="2.6" /></>,
};
DRAWINGS["windy-variant"] = DRAWINGS.windy;

// night: the moon instead of the sun. An unknown condition gets nothing: we do not guess.
export default function WeatherIcon({ condition, night = false, size = 28 }) {
  const draw = DRAWINGS[condition === "sunny" && night ? "clear-night" : condition];
  return <svg className="weather-icon" viewBox="0 0 32 32" width={size} height={size} aria-hidden>{draw?.(night)}</svg>;
}
