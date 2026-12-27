// Fans: speed, preset, oscillating and direction (supported_features of Home Assistant, FanEntityFeature).
// Home Assistant always reports the speed as a percentage; percentage_step says how many real speeds there are (33.3 = three speeds).
const can = (e, bit) => ((e.attributes.supported_features ?? 0) & bit) !== 0;
export const isFan = (e) => e.entity_id.startsWith("fan.");

const stepOf = (e) => (e.attributes.percentage_step > 0 ? e.attributes.percentage_step : 1);
// How many speeds, without "off".
export const speedCount = (e) => Math.round(100 / stepOf(e));

// One speed is just on and off, so then there is no speed to choose.
export const fanCan = (e) => ({
  speed: can(e, 1) && speedCount(e) > 1,
  oscillate: can(e, 2),
  direction: can(e, 4),
  preset: can(e, 8) && e.attributes.preset_modes?.length > 0,
});

// Up to five speeds can be buttons, as in Home Assistant; more than ten are not speeds with a number any more but just a percentage.
export const MAX_BUTTONS = 5;
const MAX_NUMBERED = 10;
export const speedIndex = (e, pct) => Math.round(pct / stepOf(e));
// Rounded down, as Home Assistant does: 34% would already be the second of three speeds.
export const speedPct = (e, index) => Math.min(100, Math.max(0, Math.floor(index * stepOf(e) + 1e-6)));

// The speed the fan reports: 0 = off, null = on, but it does not say how fast (many fans on a preset).
export const fanSpeed = (e) => (e.state === "off" ? 0 : e.state === "on" ? e.attributes.percentage || null : null);

const NAMED = { 2: ["Laag", "Hoog"], 3: ["Laag", "Midden", "Hoog"] };
export function speedText(e, pct) {
  if (!pct) return "Uit";
  const count = speedCount(e);
  if (count > MAX_NUMBERED) return `${Math.round(pct)}%`;
  const index = Math.min(count, Math.max(1, speedIndex(e, pct)));
  return NAMED[count]?.[index - 1] ?? `Stand ${index}`;
}

const PRESETS = { on: "Aan", low: "Laag", medium: "Midden", high: "Hoog", auto: "Automatisch", smart: "Slim", sleep: "Slaap", night: "Nacht", eco: "Eco", boost: "Boost", normal: "Normaal", quiet: "Stil", silent: "Stil", breeze: "Bries", nature: "Natuurlijk", manual: "Handmatig" };
// A value of an attribute as a text. Home Assistant knows the translation of some integrations; otherwise it gives the name back as it is,
// then `texts` (name in lower case -> text), then the name itself.
export function attributeText(hass, e, attribute, value, texts) {
  let text = null;
  try {
    text = hass.formatEntityAttributeValue?.(e, attribute, value);
  } catch {
    /* fall back */
  }
  if (text && text !== value) return text;
  const name = String(value);
  return texts[name.toLowerCase()] ?? name.charAt(0).toUpperCase() + name.slice(1).replaceAll("_", " ");
}
export const presetText = (hass, e, preset) => attributeText(hass, e, "preset_mode", preset, PRESETS);

export const DIRECTIONS = [{ value: "forward", label: "Vooruit" }, { value: "reverse", label: "Achteruit" }];
export const OSCILLATING = [{ value: false, label: "Zwenkt niet" }, { value: true, label: "Zwenkt" }];

// What a fan that is on says: the preset and how fast, as far as it reports them. null = nothing more than "on".
export function fanText(hass, e) {
  const { percentage, preset_mode: preset } = e.attributes;
  return [preset && presetText(hass, e, preset), percentage > 0 && speedCount(e) > 1 && speedText(e, percentage)].filter(Boolean).join(" · ") || null;
}
