import { ChartLine, Drop, SidebarSimple, Waves } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Background, { BACKGROUNDS } from "../components/Background/Background.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { dayExamples } from "../components/Background/day.js";
import { sunTimes } from "../hass/weather.js";
import { useHass } from "../hass/HassContext.jsx";
import { save, useSettings } from "../settings/store.js";
import { SettingsScreen } from "./parts.jsx";

// Gear › appearance: light or dark, background, the tab bar and the graphs.
export default function SettingsAppearancePage() {
  const { hass } = useHass();
  const { values, all } = useSettings();
  const { appearance } = values;
  const patch = (part) => save(hass, (w) => ({ ...w, appearance: { ...w.appearance, ...part } }));
  return (
    <SettingsScreen title="Uiterlijk" subtitle={all.views.length > 1 ? `Weergave: ${values.name}` : "Geldt voor iedereen in huis"} backTo="/settings">
      <Section title="Licht of donker" note="Automatisch volgt Home Assistant, en die volgt normaal je toestel.">
        <Segmented
          label="Licht of donker" value={appearance.mode} onChange={(mode) => patch({ mode })}
          options={[{ value: "auto", label: "Automatisch" }, { value: "light", label: "Licht" }, { value: "dark", label: "Donker" }]}
        />
      </Section>
      <Section title="Achtergrond" note={{ tab: "Elk tabblad heeft zijn eigen kleur. Die kies je bij het tabblad zelf.", day: "De kleuren verlopen langzaam met de dag, van zonsopkomst tot nacht. De tijden komen van de zon in Home Assistant." }[appearance.background]}>
        <div className="background-choices" role="radiogroup" aria-label="Achtergrond">
          {BACKGROUNDS.map((a) => (
            <button key={a.id} type="button" role="radio" aria-checked={appearance.background === a.id} onClick={() => patch({ background: a.id })}>
              <span className="background-swatch">
                {a.id === "tab"
                  ? ["orange", "blue", "green"].map((k) => <span key={k}><Background choice="tab" tabColor={k} /></span>)
                  : a.id === "day" ? dayExamples(sunTimes(hass)).map((c) => <span key={c[0]}><Background choice="day" day={c} /></span>)
                  : <Background choice={a.id} />}
              </span>
              {a.label}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Beweging" note="Een icoon beweegt mee met wat het apparaat meldt: een lamp gloeit op, een rolluik zakt, een wasmachine draait. Per tegel uit te zetten bij het icoon. Heeft je toestel &quot;beperk beweging&quot; aan, dan staat alles stil.">
        <ListGroup
          rows={[{ icon: Waves, tone: "teal", label: "Tegels bewegen mee", value: <Switch checked={appearance.motion} label="Tegels bewegen mee" onChange={(motion) => patch({ motion })} /> }]}
        />
      </Section>
      <Section title="Tabbalk" note="Uit: een rustige, bijna dichte balk.">
        <ListGroup
          rows={[{ icon: Drop, tone: "blue", label: "Liquid glass", value: <Switch checked={appearance.glass} label="Liquid glass" onChange={(glass) => patch({ glass })} /> }]}
        />
      </Section>
      <Section title="Zijbalk" note="De knop linksboven opent het menu van Home Assistant, als dat niet al in beeld is. Zet je hem uit, bijvoorbeeld voor een wandtablet, dan zien alleen beheerders hem nog.">
        <ListGroup
          rows={[{ icon: SidebarSimple, tone: "gray", label: "Knop voor iedereen", value: <Switch checked={appearance.sidebarButton} label="Knop voor de zijbalk voor iedereen" onChange={(sidebarButton) => patch({ sidebarButton })} /> }]}
        />
      </Section>
      <Section title="Grafieken" note="De waarden links en de tijden onder een grafiek in het detailblad.">
        <ListGroup
          rows={[{ icon: ChartLine, tone: "indigo", label: "Labels tonen", value: <Switch checked={appearance.graphLabels} label="Labels bij grafieken tonen" onChange={(graphLabels) => patch({ graphLabels })} /> }]}
        />
      </Section>
    </SettingsScreen>
  );
}
