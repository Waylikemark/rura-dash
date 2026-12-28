import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("__VERSION__", "0.0.0");
const { versionText } = await import("../src/version.js");
const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

describe("version", () => {
  it("shows the code of the build when the file name has one", () => {
    expect(versionText("1.7.0", "https://ha.example/local/rura-dash-app-1.7.0-a1b2c3d4.js")).toBe("1.7.0 (a1b2c3d4)");
    expect(versionText("1.33.0-beta.2", "https://ha.example/local/rura-dash-app-1.33.0-beta.2-a1b2c3d4.js")).toBe("1.33.0-beta.2 (a1b2c3d4)");
    expect(versionText("1.7.0", "http://localhost:5173/src/version.js")).toBe("1.7.0");
  });
  it("is the same in package.json, package-lock.json and at the top of the changelog", () => {
    const { version } = JSON.parse(read("package.json"));
    expect(JSON.parse(read("package-lock.json")).version).toBe(version);
    const [, top, when] = read("CHANGELOG.md").match(/^## (\d+\.\d+\.\d+) \((.*)\)$/m);
    const [final, beta] = version.split("-");
    expect(top).toBe(final);
    if (beta) expect(beta).toMatch(/^beta\.[1-9]\d*$/);
    // A test version has no date yet, a version for everyone does.
    expect(when).toMatch(beta ? /^nog niet uitgebracht$/ : /^\d+ [a-z]+ \d{4}$/);
  });
});
