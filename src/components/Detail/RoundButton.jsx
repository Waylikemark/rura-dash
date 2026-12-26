import { Power } from "@phosphor-icons/react";

// Round button below the control, as in the Home app and Control Center.
export default function RoundButton({ icon: Icon, label, selected, pending, role, onClick }) {
  return (
    <button type="button" role={role} aria-checked={role ? selected : undefined} aria-label={label} title={label} className={`round-button ${selected ? "is-selected" : ""} ${pending ? "is-pending" : ""}`} onClick={onClick}>
      <Icon size={26} weight={Icon === Power ? "bold" : selected ? "fill" : "regular"} />
    </button>
  );
}
