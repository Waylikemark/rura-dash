import { Plus, TextT } from "@phosphor-icons/react";
import ListGroup from "../ListGroup/ListGroup.jsx";
import SortableList from "../SortableList/SortableList.jsx";
import Segmented from "../controls/Segmented/Segmented.jsx";
import Switch from "../controls/Switch/Switch.jsx";
import { contentChoice, otherEntity, sameDevice } from "../../hass/content.js";
import { useHass } from "../../hass/HassContext.jsx";
import { entityIcon } from "../../icons/index.js";
import { RowIcon } from "../../pages/parts.jsx";

// Which text is shown for an entity (tile, badge, subtitle): the default, nothing, or parts of your choice in your order.
// content: undefined = default, [] = nothing. What you chose is on top and can be dragged; the rest is below it.
// onOther: opens the list to pick other entities; without it only the entity itself can be shown.
export default function ContentChoice({ e, content, label, none, onChange, onOther }) {
  const { hass } = useHass();
  const { chosen, rest } = contentChoice(hass, e, content);
  const related = onOther && chosen.length ? sameDevice(hass, e, content) : [];
  const iconOf = (o) => (otherEntity(o.id) ? entityIcon(otherEntity(o.id), hass.states[otherEntity(o.id)]) : TextT);
  const toggle = (o, on) => <Switch checked={on} label={o.label} onChange={(next) => onChange(next ? [...content, o.id] : content.filter((x) => x !== o.id))} />;
  return (
    <>
      <Segmented
        label={label} value={!content ? "default" : content.length ? "custom" : "none"}
        options={[{ value: "default", label: "Standaard" }, { value: "custom", label: "Zelf kiezen" }, { value: "none", label: none }]}
        onChange={(v) => onChange({ custom: content?.length ? content : ["state"], none: [] }[v])}
      />
      {chosen.length > 0 && (
        <>
          <SortableList
            items={chosen} onReorder={onChange}
            renderRow={(o) => <><RowIcon icon={iconOf(o)} tone="blue" /><span className="list-row-label">{o.label}</span>{toggle(o, true)}</>}
          />
          {rest.length > 0 && <ListGroup rows={rest.map((o) => ({ icon: TextT, tone: "gray", label: o.label, value: toggle(o, false) }))} />}
          {onOther && (
            <>
              <p className="section-note">{related.length ? "Van hetzelfde apparaat, of kies zelf een andere entiteit:" : "Ook de waarde van een andere entiteit, zoals het stroomverbruik:"}</p>
              <ListGroup rows={[
                ...related.map((o) => ({ icon: iconOf(o), tone: "gray", label: o.label, value: toggle(o, false) })),
                { icon: Plus, tone: "green", label: "Andere entiteit", onClick: onOther },
              ]} />
            </>
          )}
        </>
      )}
    </>
  );
}
