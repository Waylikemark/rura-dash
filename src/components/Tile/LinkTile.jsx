import { CaretRight } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import { navigateTo, useNavigate } from "../../hass/navigation.js";
import { iconById } from "../../icons/index.js";
import { tabsFrom } from "../../settings/layout.js";
import { targetOf } from "../../settings/links.js";
import { useSettings } from "../../settings/store.js";
import { TileText, sizeClasses } from "./Tile.jsx";
import { sizeOf } from "./size.js";

// How a shortcut looks. The arrow shows that it goes somewhere and switches nothing. Without a destination it cannot be tapped.
export function LinkCard({ tile, icon, name, problem, onClick }) {
  return (
    <div className={`tile link-tile is-bare ${tile.color ? "is-active" : ""} ${problem ? "is-unavailable" : ""} ${sizeClasses(sizeOf(tile))}`} style={tile.color && { "--color": `var(--${tile.color})` }}>
      <button type="button" className="tile-in tile-head" disabled={Boolean(problem)} onClick={onClick}>
        <TileText icon={icon} name={name} status={problem} filled />
      </button>
      {!problem && <CaretRight className="link-arrow" size={14} weight="bold" aria-hidden />}
    </div>
  );
}

// A shortcut to a tab or to a page of Home Assistant (settings/links.js).
export default function LinkTile({ tile }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const target = targetOf(hass, tabsFrom(useSettings().values), tile.link);
  return (
    <LinkCard
      tile={tile} icon={iconById(tile.icon) ?? target.icon} name={tile.name || target.name} problem={target.problem}
      onClick={() => (target.tab ? navigate(target.path) : navigateTo(target.path))}
    />
  );
}
