import { COLOR_NAMES, TAB_COLORS } from "../components/Background/Background.jsx";
import { useEffect, useState } from "react";
import { CaretLeft, Trash, Warning } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import GlassButton from "../components/GlassButton/GlassButton.jsx";
import Page from "../components/Page/Page.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Section from "../components/Section/Section.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Stepper from "../components/controls/Stepper/Stepper.jsx";
import { COLUMNS, MAX_ROWS, sizeOf } from "../components/Tile/size.js";
import TextField from "../components/controls/TextField/TextField.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { iconName } from "../icons/catalog.js";
import { iconById } from "../icons/index.js";
import { useSettings } from "../settings/store.js";

// Shared building blocks of the settings screens.

export const settingsPath = (...ids) => ["/settings", ...ids.filter(Boolean).map(encodeURIComponent)].join("/");

// A settings screen with a back button. exists=false: the item was removed (on another device).
export function SettingsScreen({ title, subtitle, backTo, exists = true, children }) {
  const { hass } = useHass();
  const { status, error, loaded } = useSettings();
  const back = useGoBack(backTo);
  const allowed = hass.user?.is_admin === true;
  return (
    <Page title={exists ? title : "Instellingen"} subtitle={exists ? subtitle : undefined} className="settings"
      leading={<GlassButton icon={CaretLeft} label="Terug" onClick={() => back()} />}>
      {status === "too-old" && <Banner color="orange">Je Home Assistant is ouder dan 2025.12 en kan deze instellingen nog niet bewaren.</Banner>}
      {status === "error" && loaded && <Banner color="red">Opslaan is mislukt ({error}). Probeer het nog eens.</Banner>}
      {status === "error" && !loaded && <Banner color="red">Je indeling is nog niet geladen ({error}). Aanpassen kan zodra dat gelukt is; het dashboard blijft het proberen.</Banner>}
      {!allowed ? <Section note="Alleen beheerders van Home Assistant kunnen dit wijzigen." />
        : !exists ? <Section note="Dit bestaat niet (meer)." />
        : <fieldset className="settings-body" disabled={!loaded}>{children}</fieldset>}
    </Page>
  );
}

const Banner = ({ color, children }) => (
  <Glass className="settings-banner">
    <Warning size={22} weight="fill" color={`var(--${color})`} />
    <p>{children}</p>
  </Glass>
);

export const FieldRow = ({ icon, tone = "blue", label, value, placeholder, onChange }) => (
  <Glass className="list-group">
    <label className="list-row">
      <RowIcon icon={icon} tone={tone} />
      <span className="settings-field-name">{label}</span>
      <TextField label={label} value={value} placeholder={placeholder} onChange={onChange} />
    </label>
  </Glass>
);

// The chosen icon; tapping it opens the page with all icons (IconPage.jsx). automatic: the icon when nothing is chosen.
export function IconRow({ selected, automatic, to }) {
  const navigate = useNavigate();
  const icon = iconById(selected) ?? automatic ?? iconById("squares");
  return <ListGroup rows={[{ icon, tone: "blue", label: "Icoon", value: iconName(iconById(selected) && selected) ?? "Automatisch", onClick: () => navigate(to) }]} />;
}

// Colored circles; "A" = automatic (nothing chosen).
export function ColorPicker({ value, onChange }) {
  return (
    <div className="settings-colors" role="radiogroup" aria-label="Kleur">
      <button type="button" role="radio" aria-checked={!value} aria-label="Automatisch" className="is-auto" style={{ "--color": "var(--gray)" }} onClick={() => onChange(undefined)}>A</button>
      {TAB_COLORS.map((k) => (
        <button key={k} type="button" role="radio" aria-label={COLOR_NAMES[k]} aria-checked={value === k} style={{ "--color": `var(--${k})` }} onClick={() => onChange(k)} />
      ))}
    </div>
  );
}

// Red button at the bottom (remove, reset): needs a second tap to confirm, which expires after 3 s.
export function DangerButton({ icon = Trash, label, confirmLabel, onClick }) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(t);
  }, [confirming]);
  return (
    <Glass className="list-group">
      <button
        type="button"
        className="list-row settings-danger"
        onClick={() => {
          if (confirmLabel && !confirming) return setConfirming(true);
          setConfirming(false);
          onClick();
        }}
      >
        <RowIcon icon={icon} tone="red" />
        <span className="list-row-label">{confirming ? confirmLabel : label}</span>
      </button>
    </Glass>
  );
}

// Icon in a colored box as in the Settings app.
export const RowIcon = ({ icon: Icon, tone }) => (
  <span className="list-row-icon" style={{ background: `var(--${tone})` }}>
    <Icon size={18} weight="fill" />
  </span>
);


// Width and height of one or more tiles. If they differ, nothing is selected.
export function SizeFields({ tiles, onChange }) {
  const sizes = tiles.map(sizeOf);
  const shared = (k) => (sizes.every((m) => m[k] === sizes[0][k]) ? sizes[0][k] : null);
  return (
    <div className="size-fields">
      <div><span>Breedte</span><Segmented label="Breedte" options={COLUMNS} value={shared("columns")} onChange={(columns) => onChange({ columns })} /></div>
      <div><span>Hoogte</span><Stepper compact value={shared("rows")} min={1} max={MAX_ROWS} step={1} format={(v) => v ?? "–"} onChange={(rows) => onChange({ rows })} /></div>
    </div>
  );
}
