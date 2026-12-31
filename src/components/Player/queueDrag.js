// Dragging a song through the queue. Pure helpers, so they can be tested without a browser.

export const EDGE_PX = 56; // this close to the top or bottom the list scrolls along
const FASTEST = 14; // px per frame

// Where the row you drag would land.
export const targetOf = ({ index, dy, height }, count) => Math.max(0, Math.min(count - 1, index + Math.round(dy / height)));

export function moved(items, from, to) {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

// How far the list scrolls in this frame: faster the closer the finger is to the edge.
export function scrollSpeed(y, top, bottom, edge) {
  const deep = (d) => Math.min(1, Math.max(0, (edge - d) / edge));
  return FASTEST * (deep(bottom - y) - deep(y - top));
}
