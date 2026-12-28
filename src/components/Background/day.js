// A background that goes along with the day: from the times the sun rises and sets here, as Home Assistant gives them. Two colors that slowly
// turn into the next two. Pure, so it can be tested without a browser.
const NIGHT = ["night", "night2"];
const COLORS = {
  night: "color-mix(in srgb, var(--indigo) 50%, var(--base))", night2: "color-mix(in srgb, var(--blue) 30%, var(--base))",
  orange: "var(--orange)", pink: "var(--pink)", yellow: "var(--yellow)", teal: "var(--teal)", blue: "var(--blue)", purple: "var(--purple)", indigo: "var(--indigo)",
};
const STEPS = 12; // this many small steps from one pair to the next: too small to see one happen

const minutes = (d) => d.getHours() * 60 + d.getMinutes();
// [minute of the day, top right, bottom left], in order. sun: { rise, set } (weather.js), or null when Home Assistant has no sun.
export function phases(sun) {
  const rise = sun ? minutes(new Date(sun.rise)) : 7 * 60;
  const set = sun ? minutes(new Date(sun.set)) : 20 * 60;
  const day = set - rise;
  if (day < 180) return [[0, ...NIGHT]]; // so far north that there is hardly a day: we leave it dark
  return [
    [rise - 75, ...NIGHT], [rise - 25, "purple", "indigo"], [rise + 10, "orange", "pink"], [rise + Math.min(100, day * 0.2), "teal", "yellow"],
    [rise + day * 0.45, "blue", "teal"], [rise + day * 0.7, "teal", "blue"], [set - Math.min(80, day * 0.12), "yellow", "orange"], [set, "orange", "pink"], [set + 45, "pink", "purple"], [set + 110, "indigo", "purple"], [set + 210, ...NIGHT],
  ];
}

const mix = (a, b, share) => (a === b || share === 0 ? COLORS[a] : `color-mix(in srgb, ${COLORS[b]} ${Math.round(share * 100)}%, ${COLORS[a]})`);
export function dayColors(now, sun) {
  const all = phases(sun);
  if (all.length < 2) return all[0].slice(1).map((c) => COLORS[c]);
  const DAY = 24 * 60;
  // the evening can run on past midnight
  const at = [minutes(now), minutes(now) + DAY].find((m) => m >= all[0][0] && m <= all.at(-1)[0]);
  if (at == null) return NIGHT.map((c) => COLORS[c]);
  const i = Math.max(0, all.findIndex((p, k) => k + 1 < all.length && at < all[k + 1][0]));
  const [from, one, two] = all[at >= all.at(-1)[0] ? all.length - 1 : i];
  const next = all[(at >= all.at(-1)[0] ? all.length - 2 : i) + 1];
  const share = next[0] > from ? Math.round(((at - from) / (next[0] - from)) * STEPS) / STEPS : 0;
  return [mix(one, next[1], share), mix(two, next[2], share)];
}
// For the example on the settings page: sunrise, the middle of the day and the evening.
export function dayExamples(sun) {
  const all = phases(sun);
  return [2, 4, 8].map((i) => (all[i] ?? all[0]).slice(1).map((c) => COLORS[c]));
}
