// Vite plugin: "virtual:icon-data" = every icon of Phosphor as { name: [regular paths, filled paths, English search words] }.
// Only the two weights we use, so all of them together are about 0.3 MB (compressed).
import { readFileSync, readdirSync } from "node:fs";
import { icons } from "@phosphor-icons/core";

const FOLDER = new URL("../node_modules/@phosphor-icons/react/dist/defs/", import.meta.url);
const LEFT_OUT = ["finn-the-human"]; // a character from a series, not ours to offer

function iconData() {
  const files = new Set(readdirSync(FOLDER));
  const data = {};
  for (const { name, pascal_name: component, tags } of icons) {
    if (LEFT_OUT.includes(name) || !files.has(`${component}.es.js`)) continue;
    const code = readFileSync(new URL(`${component}.es.js`, FOLDER), "utf8");
    const paths = (weight) => {
      const start = code.indexOf(`"${weight}",`);
      return [...code.slice(start, code.indexOf("\n  ]", start)).matchAll(/d: "([^"]+)"/g)].map((m) => m[1]);
    };
    data[name] = [paths("regular"), paths("fill"), tags.filter((t) => !t.startsWith("*")).join(" ")];
  }
  return data;
}

const ID = "virtual:icon-data";
export default () => ({
  name: "rura-dash-icon-data",
  resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
  load: (id) => (id === `\0${ID}` ? `export default ${JSON.stringify(iconData())};` : undefined),
});
