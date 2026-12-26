// Icons from the big set ("ph:<name>"): drawn from a file of their own, which only loads when such an icon is needed. The ones a dashboard uses
// are kept on the device, so after the first time they are there at once.
import { useEffect, useSyncExternalStore } from "react";

const KEPT = "rura-dash-icons";
const drawn = new Map(); // name -> [regular paths, filled paths]
try {
  for (const [name, paths] of Object.entries(JSON.parse(localStorage.getItem(KEPT)) ?? {})) if (Array.isArray(paths) && paths.every(Array.isArray)) drawn.set(name, paths);
} catch {
  /* nothing kept, or no storage */
}

const listeners = new Set();
const subscribe = (f) => (listeners.add(f), () => listeners.delete(f));

let loading = null;
// All icons: { name: [regular paths, filled paths, English words] }. Fails without a connection; asking again tries again.
export function loadIcons() {
  loading ??= (import.meta.env.DEV ? import("./data.js") : import(/* @vite-ignore */ new URL(__ICONS_FILE__, import.meta.url).href))
    .then((m) => m.default)
    .catch((err) => {
      loading = null;
      throw err;
    });
  return loading;
}

async function need(name) {
  if (drawn.has(name)) return;
  try {
    const found = (await loadIcons())[name];
    if (!found) return;
    drawn.set(name, found.slice(0, 2));
    listeners.forEach((f) => f());
    localStorage.setItem(KEPT, JSON.stringify(Object.fromEntries(drawn)));
  } catch (err) {
    console.warn("Loading an icon failed", name, err);
  }
}

// The same properties as an icon of Phosphor (size, weight). Bold is drawn as regular.
export const PathIcon = ({ paths, size = 24, weight, style, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 256 256" fill="currentColor" style={style} className={className} aria-hidden>
    {paths?.[weight === "fill" ? 1 : 0].map((d) => <path key={d} d={d} />)}
  </svg>
);

const components = new Map(); // always the same component for the same name, otherwise React would start over every time
// Until its paths are there the place stays empty: never another icon first.
export function libraryIcon(name) {
  if (!components.has(name)) {
    const paths = () => drawn.get(name);
    components.set(name, function LibraryIcon(props) {
      const shown = useSyncExternalStore(subscribe, paths, paths);
      useEffect(() => void need(name), []);
      return <PathIcon {...props} paths={shown} />;
    });
  }
  return components.get(name);
}
