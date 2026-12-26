// Vite plugin for a file next to the dashboard: puts a code of its content in the name, so the name only changes when the content does
// (browsers keep these files for 31 days), and writes that name in rura-dash-files.txt, where vite.config.js reads it.
import { createHash } from "node:crypto";
import { appendFileSync, readFileSync, renameSync } from "node:fs";

export default (name) => ({
  name: `extra-file-${name}`,
  writeBundle() {
    const hash = createHash("sha256").update(readFileSync(`dist/${name}`)).digest("hex").slice(0, 8);
    const versioned = name.replace(".js", `-${hash}.js`);
    renameSync(`dist/${name}`, `dist/${versioned}`);
    appendFileSync("dist/rura-dash-files.txt", `${versioned}\n`);
  },
});
