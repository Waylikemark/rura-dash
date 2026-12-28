// All icons come from Phosphor Icons (MIT license, free to use): https://phosphoricons.com
// "regular" for off/inactive, "fill" for on/active (like iOS).
import {
  Armchair, Article, Baby, Barbell, Bathtub, Bed, Bell, BookOpen, Broom, CalendarDots, Car, ChartLine, Clock, Cloud, CloudFog, CloudLightning, CloudRain,
  CloudSnow, CloudSun, CookingPot, Couch, Desk, Door, Drop, Fan, Fire, Fish, FlagCheckered, Flame, ForkKnife, GameController, Garage, Gauge, GearSix,
  HardDrives, House, Lightning, ListBullets, ListChecks, Lock, MapTrifold, MoonStars, MusicNotes, Pause, Plant, Play, Plug, Power,
  Robot, Rows, SpeakerHifi, Sparkle, ShieldCheck, Snowflake, SquaresFour, Stairs, Storefront, Stop, Sun, Television, Thermometer, Toilet, Trash, TreeEvergreen,
  User, WashingMachine, Wind, Wrench,
} from "@phosphor-icons/react";
import { Airco, Barbecue, Dishwasher, Dryer, Fridge, Hood, Microwave, Radiator, VacuumCleaner } from "./appliances.jsx";
import { Helmet, RaceCar } from "./race.jsx";
import { Awning, Curtain, Gate, WindowPane } from "./covers.jsx";
import { Streamer } from "./media.jsx";
import { Cathedral, Cuypershuis, Munsterkerk, Skyline, TownHall } from "./roermond.jsx";
import { libraryIcon } from "./library.jsx";
import { coverKindOf } from "../hass/covers.js";
import { roomIcon } from "../hass/rooms.js";
import { isClean, roomNames } from "../hass/vacuum.js";
import { thermostatNow } from "../hass/selectors.js";
import { STREAMER_NAME } from "../hass/appletv.js";
import { PendantLamp, LedStrip, Bulb, CeilingLamp, RingLamp, Spot, TableLamp, FloorLamp, lampIcon } from "./lamps.jsx";

// Icons that are always there, for a tab or tile (which group they are in: catalog.js). The id is stored: do not change it.
export const ICONS = [
  ["house", "Huis", House], ["couch", "Bank", Couch], ["armchair", "Stoel", Armchair], ["tv", "Tv", Television],
  ["kitchen", "Keuken", CookingPot], ["food", "Eten", ForkKnife], ["bed", "Bed", Bed], ["baby", "Baby", Baby],
  ["bath", "Bad", Bathtub], ["toilet", "Toilet", Toilet], ["washer", "Wasmachine", WashingMachine], ["desk", "Bureau", Desk],
  ["book", "Boeken", BookOpen], ["game", "Spelletjes", GameController], ["sport", "Sport", Barbell], ["door", "Deur", Door],
  ["stairs", "Trap", Stairs], ["garage", "Garage", Garage], ["car", "Auto", Car], ["race", "Finishvlag", FlagCheckered], ["race-car", "Raceauto", RaceCar], ["helmet", "Racehelm", Helmet], ["plant", "Plant", Plant],
  ["tree", "Boom", TreeEvergreen], ["lamp", "Lamp", Bulb], ["floor-lamp", "Vloerlamp", FloorLamp],
  ["table-lamp", "Tafellamp", TableLamp], ["pendant-lamp", "Hanglamp", PendantLamp], ["ring-lamp", "Ringlamp", RingLamp],
  ["ceiling-lamp", "Plafondlamp", CeilingLamp], ["spot", "Spot", Spot], ["led-strip", "Ledstrip", LedStrip],
  ["plug", "Stekker", Plug], ["shutter", "Rolluik", Rows], ["awning", "Luifel", Awning], ["curtain", "Gordijn", Curtain], ["fan", "Ventilator", Fan],
  ["thermometer", "Thermometer", Thermometer], ["fire", "Vuur", Fire], ["drop", "Druppel", Drop], ["wind", "Wind", Wind],
  ["sun", "Zon", Sun], ["lightning", "Stroom", Lightning], ["gauge", "Meter", Gauge], ["clock", "Klok", Clock],
  ["bell", "Bel", Bell], ["lock", "Slot", Lock], ["trash", "Afval", Trash], ["fish", "Vis", Fish], ["robot", "Robot", Robot],
  ["broom", "Bezem", Broom], ["map", "Plattegrond", MapTrifold],
  ["skyline-roermond", "Roermond", Skyline], ["munsterkerk", "Munsterkerk", Munsterkerk], ["cathedral", "Kathedraal", Cathedral],
  ["cuypershuis", "Cuypershuis", Cuypershuis], ["town-hall", "Stadhuis", TownHall], ["music", "Muziek", MusicNotes],
  ["speaker", "Speaker", SpeakerHifi], ["streamer", "Streamer", Streamer], ["person", "Persoon", User], ["server", "Server", HardDrives],
  ["play", "Start", Play], ["pause", "Pauze", Pause], ["stop", "Stop", Stop], ["power", "Aan/uit", Power],
  ["dishwasher", "Vaatwasser", Dishwasher], ["dryer", "Droger", Dryer], ["fridge", "Koelkast", Fridge], ["microwave", "Magnetron", Microwave], ["airco", "Airco", Airco],
  ["radiator", "Radiator", Radiator], ["vacuum-cleaner", "Stofzuiger", VacuumCleaner], ["hood", "Afzuigkap", Hood], ["barbecue", "Barbecue", Barbecue],
  ["star", "Scène", Sparkle], ["squares", "Overig", SquaresFour],
].map(([id, label, icon]) => ({ id, label, icon }));

const BY_ID = new Map(ICONS.map((i) => [i.id, i.icon]));
// "ph:<name>" is an icon of the big set, see library.jsx.
export const iconById = (id) => BY_ID.get(id) ?? (id?.startsWith("ph:") ? libraryIcon(id.slice(3)) : undefined);

const DOMAIN = {
  switch: Plug, fan: Fan, cover: Rows, media_player: MusicNotes, climate: Thermometer, vacuum: Robot,
  script: Play, scene: Sparkle, button: Power, input_button: Power, input_boolean: Power, automation: Clock, person: User,
  lock: Lock, weather: CloudSun,
};
const COVER_ICON = { shutter: Rows, awning: Awning, curtain: Curtain, garage: Garage, gate: Gate, door: Door, window: WindowPane };
const DEVICE_CLASS = {
  temperature: Thermometer, humidity: Drop, moisture: Drop, power: Lightning, energy: Lightning, timestamp: Clock,
  smoke: Fire, gas: Fire, door: Door, window: WindowPane, garage_door: Garage,
};

// A media player that is a streaming box (Apple TV and similar), recognised by its name.

// Icon for an entity: your own choice, otherwise based on the type of device.
// Lamps get an icon that matches their name (floor lamp, table lamp, LED strip…).
export const entityIcon = (entityId, e, selected, name, coverType) =>
  iconById(selected) ?? (entityId.startsWith("cover.") ? COVER_ICON[coverKindOf(e, coverType)] : null) ?? (entityId.startsWith("light.") ? lampIcon(`${name ?? ""} ${e?.attributes.friendly_name ?? ""} ${entityId}`) : null) ?? (entityId.startsWith("media_player.") && STREAMER_NAME.test(`${name ?? ""} ${e?.attributes.friendly_name ?? ""} ${entityId}`) ? Streamer : null) ?? (e && entityId.startsWith("climate.") ? (thermostatNow(e).color === "blue" ? Snowflake : Flame) : null) ?? DEVICE_CLASS[e?.attributes.device_class] ?? DOMAIN[entityId.split(".")[0]] ?? Gauge;

// Icon for a page of Home Assistant, by its address. Its own icons are not from Phosphor, so these are the closest ones.
const PAGE = {
  home: House, lovelace: SquaresFour, light: Bulb, climate: Thermometer, security: ShieldCheck, energy: Lightning, maintenance: Wrench, map: MapTrifold,
  logbook: ListBullets, history: ChartLine, calendar: CalendarDots, todo: ListChecks, "media-browser": Play, config: GearSix, profile: User, marketplace: Storefront,
};
export const pageIcon = (path) => (Object.hasOwn(PAGE, path ?? "") ? PAGE[path] : Article);

// A fan icon can turn while the fan is on; any other icon would look odd doing that.
// A tile that cleans rooms: the chosen icon, the icon of the room if it is one, otherwise the vacuum.
export function cleanIcon(hass, tile, selected = tile.icon) {
  const names = roomNames(hass, tile.clean);
  return entityIcon(tile.entity, hass.states[tile.entity], selected || (names.length === 1 ? roomIcon(names[0]) : undefined));
}
// The icon of a tile, exactly as it is on the dashboard. The settings pages use this too; selected null: what it is without a choice of your own.
export function tileIcon(hass, tile, selected = tile.icon) {
  if (isClean(tile)) return cleanIcon(hass, tile, selected);
  const id = tile.entity ?? tile.members?.[0]?.entity ?? "";
  return entityIcon(id, hass.states[id], selected, tile.name, tile.coverType);
}
export const isFanIcon = (icon) => icon === Fan;

const WEATHER = {
  "clear-night": MoonStars, cloudy: Cloud, fog: CloudFog, hail: CloudSnow, lightning: CloudLightning,
  "lightning-rainy": CloudLightning, partlycloudy: CloudSun, pouring: CloudRain, rainy: CloudRain, snowy: CloudSnow,
  "snowy-rainy": CloudSnow, sunny: Sun, windy: Wind, "windy-variant": Wind,
};
export const weatherIcon = (condition) => WEATHER[condition] ?? CloudSun;
