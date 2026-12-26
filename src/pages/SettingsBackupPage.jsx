import { useState } from "react";
import { ClipboardText, UploadSimple } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { copyText } from "../hass/copy.js";
import { useSettings } from "../settings/store.js";
import { exportSettings, importSettings } from "../settings/backup.js";
import { DangerButton, SettingsScreen } from "./parts.jsx";

// Keep or restore the layout as text. Text works everywhere; downloading files does not work in every app.
export default function SettingsBackupPage() {
  const { hass, element } = useHass();
  const { all } = useSettings();
  const [copied, setCopied] = useState(null);
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const current = exportSettings(all);

  const copy = async () => {
    setCopied((await copyText(current, element?.shadowRoot ?? undefined)) ? "Gekopieerd" : "Kopiëren lukt hier niet");
  };
  const restore = async () => {
    const result = await importSettings(hass, text);
    setInvalid(result === "invalid");
    if (result === "saved") setText(""); // not saved: the text stays, so you can try again
  };

  return (
    <SettingsScreen title="Back-up" subtitle="Van alle weergaven, tabbladen en tegels" backTo="/settings">
      <Section title="Bewaren" note="Bewaar deze tekst ergens, bijvoorbeeld in een notitie. Lukt kopiëren niet, selecteer dan zelf de tekst.">
        <Glass className="list-group">
          <textarea className="settings-code" aria-label="Huidige indeling" readOnly rows={6} value={current} onFocus={(ev) => ev.target.select()} />
        </Glass>
        <ListGroup rows={[{ icon: ClipboardText, tone: "blue", label: "Kopieer indeling", value: copied, onClick: copy }]} />
      </Section>
      <Section title="Terugzetten" note={invalid ? "Dit is geen geldige indeling. Er is niets gewijzigd." : "Plak hier een bewaarde indeling. Dit vervangt alles wat er nu staat, voor iedereen in huis. Een oude tekst met één indeling vervangt alleen de weergave die je nu bekijkt."}>
        <Glass className="list-group">
          <textarea className="settings-code" aria-label="Indeling om terug te zetten" rows={6} value={text} placeholder="Plak hier de tekst" spellCheck={false}
            onChange={(ev) => (setText(ev.target.value), setInvalid(false))} />
        </Glass>
        {text.trim() && <DangerButton icon={UploadSimple} label="Indeling terugzetten" confirmLabel="Tik nogmaals om alles te vervangen" onClick={restore} />}
      </Section>
    </SettingsScreen>
  );
}
