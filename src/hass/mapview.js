// Looking at a picture up close: zooming, moving and turning it in quarter turns. A view is { turn, scale, x, y }: x and y are how far the
// middle of the picture is from the middle of the frame (pixels on the screen).
export const MAX_SCALE = 8;
export const START = { scale: 1, x: 0, y: 0 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// How large the picture is at scale 1, and how high the frame. The picture fills the width, unless it would get too high.
// width/height: of the picture itself, not turned; boxWidth/boxHeight: as you see it.
export function fit(natural, turn, frameWidth, maxHeight, minHeight = 160) {
  const across = turn % 2 === 1;
  const [w, h] = across ? [natural.height, natural.width] : [natural.width, natural.height];
  const k = Math.min(frameWidth / w, maxHeight / h);
  return { width: natural.width * k, height: natural.height * k, boxWidth: w * k, boxHeight: h * k, frameHeight: Math.max(minHeight, h * k) };
}

// Never further than its edge: there is always picture in the frame.
export function limit(view, size, frameWidth) {
  const scale = clamp(view.scale, 1, MAX_SCALE);
  const room = (box, frame) => Math.max(0, (box * scale - frame) / 2);
  const [rx, ry] = [room(size.boxWidth, frameWidth), room(size.boxHeight, size.frameHeight)];
  return { ...view, scale, x: clamp(view.x, -rx, rx) || 0, y: clamp(view.y, -ry, ry) || 0 };
}

// To another scale, with the point px, py (from the middle of the frame) staying under your fingers.
export function zoomAt(view, scale, px = 0, py = 0) {
  const to = clamp(scale, 1, MAX_SCALE);
  const k = to / view.scale;
  return { ...view, scale: to, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
}
