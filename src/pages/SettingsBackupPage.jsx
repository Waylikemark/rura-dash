import { useState } from "react";
import { ArrowCounterClockwise, BookmarkSimple, CaretRight, ClipboardText, ClockCounterClockwise, Copy, Plus } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { copyText } from "../hass/copy.js";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { useNow } from "../hass/useNow.js";
import { useSettings } from "../settings/store.js";
import { exportSettings, layoutData, readLayout } from "../settings/backup.js";
import { KIND_TEXT, MAX_AUTOMATIC, hasLayout, keep, putBack, removeBackup, summary, useAttempt, useBackups, whenText } from "../settings/backups.js";
import { DangerButton, RowIcon, SettingsScreen, settingsPath } from "./parts.jsx";

const RESTORE_NOTE = "Dit vervangt alle weergaven en wie wat ziet, voor iedereen in huis. Wat er nu staat, wordt eerst bewaard.";

// Gear › back-up: keep the layout in Home Assistant, the list of copies, and taking it to another Home Assistant.
export default function SettingsBackupPage() {
  const { hass, element } = useHass();
  const navigate = useNavigate();
  const now = useNow();
  const { all } = useSettings();
  const { list, error } = useBackups(hass);
  const [problem, attempt] = useAttempt();
  const [kept, setKept] = useState(null);
  const [copied, setCopied] = useState(null); // null | true | false
  const empty = !hasLayout(layoutData(all));

  const keepNow = async () => {
    if (kept === "Bewaren…") return;
    setKept("Bewaren…");
    setKept((await attempt(() => keep(hass))) ? "Bewaard" : null);
  };
  return (
    <SettingsScreen title="Back-up" subtitle="Van alle weergaven, tabbladen en tegels" backTo="/settings">
      <Section note={problem ? `Bewaren is mislukt (${problem}).` : empty ? "Er is nog niets om te bewaren." : undefined}>
        {!empty && <ListGroup rows={[{ icon: Plus, tone: "green", label: "Nu bewaren", value: kept, onClick: keepNow }]} />}
      </Section>
      <Section
        title="Bewaard"
        note={error ? `De back-ups kunnen niet geladen worden (${error}).` : !list ? "Laden…"
          : `${list.length ? "" : "Er zijn nog geen back-ups. "}Voor je eerste wijziging van een dag wordt je indeling vanzelf bewaard. De laatste ${MAX_AUTOMATIC} automatische blijven staan. Wat je zelf bewaart, blijft tot je het verwijdert.`}
      >
        {list?.length > 0 && (
          <Glass className="list-group">
            {list.map((b) => (
              <button key={b.id} type="button" className="list-row" onClick={() => navigate(settingsPath("backup", b.id))}>
                <RowIcon icon={b.kind === "self" ? BookmarkSimple : ClockCounterClockwise} tone={b.kind === "self" ? "blue" : "gray"} />
                <span className="list-row-label backup-label">{whenText(b.at, now)}<small>{KIND_TEXT[b.kind]} · {summary(b.data)}</small></span>
                <CaretRight size={14} weight="bold" className="list-row-chevron" />
              </button>
            ))}
          </Glass>
        )}
      </Section>
      <Section title="Naar een ander Home Assistant" note={copied === false ? "Kopiëren lukt hier niet. Selecteer de tekst hierboven zelf." : undefined}>
        <ListGroup
          rows={[
            !empty && { icon: Copy, tone: "indigo", label: "Kopieer als tekst", value: copied && "Gekopieerd", onClick: async () => setCopied(await copyText(exportSettings(all), element?.shadowRoot ?? undefined)) },
            { icon: ClipboardText, tone: "indigo", label: "Plak een indeling", onClick: () => navigate(settingsPath("backup", "paste")) },
          ].filter(Boolean)}
        />
        {copied === false && (
          <Glass className="list-group">
            <textarea className="settings-code" aria-label="Huidige indeling" readOnly rows={6} value={exportSettings(all)} onFocus={(ev) => ev.target.select()} />
          </Glass>
        )}
      </Section>
    </SettingsScreen>
  );
}

// One copy: what is in it, put it back or remove it.
export function BackupPage({ backupId }) {
  const { hass } = useHass();
  const now = useNow();
  const back = useGoBack(settingsPath("backup"));
  const { list, error } = useBackups(hass);
  const [problem, attempt] = useAttempt();
  const backup = list?.find((b) => b.id === backupId);
  const loading = !list;
  const remove = async () => {
    if (await attempt(() => removeBackup(hass, backupId))) back();
  };
  return (
    <SettingsScreen title={backup ? whenText(backup.at, now) : "Back-up"} subtitle={backup && KIND_TEXT[backup.kind]} backTo={settingsPath("backup")} exists={loading || Boolean(backup)}>
      {loading && <Section note={error ? `De back-ups kunnen niet geladen worden (${error}).` : "Laden…"} />}
      {backup && (
        <>
          <Section title="Wat erin zit">
            <Glass className="list-group">
              {backup.data.views.map((v) => (
                <div key={v.id} className="list-row">
                  <span className="list-row-label backup-label">{v.name}<small>{(v.tabs ?? []).map((t) => t.name || "Nieuw").join(", ") || "Geen tabbladen"}</small></span>
                </div>
              ))}
            </Glass>
          </Section>
          <PutBack data={backup.data} />
          <Section note={problem ? `Verwijderen is mislukt (${problem}).` : undefined}>
            <DangerButton label="Back-up verwijderen" confirmLabel="Tik nogmaals om te verwijderen" onClick={remove} />
          </Section>
        </>
      )}
    </SettingsScreen>
  );
}

// A layout as text, from another Home Assistant.
export function PasteBackupPage() {
  const [text, setText] = useState("");
  const data = text.trim() ? readLayout(text) : null;
  return (
    <SettingsScreen title="Plak een indeling" subtitle="Van een ander Home Assistant" backTo={settingsPath("backup")}>
      <Section note={text.trim() && !data ? "Dit is geen geldige indeling." : data ? `Hierin: ${summary(Array.isArray(data.views) ? data : { views: [data] })}.` : "Kies in het andere huis Kopieer als tekst en plak die tekst hier."}>
        <Glass className="list-group">
          <textarea className="settings-code" aria-label="Indeling om terug te zetten" rows={8} value={text} placeholder="Plak hier de tekst" spellCheck={false} onChange={(ev) => setText(ev.target.value)} />
        </Glass>
      </Section>
      {data && <PutBack data={data} note={Array.isArray(data.views) ? undefined : "Deze oude tekst vervangt alleen de weergave die je nu bekijkt. Wat er nu staat, wordt eerst bewaard."} />}
    </SettingsScreen>
  );
}

function PutBack({ data, note = RESTORE_NOTE }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const [problem, attempt] = useAttempt();
  const [busy, setBusy] = useState(false);
  const restore = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await attempt(async () => {
      if (!(await putBack(hass, data))) throw new Error("Home Assistant heeft het niet opgeslagen");
    });
    setBusy(false);
    if (ok) navigate("/");
  };
  return (
    <Section note={problem ? `Terugzetten is mislukt (${problem}). Er is niets gewijzigd.` : note}>
      <DangerButton icon={ArrowCounterClockwise} label={busy ? "Terugzetten…" : "Terugzetten"} confirmLabel="Tik nogmaals om alles te vervangen" onClick={restore} />
    </Section>
  );
}
