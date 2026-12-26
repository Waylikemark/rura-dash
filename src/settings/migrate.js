// Stored layouts carry the format they were written in. Older ones are converted while loading, so every tile keeps doing what it did.
import { kindOf } from "../hass/selectors.js";

export const FORMAT = 2;

// Format 1 (before 1.19.2): the icon of a lamp, switch or media player followed "tap" as soon as that was chosen. Now it stands on its own,
// so what it did then becomes a choice of its own.
function ownIconTap(tile) {
  const { tap, iconTap } = tile.actions ?? {};
  const alone = tile.entity && ["toggle", "media"].includes(kindOf(tile.entity));
  const members = tile.members && { members: tile.members.map(ownIconTap) };
  return { ...tile, ...members, ...(alone && tap && !iconTap && { actions: { ...tile.actions, iconTap: tap } }) };
}

export const migrateTabs = (tabs) => tabs && tabs.map((t) => ({ ...t, groups: t.groups.map((g) => ({ ...g, tiles: g.tiles.map(ownIconTap) })) }));
