// Dragging a song through the queue.
import { expect, it } from "vitest";
import { moved, scrollSpeed, targetOf } from "../src/components/Player/queueDrag.js";

it("lands on the row it is over, within the list", () => {
  const at = (dy) => targetOf({ index: 2, dy, height: 58 }, 5);
  expect([at(0), at(20), at(40), at(-70), at(-900), at(900)]).toEqual([2, 2, 3, 1, 0, 4]);
});
it("puts the song in its new place", () => {
  expect(moved(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
  expect(moved(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
});
it("scrolls along near an edge only", () => {
  expect(scrollSpeed(200, 0, 400, 50)).toBe(0);
  expect(scrollSpeed(10, 0, 400, 50)).toBeLessThan(0);
  expect(scrollSpeed(395, 0, 400, 50)).toBeGreaterThan(scrollSpeed(370, 0, 400, 50));
});
