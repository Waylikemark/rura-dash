// From one sheet to the other as one movement: the sheet grows into the large player, or the player shrinks into the sheet, and the cover
// travels along. The sheet that leaves is gone from React by then, so we show a copy of it that fades while the shapes change place.
const MS = 460;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const COVER = ".media-art, .player-art > div, .player-title .playing-art";
const box = (el) => el.getBoundingClientRect();

// Call this before the first sheet closes. null: no movement (the visitor asked for less, or an old browser).
export function snapshot(sheet) {
  if (!sheet?.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
  const copy = sheet.cloneNode(true);
  const cover = sheet.querySelector(COVER);
  if (cover) copy.querySelector(COVER).style.visibility = "hidden";
  for (const name of ["role", "aria-modal", "aria-label"]) copy.removeAttribute(name);
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  return { copy, at: box(sheet), scroll: sheet.querySelector(".detail-scroll")?.scrollTop ?? 0, cover: cover && { at: box(cover), inside: cover.innerHTML, style: looks(cover), icon: iconOf(cover) && box(iconOf(cover)).width } };
}
const looks = (el) => {
  const { borderRadius, backgroundColor } = getComputedStyle(el);
  const color = getComputedStyle(iconOf(el) ?? el).color;
  return { borderRadius, backgroundColor, color };
};
const iconOf = (el) => el.querySelector(".no-art svg");
const px = (n) => `${n}px`;

// root: the layer of the new sheet, over the whole screen. Call this in a layout effect, once the new sheet has its size.
export function morph(root, sheet, from) {
  if (!from || from.used) return;
  from.used = true; // also when React runs the effect again
  root.classList.add("is-morphing"); // stays: without it the usual entrance would start after all
  const screen = box(root), to = box(sheet), old = from.at;
  const grows = to.height > old.height;
  const timing = { duration: MS, easing: EASE, fill: "both" };
  const place = (el, r) => Object.assign(el.style, { position: "absolute", left: px(r.left - screen.left), top: px(r.top - screen.top), width: px(r.width), height: px(r.height), margin: 0, pointerEvents: "none" });

  const { copy } = from;
  place(copy, old);
  Object.assign(copy.style, { maxHeight: "none", animation: "none", transform: "none", zIndex: 1, backdropFilter: "none", webkitBackdropFilter: "none" });
  root.append(copy);
  const inner = copy.querySelector(".detail-scroll");
  if (inner) inner.scrollTop = from.scroll;

  // The larger of the two moves, cut to the shape of the smaller one at one end. The tops always stay together.
  const [large, small, moving] = grows ? [to, old, sheet] : [old, to, copy];
  const dy = small.top - large.top;
  const asSmall = { transform: `translateY(${dy}px)`, clipPath: `inset(0 ${large.right - small.right}px ${large.bottom + dy - small.bottom}px ${small.left - large.left}px round 34px)` };
  const asLarge = { transform: "translateY(0)", clipPath: "inset(0 0 0 0 round 34px)" };
  const running = [moving.animate(grows ? [asSmall, asLarge] : [asLarge, asSmall], timing)];
  running.push(copy.animate(grows ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: grows ? MS * 0.5 : MS * 0.75, easing: "ease-out", fill: "both" }));
  if (grows) running.push(copy.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-dy}px)` }], timing));

  const cover = sheet.querySelector(COVER);
  let flying = null;
  if (cover && from.cover) {
    // where it ends, without the movement of the sheet it is in
    running.forEach((a) => a.pause());
    if (grows) running[0].currentTime = MS;
    const end = box(cover);
    if (grows) running[0].currentTime = 0;
    running.forEach((a) => a.play());
    flying = document.createElement("div");
    flying.className = "morph-cover";
    flying.setAttribute("aria-hidden", "true");
    flying.innerHTML = from.cover.inside;
    place(flying, end);
    root.append(flying);
    const frame = (r, style) => ({ left: px(r.left - screen.left), top: px(r.top - screen.top), width: px(r.width), height: px(r.height), ...style });
    running.push(flying.animate([frame(from.cover.at, from.cover.style), frame(end, looks(cover))], timing));
    // no cover but an icon: that grows from its own size to its own size
    const icon = iconOf(flying), ends = iconOf(cover);
    if (icon && ends) running.push(icon.animate([{ width: px(from.cover.icon) }, { width: px(box(ends).width) }], timing));
    running.push(cover.animate([{ opacity: 0 }, { opacity: 0 }], { duration: MS }));
  }
  Promise.allSettled(running.map((a) => a.finished)).then(() => {
    copy.remove();
    flying?.remove();
    running.forEach((a) => a.cancel());
  });
}
