# Ontwikkelen

Rura Dash bestaat uit twee delen:

- **Het dashboard** (`src/`): een React-app, gebouwd met Vite. Home Assistant laadt hem als eigen pagina (`panel_custom`).
- **De integratie** (`custom_components/rura_dash/`): zet die pagina in de zijbalk en haalt pdf's van de FIA op.

Hoe de onderdelen werken, staat in [Ontwerp en werking](ontwerp.md).

## Opdrachten

| Opdracht | Wat het doet |
|---|---|
| `npm install` | Installeert de afhankelijkheden |
| `npm run dev` | Start de testmodus met het demohuis |
| `npm test` | Draait alle tests |
| `python3 -m unittest discover tests` | Tests van de integratie |
| `npm run build` | Bouwt het dashboard in `dist/` |
| `scripts/package.sh` | Maakt `rura_dash.zip` uit `dist/` en de integratie |

## Mappen

| Map | Inhoud |
|---|---|
| `src/components` | Onderdelen op het scherm: tegels, tabbalk, detailblad, F1 |
| `src/pages` | Het dashboard zelf en de instelschermen |
| `src/settings` | De indeling: opslaan, wijzigen, weergaven en back-up |
| `src/hass` | Alles wat met Home Assistant praat of entiteiten uitleest |
| `src/f1` | Gegevens van F1 Sensor |
| `src/pdf` | Pdf's tekenen |
| `src/icons` | Eigen iconen |
| `src/dev` | De testmodus en het demohuis |
| `tests` | Tests met Vitest |

## Testmodus

De testmodus bootst Home Assistant na. Wat je instelt, blijft in je browser. Achter het adres kun je opties zetten, bijvoorbeeld `?demo&fast`.

| Optie | Wat het nabootst |
|---|---|
| `demo` | Altijd het demohuis, ook als je een eigen huis hebt ingesteld |
| `fast` | Apparaten reageren meteen in plaats van vertraagd |
| `guest` | Een account zonder beheerrechten |
| `tablet` | Het account van een wandtablet, zonder beheerrechten |
| `alarm` | Een actieve lekkagemelding. `alarm=smoke` is rook, `alarm=all` allebei, `alarm=problem` een probleem met de printer. |
| `error` | Home Assistant weigert elke opdracht |
| `old` | Home Assistant zonder opslag voor de indeling |
| `noload` | Het laden van de indeling mislukt |
| `nomap` | Home Assistant zonder kaartdienst |
| `f1=<stand>` | F1 Sensor in een bepaalde stand: `opener`, `pre`, `live`, `stale`, `blocked`, `unavailable`, `missing`, `changed` of `nopdf` |

### Je eigen huis gebruiken

Maak `local/mockHome.js` met dezelfde exports als `src/dev/demoHome.js`. De map `local/` staat in `.gitignore` en komt dus niet op GitHub.

## Bouwen

`npm run build` maakt deze bestanden:

| Bestand | Inhoud |
|---|---|
| `rura-dash.js` | De lader. Dit bestand registreert de integratie. |
| `rura-dash-version.txt` | Het versienummer van het dashboard |
| `rura-dash-app-<versie>-<code>.js` | Het dashboard |
| `rura-dash-pdf-<code>.js` | pdf.js, wordt pas geladen als je een pdf opent |
| `rura-dash-icons-<code>.js` | Alle iconen van Phosphor, wordt pas geladen als er een nodig is |

Browsers bewaren bestanden van Home Assistant tot 31 dagen. Daarom vraagt de lader bij elk openen het versiebestand op, en laadt hij het dashboard dat daarbij hoort. Een update van alleen het dashboard is zo zichtbaar zonder herstart. Gebruik een bestandsnaam nooit opnieuw voor andere inhoud.

## Een versie uitbrengen

Waar we aan werken is eerst een testversie, zoals `1.33.0-beta.1`. Alleen wie pre-releases aan heeft staan, krijgt die. Is alles getest, dan komt `1.33.0` uit, voor iedereen.

**Testversie**

1. Kies het nummer met `npm version <nummer> --no-git-tag-version`:
   - Loopt er nog geen test, begin dan met `-beta.1`. Iets nieuws verhoogt het middelste nummer (`1.33.0-beta.1`), alleen reparaties het laatste (`1.32.2-beta.1`).
   - Loopt er al een, verhoog dan alleen het bètanummer. Ook een reparatie aan die testversie is gewoon de volgende bèta.
   - Komt er iets nieuws bij een test van alleen reparaties, ga dan van `1.32.2-beta.2` naar `1.33.0-beta.1` en pas de kop in de changelog aan.
2. Beschrijf de wijziging bovenaan `CHANGELOG.md`, met het nummer van de PR. Alle bèta's delen één stuk, met als kop `## 1.33.0 (nog niet uitgebracht)`. Een fout die alleen in een bèta zat, hoeft er niet in. Dit stuk wordt ook de tekst van de release.
3. Zet er **Herstart Home Assistant na deze update.** bij als er Python in `custom_components/` is gewijzigd sinds de vorige versie voor iedereen.
4. Wacht tot de test bij de PR groen is (`.github/workflows/test.yml`).
5. Merge de PR naar `main`. GitHub test en bouwt het project en publiceert de testversie als pre-release (`.github/workflows/build.yml`).

Bundel kleine wijzigingen in één PR.

**Versie voor iedereen**

1. Maak een PR die alleen `-beta.<n>` van het nummer haalt en in de changelog de datum invult.
2. Merge die PR. **Daarna krijgt iedereen de versie meteen.** Merge hem dus pas als alles is getest.

Bestaat het versienummer al, dan publiceert GitHub niets. De versie in `manifest.json` is in de repo altijd `0.0.0`; `scripts/package.sh` vult het nummer uit `package.json` in.

## De integratie controleren

Home Assistant heeft een eigen controle voor integraties, hassfest. Installeer uit de broncode van Home Assistant het pakket `packages/hassfest` en voer daar dit uit:

```bash
python -m script.hassfest --action validate --integration-path <pad naar custom_components/rura_dash>
```
