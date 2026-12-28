// The start: one empty tab. Everything else is added in the settings and stored in Home Assistant.
// The reset button in the settings brings you back here.
//
// tab:    { id, name, icon, groups }     group: { id, name, tiles }
// now:    { id, now, items }, what matters now, between the tiles (hass/now.js)
// tile:   { id, entity, name?, icon?, columns?, rows?, controls?, content?, actions?, color?, confirm?, noSpin? (stands still, see Tile/motion.jsx), showIf? }
// bundle: like a tile, but with members: [{ id, entity, name?, icon? }] instead of entity
// f1:     between the tiles, { id, f1: kind, ...options } (f1/blocks.js)
// link:   a shortcut, { id, link, name?, icon?, color?, columns?, rows?, showIf? } (links.js)
// title:  between the tiles, { id, heading, sub? }
// columns/rows: Tile/size.js, controls: Tile/controls.js, actions: Tile/tapActions.js, content: hass/content.js
export const DEFAULT_TABS = [{ id: "home", name: "Thuis", icon: "house", groups: [] }];
