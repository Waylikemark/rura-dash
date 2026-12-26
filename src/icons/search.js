// Finding an icon: by Dutch name and words in the groups, by English name in the rest of Phosphor, and suggestions for a device or tab.
import { domainOf, entityName } from "../hass/selectors.js";
import { CATALOG, englishName } from "./catalog.js";

// Names in Phosphor of the icons in our own list (index.js), so the same drawing is not found twice.
export const OWN = {
  house: "house", couch: "couch", armchair: "armchair", tv: "television", kitchen: "cooking-pot", food: "fork-knife", bed: "bed", baby: "baby", bath: "bathtub", toilet: "toilet",
  washer: "washing-machine", desk: "desk", book: "book-open", game: "game-controller", sport: "barbell", door: "door", stairs: "stairs", garage: "garage", car: "car", race: "flag-checkered",
  plant: "plant", tree: "tree-evergreen", plug: "plug", shutter: "rows", fan: "fan", thermometer: "thermometer", fire: "fire", drop: "drop", wind: "wind", sun: "sun", lightning: "lightning",
  gauge: "gauge", clock: "clock", bell: "bell", lock: "lock", trash: "trash", fish: "fish", robot: "robot", broom: "broom", map: "map-trifold", music: "music-notes", speaker: "speaker-hifi",
  person: "user", server: "hard-drives", play: "play", pause: "pause", stop: "stop", power: "power", star: "sparkle", squares: "squares-four",
};
const ownNames = new Set(Object.values(OWN));
const items = CATALOG.flatMap((g) => g.items.map((i) => ({ ...i, text: plain(`${i.name} ${i.words} ${g.label}`), keys: plain(`${i.name} ${i.words}`).split(" ").filter((w) => w.length > 2) })));
const listed = new Set(items.map((i) => i.id));

// Lower case without accents, so "scene" finds "Scène".
function plain(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}

const MAX = 80;
// data: all icons (library.jsx), null while they are not there. What starts with your words comes first, then our own groups, then the rest.
export function searchIcons(query, data) {
  const words = plain(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const has = (text) => words.every((w) => text.includes(w));
  const starts = (text) => words.every((w) => ` ${text}`.includes(` ${w}`));
  const dutch = items.filter((i) => has(i.text)).sort((a, b) => starts(b.text) - starts(a.text));
  const english = Object.entries(data ?? {})
    .filter(([name]) => !ownNames.has(name) && !listed.has(`ph:${name}`))
    .map(([name, [, , tags]]) => ({ id: `ph:${name}`, name: englishName(name), text: plain(`${name.replaceAll("-", " ")} ${tags}`) }))
    .filter((i) => has(i.text))
    .sort((a, b) => starts(b.text) - starts(a.text));
  return [...dutch, ...english].slice(0, MAX).map(({ id, name }) => ({ id, name }));
}

const FOR_DOMAIN = {
  light: ["lamp", "pendant-lamp", "ceiling-lamp", "floor-lamp", "table-lamp", "led-strip"], switch: ["plug", "power", "ph:plugs", "lightning"], fan: ["fan", "wind"],
  cover: ["shutter", "awning", "curtain", "garage", "door"], climate: ["thermometer", "radiator", "airco", "ph:flame"], media_player: ["speaker", "tv", "music", "streamer"], vacuum: ["robot", "vacuum-cleaner", "broom"],
  person: ["person", "ph:smiley"], lock: ["lock", "ph:key", "door"], scene: ["star", "ph:moon-stars", "sun"], script: ["play", "ph:magic-wand"], automation: ["clock", "ph:magic-wand"],
  button: ["power", "ph:cursor-click"], input_button: ["power", "ph:cursor-click"], weather: ["sun", "ph:cloud-sun"], camera: ["ph:security-camera"], alarm_control_panel: ["ph:shield-check", "ph:siren"],
};
const FOR_CLASS = {
  temperature: ["thermometer"], humidity: ["drop", "ph:drop-half"], moisture: ["drop"], power: ["lightning", "gauge", "plug"], energy: ["lightning", "gauge", "ph:solar-panel"], battery: ["ph:battery-full"],
  carbon_dioxide: ["ph:circles-three", "wind"], smoke: ["fire", "ph:siren"], gas: ["fire", "gauge"], door: ["door"], window: ["ph:frame-corners"], garage_door: ["garage"], motion: ["ph:person-simple-walk", "ph:footprints"],
  occupancy: ["person", "ph:footprints"], timestamp: ["clock", "ph:timer"], monetary: ["ph:currency-eur", "ph:coins"], signal_strength: ["ph:wifi-high"], water: ["drop", "ph:pipe"],
};
const SUGGESTIONS = 7;
// Words of the name first ("Vaatwasser", "Tuinlamp"), then what fits this kind of device.
export function suggestIcons(e, name) {
  const text = plain(`${name ?? ""} ${e ? entityName(e) : ""}`).replace(/[^a-z0-9₂]+/g, " ");
  const words = text.split(" ").filter((w) => w.length > 2);
  const score = (i) => Math.max(0, ...i.keys.map((k) => (words.includes(k) ? 3 : k.length > 3 && words.some((w) => w.startsWith(k) || w.endsWith(k)) ? 2 : 0)));
  const byName = items.map((i) => ({ id: i.id, s: score(i) })).filter((x) => x.s).sort((a, b) => b.s - a.s).map((x) => x.id);
  const byKind = e ? [...(FOR_CLASS[e.attributes.device_class] ?? []), ...(FOR_DOMAIN[domainOf(e.entity_id)] ?? [])] : [];
  return [...new Set([...byName.slice(0, 5), ...byKind, ...byName])].slice(0, SUGGESTIONS);
}
