import { isClean } from "../../hass/vacuum.js";
import { currentTabs } from "../../settings/layout.js";

// A tile for rooms opens the same sheet as the robot itself: with what was chosen at the tile of the robot, if there is one.
export const sheetTile = (tile) => (isClean(tile) ? currentTabs().flatMap((t) => t.groups.flatMap((g) => g.tiles)).find((x) => x.entity === tile.entity && !isClean(x)) : tile);
