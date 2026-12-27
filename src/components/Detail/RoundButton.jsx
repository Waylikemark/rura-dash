import { Pause, Play, Power, Stop } from "@phosphor-icons/react";

// Round button below the control, as in the Home app and Control Center.
export default function RoundButton({ icon: Icon, label, selected, pending, role, disabled, onClick }) {
  return (
    <button type="button" disabled={disabled} role={role} aria-checked={role ? selected : undefined} aria-label={label} title={label} className={`round-button ${selected ? "is-selected" : ""} ${pending ? "is-pending" : ""}`} onClick={onClick}>
      <Icon size={26} weight={Icon === Power ? "bold" : [Play, Pause, Stop].includes(Icon) ? "fill" : selected ? "fill" : "regular"} />
    </button>
  );
}
