import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText } from "../src/hass/copy.js";

afterEach(() => vi.unstubAllGlobals());
const page = (works) => {
  const field = { style: {}, select: vi.fn(), setSelectionRange: vi.fn(), remove: vi.fn() };
  vi.stubGlobal("document", { createElement: () => field, execCommand: vi.fn(() => works), body: {} });
  return { field, root: { appendChild: vi.fn() } };
};

describe("copying", () => {
  it("uses the clipboard when the browser allows it", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { root } = page(true);
    expect(await copyText("x", root)).toBe(true);
    expect(root.appendChild).not.toHaveBeenCalled();
  });
  it("falls back on http, where there is no clipboard, and cleans up", async () => {
    vi.stubGlobal("navigator", {});
    const { root, field } = page(true);
    expect(await copyText("layout", root)).toBe(true);
    expect([root.appendChild.mock.calls[0][0], field.value]).toEqual([field, "layout"]);
    expect(field.remove).toHaveBeenCalled();
  });
  it("is honest when neither works", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => { throw new Error("no"); } } });
    expect(await copyText("x", page(false).root)).toBe(false);
  });
});
