// Demo home for `npm run dev` and the tests. Everything in it is made up.
import { sunTimes } from "./demoWeather.js";
import { COVER as SONG_COVER } from "./demoMusic.js";
import { DEMO_TABS } from "./demoLayout.js";

export const layout = { tabs: DEMO_TABS };
export const users = ["Alex", "Sam"]; // administrator, guest
export const leakSensor = "binary_sensor.demo_aquarium_water_sensor_water_leak"; // for ?alarm
export const smokeSensor = "binary_sensor.demo_rookmelder_gang_smoke"; // for ?alarm=smoke
export const problemSensor = "binary_sensor.demo_printer_problem"; // for ?alarm=problem

// The map of the robot: a made-up floor plan. (The # keeps what is added to the address out of the picture.)
const MAP = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><g stroke="#fff" stroke-width="4"><rect x="20" y="20" width="150" height="100" fill="#9ec9f5"/><rect x="170" y="20" width="130" height="70" fill="#f7cf8f"/><rect x="170" y="90" width="130" height="90" fill="#b5dfb8"/><rect x="20" y="120" width="150" height="60" fill="#d9c2ee"/></g><circle cx="42" cy="42" r="9" fill="#fff" stroke="#555" stroke-width="3"/></svg>')}#map`;
const MAP_UP = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 260"><g stroke="#fff" stroke-width="4"><rect x="20" y="20" width="180" height="120" fill="#d9c2ee"/><rect x="20" y="140" width="80" height="100" fill="#9ec9f5"/><rect x="100" y="140" width="100" height="100" fill="#f7cf8f"/></g></svg>')}#map`;
const MUSIC = 1 | 2 | 4 | 16 | 32 | 512 | 4096 | 16384 | 32768 | 131072 | 262144 | 2097152 | 4194304;
const SONG = {
  media_title: "Boven de wolken", media_artist: "Noordkaap", media_album_name: "Kustlijn", media_content_type: "music", entity_picture: SONG_COVER,
  media_duration: 221, media_position: 84, media_position_updated_at: inMinutes(0), shuffle: false, repeat: "off",
};
const ROBOT = { device_id: "demo_robot" };
// The rooms of the robot, linked to areas (as in the entity registry of Home Assistant).
export const registryOptions = { "vacuum.demo_robotstofzuiger": { vacuum: { area_mapping: { woonkamer: ["1"], keuken: ["2"], slaapkamer: ["3"], bijkeuken: ["4"] } } } };

const e = (entity_id, state, attributes = {}, reg = {}) => ({ entity_id, state, attributes, reg, last_changed: inMinutes(-95), last_updated: inMinutes(-3) });

const CT = { supported_color_modes: ["color_temp"], color_mode: "color_temp", min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 };
const COLOR = { supported_color_modes: ["color_temp", "hs"], min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500 };
const DIM = { supported_color_modes: ["brightness"], color_mode: "brightness" };
const COVER = { supported_features: 15 };
const ONOFF = { supported_color_modes: ["onoff"], color_mode: "onoff" };

function inMinutes(min) {
  return new Date(Date.now() + min * 60000).toISOString();
}
const W = { area_id: "woonkamer" }, K = { area_id: "keuken" }, S = { area_id: "slaapkamer" }, B = { area_id: "bijkeuken" };
const TEMP = { device_class: "temperature", unit_of_measurement: "°C" };
const HOURS = { unit_of_measurement: "h" };

const LIST = [
  // Living room
  e("climate.demo_woonkamer", "heat", { friendly_name: "Woonkamer", current_temperature: 20.4, temperature: 19.5, hvac_modes: ["off", "heat"], hvac_action: "idle", min_temp: 7, max_temp: 30, target_temp_step: 0.5 }, W),
  e("light.demo_hanglamp", "on", { friendly_name: "Hanglamp", brightness: 153, color_temp_kelvin: 2700, ...CT }, W),
  e("update.demo_hanglamp", "off", { friendly_name: "Hanglamp Firmware" }, { ...W, entity_category: "config" }),
  e("sensor.demo_hanglamp_signaal", "-61", { friendly_name: "Hanglamp Signaalsterkte", unit_of_measurement: "dBm" }, { ...W, entity_category: "diagnostic" }),
  e("light.demo_staande_lamp", "off", { friendly_name: "Staande lamp", ...ONOFF }, W),
  e("light.demo_hoeklamp", "on", { friendly_name: "Hoeklamp", brightness: 110, ...DIM }, W),
  e("light.demo_tv_meubel", "off", { friendly_name: "TV-meubel", ...COLOR, effect_list: ["Kaars", "Haardvuur", "Regenboog"] }, W),
  e("light.demo_tafellamp", "off", { friendly_name: "Tafellamp", ...DIM }, W),
  e("light.demo_dressoirkast", "off", { friendly_name: "Dressoirkast", ...ONOFF }, W),
  e("light.demo_kerstboom", "on", { friendly_name: "Kerstboom", ...ONOFF }, W),
  e("cover.demo_woonkamer", "open", { friendly_name: "Rolluiken woonkamer", current_position: 100, ...COVER }, W),
  e("cover.demo_woonkamer_1", "open", { friendly_name: "Rolluik 1", current_position: 100, ...COVER }, W),
  e("cover.demo_woonkamer_2", "open", { friendly_name: "Rolluik 2", current_position: 100, ...COVER }, W),
  e("cover.demo_woonkamer_3", "open", { friendly_name: "Rolluik 3", current_position: 100, ...COVER }, W),
  e("cover.demo_zonwering", "open", { friendly_name: "Luifel", device_class: "awning", current_position: 60, ...COVER }, W),
  e("input_boolean.demo_rolluik_auto", "on", { friendly_name: "Rolluiken automatisch" }, W),
  e("media_player.demo_woonkamer", "playing", { friendly_name: "Woonkamer", ...SONG, volume_level: 0.35, group_members: ["media_player.demo_woonkamer", "media_player.demo_keuken"], supported_features: MUSIC | 524288, active_queue: "demo" }, { ...W, device_id: "demo_speaker", platform: "music_assistant" }),
  e("sensor.demo_slaaptimer", "unknown", { friendly_name: "Woonkamer Slaaptimer", device_class: "timestamp" }, { ...W, device_id: "demo_speaker", platform: "music_assistant", translation_key: "sleep_timer" }),
  e("button.demo_favoriet", "unknown", { friendly_name: "Woonkamer Favoriet maken" }, { ...W, device_id: "demo_speaker", platform: "music_assistant", translation_key: "favorite_now_playing" }),
  e("media_player.demo_keuken", "playing", { friendly_name: "Keuken", ...SONG, volume_level: 0.22, group_members: ["media_player.demo_woonkamer", "media_player.demo_keuken"], supported_features: MUSIC | 524288, active_queue: "demo" }, { ...W, platform: "music_assistant" }),
  e("media_player.demo_slaapkamer", "idle", { friendly_name: "Slaapkamer", volume_level: 0.15, group_members: [], supported_features: MUSIC | 524288, active_queue: null }, { ...W, platform: "music_assistant" }),
  // Streaming box (Apple TV): media player, remote and keyboard sensor share one device.
  e("media_player.demo_apple_tv", "paused", { friendly_name: "Apple TV", media_title: "Severance", media_artist: "Apple TV+", app_name: "TV", source_list: ["TV", "Netflix", "YouTube", "Disney+", "Videoland", "Muziek"], supported_features: 1 | 16 | 32 | 128 | 256 | 1024 | 2048 | 16384 }, { ...W, device_id: "demo_apple_tv" }),
  e("remote.demo_apple_tv", "on", { friendly_name: "Apple TV" }, { ...W, device_id: "demo_apple_tv" }),
  e("binary_sensor.demo_apple_tv_keyboard_focused", "off", { friendly_name: "Apple TV toetsenbord" }, { ...W, device_id: "demo_apple_tv" }),
  // Aquarium
  e("sensor.demo_aquarium_pomp_temperature", "25.1", { friendly_name: "Aquarium temperatuur", ...TEMP }),
  e("switch.demo_aquarium_pomp", "on", { friendly_name: "Aquarium pomp" }, W),
  e("sensor.demo_aquarium_heater_power", "98.4", { friendly_name: "Aquarium verwarming vermogen", device_class: "power", unit_of_measurement: "W" }, { ...W, device_id: "demo_aquarium_heater" }),
  e("switch.demo_aquarium_heater", "on", { friendly_name: "Aquarium verwarming" }, { ...W, device_id: "demo_aquarium_heater" }),
  e("binary_sensor.demo_aquarium_water_sensor_water_leak", "off", { friendly_name: "Aquarium lekkage", device_class: "moisture" }, W),
  e("switch.demo_co2_diffuser", "off", { friendly_name: "CO₂-diffuser", assumed_state: true }, W),
  // Kitchen
  e("light.demo_keukenkastjes", "on", { friendly_name: "Keukenkastjes", brightness: 204, ...DIM }, K),
  e("switch.demo_vaatwasser_power", "on", { friendly_name: "Vaatwasser" }, K),
  e("sensor.demo_vaatwasser_program_finish_time", inMinutes(85), { friendly_name: "Vaatwasser klaar", device_class: "timestamp" }, K),
  e("switch.demo_oven_power", "on", { friendly_name: "Oven" }, K),
  e("sensor.demo_oven_operation_state", "run", { friendly_name: "Oven status" }, K),
  e("sensor.demo_oven_program_finish_time", inMinutes(24), { friendly_name: "Oven klaar", device_class: "timestamp" }, K),
  e("sensor.demo_oven_huidige_temperatuur_in_de_oven", "178", { friendly_name: "Temperatuur in de oven", unit_of_measurement: "°C" }, K),
  e("button.demo_oven_pauzeer_programma", "unknown", { friendly_name: "Oven pauzeren" }, K),
  e("button.demo_oven_stop_programma", "unknown", { friendly_name: "Oven stoppen" }, K),
  e("button.demo_oven_vervolg_programma", "unknown", { friendly_name: "Oven hervatten" }, K),
  // Bedroom
  e("light.demo_slaapkamer", "off", { friendly_name: "Slaapkamer lamp", ...CT }, S),
  e("light.demo_kledingkast", "off", { friendly_name: "Kledingkast", ...ONOFF }, S),
  e("cover.demo_slaapkamer", "closed", { friendly_name: "Slaapkamer rolluik", current_position: 0, ...COVER }, S),
  e("input_button.demo_airco_stand", "unknown", { friendly_name: "Airco stand" }, S),
  e("sensor.demo_buiten_temperature", "6.2", { friendly_name: "Buitentemperatuur", state_class: "measurement", ...TEMP }),
  e("sensor.demo_sensor_slaapkamer_temperature", "18.9", { friendly_name: "Slaapkamer temperatuur", ...TEMP }, S),
  // Utility room
  e("switch.demo_wasmachine_power", "off", { friendly_name: "Wasmachine" }, B),
  e("sensor.demo_wasmachine_program_finish_time", "unknown", { friendly_name: "Wasmachine klaar", device_class: "timestamp" }, B),
  e("switch.demo_droger_power", "on", { friendly_name: "Droger" }, B),
  e("sensor.demo_droger_program_finish_time", inMinutes(42), { friendly_name: "Droger klaar", device_class: "timestamp" }, B),
  e("binary_sensor.demo_printer_problem", "off", { friendly_name: "Printer", device_class: "problem" }, B),
  e("binary_sensor.demo_rookmelder_bijkeuken_smoke", "off", { friendly_name: "Rookmelder bijkeuken", device_class: "smoke" }, B),
  // House
  e("binary_sensor.demo_rookmelder_gang_smoke", "off", { friendly_name: "Rookmelder gang", device_class: "smoke" }),
  e("sensor.demo_afval_vandaag", "Geen", { friendly_name: "Afval vandaag" }),
  e("sensor.demo_afval_morgen", "GFT", { friendly_name: "Afval morgen" }),
  e("sensor.demo_home_assistant_status", "online", { friendly_name: "Home Assistant" }),
  e("sensor.demo_server_status", "up", { friendly_name: "Server", device_class: "enum", options: ["down", "pending", "maintenance", "up"] }),
  e("script.demo_garagepoort", "off", { friendly_name: "Garagepoort" }),
  e("person.demo_alex", "home", { friendly_name: "Alex", user_id: "demo-admin", latitude: 52.3731, longitude: 4.8926, gps_accuracy: 15 }),
  e("person.demo_sam", "not_home", { friendly_name: "Sam", latitude: 52.0907, longitude: 5.1214, gps_accuracy: 180 }),
  // Vacuum
  e("vacuum.demo_robotstofzuiger", "docked", { friendly_name: "Robotstofzuiger", supported_features: 8192 | 4 | 8 | 16 | 32 | 512 | 1024 | 16384, fan_speed: "Silent", fan_speed_list: ["Silent", "Standard", "Strong", "Turbo"] }, ROBOT),
  e("sensor.demo_robotstofzuiger_battery", "93", { friendly_name: "Robotstofzuiger Batterij", device_class: "battery", unit_of_measurement: "%" }, ROBOT),
  e("image.demo_robotstofzuiger_map", inMinutes(-6), { friendly_name: "Robotstofzuiger Beneden", entity_picture: MAP }, ROBOT),
  e("image.demo_robotstofzuiger_map_up", inMinutes(-3000), { friendly_name: "Robotstofzuiger Boven", entity_picture: MAP_UP }, ROBOT),
  e("select.demo_robotstofzuiger_selected_map", "Beneden", { friendly_name: "Robotstofzuiger Actieve kaart", options: ["Beneden", "Boven"] }, { ...ROBOT, entity_category: "config" }),
  e("sensor.demo_robotstofzuiger_filter_time_left", "92", { friendly_name: "Filter", ...HOURS }),
  e("sensor.demo_robotstofzuiger_side_brush_time_left", "41", { friendly_name: "Zijborstel", ...HOURS }),
  e("sensor.demo_robotstofzuiger_main_brush_time_left", "188", { friendly_name: "Hoofdborstel", ...HOURS }),
  e("sensor.demo_robotstofzuiger_mop_time_left", "12", { friendly_name: "Dweil", ...HOURS }),
  e("select.demo_robotstofzuiger_clean_mode", "Zuigen", { friendly_name: "Robotstofzuiger Poetsmodus", options: ["Zuigen", "Dweilen", "Zuigen en dweilen"] }, ROBOT),
  e("select.demo_robotstofzuiger_suction_mode", "Normaal", { friendly_name: "Zuigkracht", options: ["Stil", "Normaal", "Sterk"] }, { ...ROBOT, entity_category: "config" }),
  e("select.demo_robotstofzuiger_water_output_level", "Midden", { friendly_name: "Waterniveau", options: ["Laag", "Midden", "Hoog"] }, { ...ROBOT, entity_category: "config" }),
  e("input_select.demo_stofzuiger_gebied", "Alles", { friendly_name: "Gebied", options: ["Alles", "Keuken", "Woonkamer"] }),
  e("script.demo_robotstofzuiger_start", "off", { friendly_name: "Stofzuiger starten" }),
  e("script.demo_stofzuiger_naar_keuken", "off", { friendly_name: "Stofzuiger naar keuken" }),
  // Fans: three speeds with a direction, a ventilation unit with presets, and one that only oscillates
  e("fan.demo_plafondventilator", "on", { friendly_name: "Plafondventilator", percentage: 66, percentage_step: 33.333333333333336, direction: "forward", supported_features: 1 | 4 | 16 | 32 }, S),
  e("fan.demo_ventilatie", "on", { friendly_name: "Ventilatie", percentage: 40, percentage_step: 1, preset_mode: "auto", preset_modes: ["auto", "night", "boost"], supported_features: 1 | 8 | 16 | 32 }, B),
  e("fan.demo_vloerventilator", "off", { friendly_name: "Vloerventilator", percentage: 0, percentage_step: 20, oscillating: false, supported_features: 1 | 2 | 16 | 32 }, S),
  // Other
  e("weather.demo_thuis", "partlycloudy", { friendly_name: "Thuis", temperature: 6.2, humidity: 82, wind_speed: 14, temperature_unit: "°C", apparent_temperature: 3.1, wind_gust_speed: 31, wind_bearing: 225, pressure: 1012, pressure_unit: "hPa", uv_index: 0, visibility: 14, visibility_unit: "km", dew_point: 3.4, precipitation_unit: "mm", supported_features: 3, wind_speed_unit: "km/h" }),
  e("sun.sun", "below_horizon", sunTimes()),
  e("scene.demo_film", "2026-11-30T20:15:00+00:00", { friendly_name: "Film kijken" }, W),
];

export const areas = Object.fromEntries(
  ["woonkamer", "keuken", "slaapkamer", "bijkeuken"].map((id) => [
    id,
    { area_id: id, name: id.charAt(0).toUpperCase() + id.slice(1) },
  ])
);
// [id, what is in the entity ids, name, room, brand, model]. Not everything has a device: helpers, scripts and groups do not.
const DEVICES = [
  ["demo_robot", "robotstofzuiger_", "Robotstofzuiger", "bijkeuken", "Demo", "R1"], ["demo_apple_tv", "apple_tv", "Apple TV", "woonkamer", "Apple", "TV 4K"],
  ["demo_aquarium_heater", "aquarium_heater", "Aquarium verwarming", "woonkamer", "Demo", "Slimme stekker"], ["demo_oven", "demo_oven_", "Oven", "keuken", "Demo", "Bakoven"],
  ["demo_droger", "demo_droger_", "Droger", "bijkeuken"], ["demo_wasmachine", "demo_wasmachine_", "Wasmachine", "bijkeuken"], ["demo_vaatwasser", "demo_vaatwasser_", "Vaatwasser", "keuken"],
  ["demo_hanglamp", "demo_hanglamp", "Hanglamp", "woonkamer", "Demo", "Lamp E27"], ["demo_hoeklamp", "demo_hoeklamp", "Hoeklamp", "woonkamer", "Demo", "Lamp E14"],
];
export const devices = Object.fromEntries(DEVICES.map(([id, , name, area_id, manufacturer, model]) => [id, { id, name, area_id, manufacturer, model }]));
export const entities = Object.fromEntries(LIST.map((x) => {
  const device = x.entity_id.startsWith("script.") ? undefined : DEVICES.find(([, part]) => `${x.entity_id}_`.includes(part));
  return [x.entity_id, { entity_id: x.entity_id, ...(device && { device_id: device[0] }), ...x.reg }];
}));

// What the scenes do in test mode.
export const SCENES = {
  "scene.demo_film": { "light.demo_hanglamp": { state: "on", brightness: 40, color_temp_kelvin: 2200 }, "light.demo_hoeklamp": { state: "off" }, "cover.demo_woonkamer": { state: "closed", current_position: 0 } },
};

export const initialStates = Object.fromEntries(
  LIST.map(({ reg, ...x }) => [
    x.entity_id,
    SCENES[x.entity_id] ? { ...x, attributes: { ...x.attributes, entity_id: Object.keys(SCENES[x.entity_id]) } } : x,
  ])
);
