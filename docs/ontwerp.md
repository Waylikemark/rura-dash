# Ontwerp en werking

Per onderdeel: hoe het werkt, waar de code staat en welke keuzes bewust zijn gemaakt. Lees het betreffende stuk voordat je iets wijzigt, en werk het bij als een keuze verandert.

- [Uitgangspunten](#uitgangspunten)
- [Indeling en opslag](#indeling-en-opslag)
- [Weergaven en startpagina](#weergaven-en-startpagina)
- [Tabbladen](#tabbladen)
- [Tegels](#tegels)
- [Apparaten](#apparaten)
- [Blok Nu](#blok-nu)
- [Detailblad](#detailblad)
- [Geschiedenis en grafieken](#geschiedenis-en-grafieken)
- [Formule 1](#formule-1)
- [Uiterlijk](#uiterlijk)
- [Integratie](#integratie)

## Uitgangspunten

### Alleen gemelde standen

Het dashboard toont alleen standen die Home Assistant heeft gemeld. Tik je op verwarmen, dan staat er pas "Verwarmt" als de thermostaat dat meldt.

- `entity.state` en `entity.attributes` zijn altijd echt. Een aangevraagde maar nog niet bevestigde waarde staat in `entity._requested` (`src/hass/requested.js`) en geeft alleen een signaal dat er iets onderweg is (`.is-pending`, een streepje op een schuif).
- Er zijn twee uitzonderingen: de waarde onder je vinger, en wat je met − en + instelt (doeltemperatuur en tv-vertraging). Die waarde knippert zacht tot hij is bevestigd.
- Een scène, script of knop toont pas een vinkje als Home Assistant de opdracht heeft aangenomen, en bij een fout een kruisje.
- Een onbereikbaar apparaat toont "Niet bereikbaar", nooit "Uit" of "Dicht". Een rolluik zonder gemelde positie toont geen percentage.
- Een tegel of blok toont wat zijn eigen bron meldt. Een lege sensor vullen we niet aan uit andere bronnen, met een berekening of met iets wat we zelf onthouden.
- Gegevens die een integratie wel levert, laten we niet weg. Een voorlopige racetijd staat er dus gewoon, met de vermelding dat hij voorlopig is.

Nieuwe bediening krijgt een geval in `tests/facts.test.jsx`.

### Fouten blijven klein

React haalt bij één fout het hele dashboard weg. Daarom zit er een `Guard` (`components/Guard/Guard.jsx`) om elke tegel, elk F1-blok, elke groep, elk onderdeel van ondertitel en badges, het detailblad, elke pagina en het geheel (`panel.jsx`). Een nieuw soort onderdeel krijgt er ook een.

De vervangende tekst "Kan niet getoond worden" gebruikt geen gegevens van de entiteit, want die kunnen de oorzaak zijn. Een Guard probeert het opnieuw als de entiteit of instelling verandert (`watch`), en elke halve minuut.

### Koppeling met Home Assistant

We gebruiken alleen stabiele, publieke interfaces: het `hass`-object, `hass.callService` en `panel_custom`. Kan het niet anders, dan valt het onderdeel stil terug en crasht het nooit.

### Alleen tekenen wat verandert

Home Assistant stuurt bij elke wijziging het hele huis opnieuw. Tegels, groepen, ondertitel en badges zijn daarom `scoped` (`src/hass/scope.jsx`): ze worden alleen opnieuw getekend als iets verandert wat ze gebruiken. Er is geen lijst die je moet bijhouden, want we zien vanzelf welke entiteiten een onderdeel leest.

Zoek je iets tussen alle entiteiten, loop dan eerst de namen langs (`Object.keys(hass.states)`) en lees alleen wat je nodig hebt. `Object.values(hass.states)` telt als alles gebruiken.

## Indeling en opslag

De indeling bestaat uit tabbladen, groepen en tegels: `tabs › groups › tiles`.

| Bestand | Taak |
|---|---|
| `settings/defaultLayout.js` | De lege beginindeling |
| `settings/layout.js` | De indeling wijzigen |
| `settings/store.js` | Laden en opslaan in Home Assistant |
| `settings/backup.js` | Alles als tekst, en terugzetten |
| `settings/backups.js` | De back-ups in Home Assistant |

- **De opslag heeft de oude naam van het project**: `calm_dashboard` in Home Assistant, `calm-dashboard-settings` en `calm-dashboard-map` in de browser. Wijzig die namen nooit, anders is ieders indeling weg.
- Opslaan kan pas als de indeling van Home Assistant binnen is (`loaded`, bewaakt in `saveAll`). Anders kan een lege of oude kopie de echte indeling overschrijven. Mislukt het laden, dan volgt elke 10 seconden een nieuwe poging.
- Tests die iets opslaan, roepen eerst `loadSettings()` aan (`tests/loaded.js`).
- Een nieuw tabblad heet "Nieuw" (`NEW_TAB`). Het naamveld toont dat als voorbeeldtekst. Een nieuwe groep heeft geen naam en dus geen kopje.

### Back-ups

De back-ups staan in Home Assistant onder een eigen sleutel, `rura_dash_backups`. De indeling zelf gaat naar elk scherm; de back-ups alleen naar de back-uppagina's. Ook deze naam wijzigen we nooit.

- Er zijn drie soorten (`kind`): `self` (zelf bewaard), `day` (voor de eerste wijziging van een dag) en `restore` (voor het terugzetten). Van de laatste twee samen blijven er 10 staan (`trim`). Wat je zelf bewaart, blijft tot je het verwijdert.
- De dagelijkse back-up hangt aan `saveAll` (`beforeChange`) en loopt op de achtergrond. Mislukt hij, dan gaat de wijziging gewoon door en probeert de volgende het opnieuw. Is er niets veranderd sinds de nieuwste back-up, dan komt er geen bij.
- Terugzetten bewaart eerst wat er staat. Lukt dat niet, dan verandert er niets.
- Samen mogen ze 3 MB zijn, omdat Home Assistant bij een bericht van 4 MB de verbinding verbreekt.
- De tekst is alleen nog bedoeld om een indeling naar een ander Home Assistant te brengen. Kopiëren gaat via `hass/copy.js`, omdat een browser op een http-adres geen toegang tot het klembord geeft.

## Weergaven en startpagina

Een weergave is een complete indeling met eigen tabbladen, tegels en uiterlijk. De opslag ziet er zo uit:

```
{
  format: 2,
  views:  [{ id, name, tabs, weather, hiddenPeople, appearance }],
  assign: { <gebruiker-id>: <weergave-id> },
  start:  { <gebruiker-id>: <pad van een dashboard van Home Assistant> }
}
```

`sanitizeAll` in `store.js` controleert de opslag. Een indeling met een ouder `format` wordt bij het laden omgezet (`settings/migrate.js`), zodat bestaande tegels blijven doen wat ze deden. Een oude opslag met één indeling wordt de eerste weergave, "Standaard".

### Welke weergave je ziet

- `pickViewId` kiest de weergave die aan het account is toegewezen, en anders de eerste. `useSettings().values` is altijd de getoonde weergave. `save()` wijzigt alleen die, `saveAll()` alles.
- Een wandtablet met een eigen account krijgt zo zijn weergave zonder dat je op de tablet iets instelt. Het account hoeft geen beheerder te zijn.
- Een beheerder kan een andere weergave bekijken om die aan te passen (`setPreview`). Dat staat alleen in het geheugen. "Bekijk deze weergave" en "Terug naar …" gaan allebei meteen naar het dashboard. Een weergave kiezen bij "Wie ziet wat" beëindigt het voorbeeld ook.
- Een nieuwe weergave is een kopie van de getoonde. De laatste weergave kun je niet verwijderen. "Startindeling herstellen" maakt alleen de getoonde weergave leeg.
- Het apparaat onthoudt de laatst getoonde weergave, zodat het eerste scherm meteen klopt.
- Een back-up bevat alle weergaven. Een oude back-up met één indeling vervangt alleen de getoonde weergave.

### Wie ziet wat

Een beheerder kiest per account een weergave of een gewoon dashboard van Home Assistant (`nativeDashboards`, uit `hass.panels`). De accounts komen uit `config/auth/list`, dat alleen voor beheerders werkt. Lukt het ophalen niet, dan staat er een melding.

Home Assistant laat een beheerder de startpagina van een ander account niet wijzigen. Daarom werkt het zo (`settings/defaultPanel.js`):

1. Home Assistant opent voor iedereen met Rura Dash (`default_panel` in de systeemdata). Is dat niet ingesteld, dan toont de pagina Weergaven een knop.
2. Rura Dash stuurt het account bij het openen meteen door naar het gekozen dashboard.

- Doorsturen gebeurt alleen als Home Assistant met zijn startpagina of met Rura Dash is geladen (`launchedAt`), niet als je via de zijbalk komt.
- Eén luisteraar (`listen`) blijft actief zolang Home Assistant geladen is. Verandert de keuze, dan wisselt een scherm dat de vorige keuze toont meteen (`nextPlace`).
- De keuze staat bewust niet in het profiel van het account. Versie 1.7.0 deed dat wel, maar dan kan alleen dat account het terugdraaien. `forgetOldStart` ruimt dit op.
- **Beperking:** is Home Assistant rechtstreeks op een ander dashboard geladen, dan draait onze code niet en volgt de wissel pas bij de volgende keer openen. De integratie zou dit kunnen oplossen met `frontend.add_extra_js_url`. Dat is niet gebouwd.

## Tabbladen

- Alle tabbladen staan naast elkaar in een baan met scroll-snap (`pages/TabsPage.jsx`). Instelschermen schuiven eroverheen en scrollen nooit zijwaarts (`overflow-x: hidden` in `Page.css`), omdat de formaatgreep van een brede tegel 18 px buiten de tegel steekt.
- De knop voor de zijbalk staat er voor iedereen, op dezelfde momenten als die van Home Assistant zelf (`showsSidebarButton`). Per weergave uit te zetten (`appearance.sidebarButton`); een beheerder houdt hem altijd.
- De begroeting is de titel van het eerste tabblad. Staat hij uit (`tab.greeting = false`), dan staat de naam van het tabblad er (`greets` in `settings/header.js`).

### Tabbalk

Het actieve tabblad heeft een lens die je kunt verslepen, zoals in iOS (`components/TabBar/`). Bij loslaten schuift hij naar het dichtstbijzijnde tabblad en opent dat. Het rekenwerk staat in `drag.js`. Alleen het actieve tabblad heeft `touch-action: none`, zodat je de balk via de andere tabbladen kunt scrollen.

### Alarmen

Meldt een sensor rook, gas, koolmonoxide, lekkage, onveilig of een probleem (`isAlarm` in `hass/selectors.js`), dan zweeft er een balk boven de tabbalk (`components/AlarmBar/`, `hass/alarms.js`). Zo blijft hij in beeld bij scrollen en op elk tabblad.

- Alleen sensoren die ergens op een tabblad staan tellen mee, ook in een gegroepeerde kaart of achter een voorwaarde. Het gevaarlijkste staat vooraan.
- De balk is niet weg te vegen. Hij verdwijnt als de sensor meldt dat het voorbij is.
- Bij één melding opent tikken de sensor. Bij meer staat er een samenvatting die openklapt.
- De balk en de tegel gloeien zoals een lamp in zijn eigen kleur gloeit. Gevaar is rood. Een probleem (`problem`) kan van alles zijn, zoals een lege inktpatroon, en is daarom oranje (`alarmColor`). Staat er ook gevaar in de balk, dan is de balk rood. De geschiedenis gebruikt dezelfde kleuren.
- Per tegel is de balk uit te zetten (`noAlarm`, bij **Meer**). De tegel zelf kleurt dan nog wel. Staat de sensor ook op een andere tegel waar het aan staat, dan komt hij in de balk.
- Een sensor die een fout geeft, mag het alarm van een andere nooit verbergen.
- Het dashboard stuurt geen meldingen naar een telefoon. Daarvoor is een automatisering in Home Assistant nodig.

### Ondertitel en badges

Onder de titel staan een ondertitel (datum, weer of waarden) en badges (personen of waarden). De logica staat in `settings/header.js`, de weergave in `components/TabHeader/`.

- Niet ingesteld (`undefined`) is iets anders dan leeg (`[]`). Zonder instelling toont het eerste tabblad datum, weer en personen, en tonen de andere niets.
- Elk onderdeel heeft een naam, tekst (`content`) en icoon. De naam kun je verbergen (`showName`, standaard volgens `showsName`). De instelpagina toont een voorbeeld met dezelfde componenten als het dashboard.
- Is de weerdienst niet bereikbaar, dan staat er "Weer niet bereikbaar". Bestaat de gekozen dienst niet meer, dan staat er "Weer niet gevonden". Er komt nooit ongemerkt een andere dienst voor in de plaats. Alleen bij Automatisch zonder weerdienst staat er niets.
- Andere entiteiten tonen in die gevallen "Niet bereikbaar" of "Niet gevonden".

### Groepen en titels

- Een groep is op een breed scherm een eigen kolom. "Samenvoegen met de groep erboven" (`mergeWithPrevious`) zet hem in dezelfde kolom, met zijn naam als titel. "Eigen groep maken" (`splitAtHeading`) draait dat terug.
- Tussen de tegels kan een titel staan: `{ id, heading, sub? }`. Code die door `group.tiles` loopt, moet rekening houden met items zonder `entity`: titels, F1-blokken en snelkoppelingen.
- `sectionsOf` verdeelt een groep in stukken. Een titel zonder tekst of zonder zichtbare tegels eronder wordt niet getoond.

## Tegels

Een tegel is een entiteit met opties. Het soort volgt uit het domein (`kindOf` in `hass/selectors.js`).

| Optie | Betekenis | Code |
|---|---|---|
| `columns`, `rows` | Formaat: 3, 4, 6, 8, 9 of 12 van 12 kolommen, en 1 tot 6 rijen | `Tile/size.js`, `SizePicker/` |
| `controls` | Bediening in de tegel. Zonder keuze toont elke extra rij de volgende. | `Tile/controls.js`, `Tile/Control.jsx` |
| `inline` | Bediening naast de naam in plaats van eronder | `Tile/controls.js` |
| `content` | Tekst onder de naam, in de gekozen volgorde | `hass/content.js`, `ContentChoice/` |
| `color` | Kleur als het apparaat aan is | |
| `actions` | Wat tikken, op het icoon tikken, ingedrukt houden en dubbeltikken doen | `Tile/tapActions.js` |
| `showIf` | Alleen tonen als een entiteit een bepaalde stand heeft | `settings/layout.js` |

- Alle tegels gebruiken dezelfde opbouw (`Card` in `Tile.jsx`).
- **Een tegel wordt nooit hoger door zijn tekst.** Eén rij is 64 px, ook met een naam van twee regels. Tekst die niet past, breekt af of loopt voorbij (`RunningText/`).
- Tikken schakelt of voert uit. Ingedrukt houden of rechtsklikken opent het detailblad. Omdraaien kan per tegel.
- "Op icoon tikken" staat los van "Tikken" bij alles wat aan en uit kan: het icoon blijft schakelen, ook als tikken iets anders of niets doet. Bij andere soorten, zoals sensoren en scripts, volgt het icoon "Tikken" tot je zelf iets kiest.
- Toon alleen opties die voor de entiteit kunnen werken, en ruim oude opties op als de entiteit verandert.
- De tekst onder de naam volgt de tegelkaart van Home Assistant: stand, tijd van wijziging en attributen, met `hass.formatEntityState` en verwante functies. Tijdstempels staan er als "over 1 u 25 min" en verversen elke 30 seconden.
- In die tekst kan ook de stand van een andere entiteit staan (`entity:<id>` in `content`), bijvoorbeeld de stroommeter van een stekker. Dat kies je altijd zelf. Meldt die entiteit niets, dan staat er een streepje, zodat het niet over het apparaat zelf lijkt te gaan. Is het apparaat zelf niet bereikbaar, dan staat er alleen "Niet bereikbaar". Metingen van hetzelfde apparaat staan bovenaan als suggestie (`sameDevice`).
- Nieuwe bediening: voeg een geval toe in `Control.jsx`, en een naam en voorwaarde in `controls.js`.

### Tegels toevoegen

`pages/AddPage.jsx` heeft twee delen: Apparaten, geordend zoals in Home Assistant (ruimte › apparaat › entiteit, `roomTree` in `hass/rooms.js`), en Blokken, voor alles wat geen apparaat is. Zoeken doorzoekt beide.

- Wat bij geen apparaat hoort (helpers, scripts, groepen) staat onderaan de ruimte bij **Zonder apparaat**. Dat geldt ook voor een entiteit die in een andere ruimte is gezet dan zijn apparaat.
- Instellingen en diagnose van een apparaat staan achter een regel, zodat je eerst ziet wat je bedient. Heeft een apparaat maar één entiteit, dan kies je die meteen.
- Zonder ruimte laten we apparaten met alleen diagnose weg, want dat zijn vooral integraties en apps. Zoeken vindt alles.
- Na het kiezen van een entiteit kies je een vorm: een kant-en-klare combinatie van formaat en bediening (`Tile/looks.js`). Staat de entiteit al in de groep, dan verandert alleen de vorm.
- Een nieuw soort blok hoort in de lijst bovenaan `AddPage.jsx`, niet als losse knop op de groepspagina.
- `EntityRooms` (`PickPage.jsx`) is dezelfde lijst voor badges, voorwaarden en gegroepeerde kaarten.

### Gegroepeerde kaart

Een tegel met `members` bedient meerdere apparaten samen en klapt uit om ze apart te bedienen (`components/Bundle/`). "Alles dicht" staat er alleen als dat voor elk apparaat geldt. Anders telt de kaart: "2 dicht · 1 onbekend". Beweegt er een, dan staat er "Gaat open" of "Gaat dicht".

### Snelkoppeling

Een tegel die ergens naartoe gaat in plaats van een apparaat te tonen: `{ id, link, … }` (`settings/links.js`, `Tile/LinkTile.jsx`, `pages/SettingsLinkPage.jsx`). Hij heeft geen `entity`.

- `link` is `tab:<id>`, `page:<pad>` of leeg als er nog niets is gekozen. De pagina's komen uit `hass.panels`, met de vertaalde naam.
- Naam en icoon volgen de bestemming, tenzij je ze zelf kiest. Home Assistant gebruikt andere iconen dan wij, dus `pageIcon` kiest het best passende.
- Bestaat de bestemming niet meer, dan staat dat in de tegel en is hij niet aan te tikken. Een pagina die alleen voor beheerders is, geeft Home Assistant niet door aan andere accounts; daar staat "Pagina niet beschikbaar".
- Bij Aanraken van een gewone tegel is een tabblad bewust geen keuze meer. Een oude keuze (`actions.tap = "tab:<id>"`) blijft werken.

### Grafiek in een tegel

Alleen bij metingen, vanaf twee rijen (`Tile/TileGraph.jsx`). De periode is 6, 12, 24 of 168 uur (`graphHours`, standaard 24). De geschiedenis wordt één keer geladen en daarna aangevuld met nieuwe metingen. Waarden staan alleen in het detailblad.

### Schuiven

Schuiven in een tegel hebben `touch-action: none`. Met `pan-y` nam iOS de aanraking soms na enkele pixels over om te scrollen. Je kunt de pagina dus niet scrollen vanaf een schuif. De kaart zelf is bewust geen dimmer meer, want dat werkte slecht op een aanraakscherm.

### Keuzelijsten

`components/controls/Select/` vervangt de keuzelijst van het systeem, zodat die op elk apparaat hetzelfde werkt. Het menu hangt in `.app`, zodat een tegel of blad het niet afknipt. Klikken in het menu stoppen daar (`stopPropagation`).

Staat de gemelde waarde niet in de lijst, dan toont de knop hem toch, zonder vinkje. "Geen effect" staat er alleen als de lamp `off` als effect meldt.

## Apparaten

### Lampen

- De tegel krijgt de kleur van het licht, en de vulling is de helderheid. Meldt de lamp geen kleur, dan is de tegel warm geel.
- Een lamp die aan is, toont minstens 1%. Meldt hij geen helderheid, dan is de tegel vol en staat er "Aan" zonder percentage. Een lege tegel zou op "uit" lijken.
- Een bolletje of ring in de kleurkiezer (`controls/Color/`) staat er alleen als de lamp die kleur meldt.
- Inline bediening past alleen op een tegel van volle breedte en één rij, en bestaat alleen bij lampen. Verander je het formaat of zet je een tweede bediening aan, dan vervalt `inline`.

### Schakelaars

Bij een onbekende of aangenomen stand (`assumed_state`, zoals bij 433 MHz) toont het detailblad twee knoppen, Aan en Uit, in plaats van een schakelaar (`Detail/OnOffButtons.jsx`).

### Ventilatoren

`hass/fans.js`, `controls/FanSpeed/` en `Detail/FanControls.jsx`. Alleen wat `supported_features` meldt, is te bedienen: snelheid, programma (`preset_mode`), zwenken en draairichting.

- Home Assistant meldt de snelheid als percentage. `percentage_step` geeft aan hoeveel snelheden er echt zijn. Twee of drie snelheden heten Laag, Midden en Hoog, tot tien heten ze Stand 1, 2, 3, en daarboven staat er een percentage. Een ventilator met één snelheid heeft alleen aan en uit.
- Een snelheid wordt naar beneden afgerond verstuurd (33, 66, 100), zoals Home Assistant doet. Met 34% kiest een ventilator met drie snelheden al de tweede.
- In een tegel zijn het knoppen tot vijf snelheden, en in een smalle tegel tot drie. Anders is het een schuif. In het detailblad is het altijd een schuif, die stopt op de echte snelheden.
- Meldt een ventilator niet hoe hard hij draait, bijvoorbeeld op een programma, dan is de schuif leeg en staat alleen het programma er.
- Het icoon in de tegel draait zolang Home Assistant "aan" meldt, andersom als de draairichting achteruit is. De snelheid van het draaien zegt niets. Per tegel uit te zetten (`noSpin`), en alleen met het ventilatoricoon. Wie op zijn apparaat minder beweging heeft ingesteld, ziet het niet draaien.

### Thermostaten

- De kleur en tekst volgen `hvac_action` (`thermostatNow()`): oranje bij verwarmen, blauw bij koelen, neutraal in rust. De modus is daarvoor niet geschikt, want die staat vaak altijd op `heat`.
- De modusknoppen hebben altijd hun eigen kleur.
- De doeltemperatuur heeft vaste kolombreedtes, zodat de knoppen niet verspringen tussen 19,5 en 20. Wijzigingen worden na 700 ms verstuurd.

### Rolluiken en andere zonwering

- Er zijn zeven soorten: rolluik, luifel, gordijn, garagedeur, poort, deur en raam (`hass/covers.js`). Het soort volgt uit `device_class` en is per tegel te wijzigen (`coverType`).
- Een rolluik en garagedeur hangen in het detailblad van boven. De schuif toont het gesloten deel, en naar beneden slepen sluit.
- Een luifel hangt ook van boven, maar naar beneden slepen rolt hem uit. 100% is uitgerold, zoals in Home Assistant.
- Bij gordijn, poort, deur en raam is onder 0 en boven 100.

### Stofzuigers

`hass/vacuum.js` en `Detail/VacuumControls.jsx`. Alles gaat via de standaard van Home Assistant, dus zonder iets voor één merk.

- **Ruimtes:** een beheerder koppelt de kamers van de robot in Home Assistant aan ruimtes. Die koppeling staat bij de entiteit (`options.vacuum.area_mapping`, via `config/entity_registry/get`) en mag elk account lezen. Starten gaat met `vacuum.clean_area`, in de volgorde waarin je tikt. Of de robot die volgorde volgt, bepaalt de robot.
- **Lopende opdracht:** een stofzuiger meldt niet welke ruimtes hij doet. Home Assistant kondigt wel elke opdracht aan, van wie die ook komt. Onze integratie luistert daarnaar (`jobs.py`, `vacuum_jobs.py`) en geeft de ruimtes door zolang de klus loopt (`rura_dash/vacuum_jobs`, voor elk account). Dit is dus de gegeven opdracht en geen schatting. Hij vervalt als de robot teruggaat, in het station of stil staat, of als hij niet binnen twee minuten begint. Uitzondering: zegt de robot zelf dat de klus niet af is, dan blijft hij staan. Roborock doet dat met een sensor (`in_cleaning`, zie `UNFINISHED`) en gaat halverwege naar het station om de dweil te wassen of bij te laden. Een opdracht om te stoppen of terug te gaan is wel altijd het einde. **Stop** werkt daarom ook in het station zolang er een klus is. Andere merken hebben zo'n sensor niet: daar verdwijnen de ruimtes bij een tussenstop. Binnen die tijd telt "in het station" niet als einde: sommige integraties melden meteen "maakt schoon", dan nog even wat de robot zelf zegt, en daarna pas echt. Is de klus gestart in de app van de robot, of is Home Assistant intussen herstart, dan tonen we niets.
- **Niets gekozen is het hele huis:** de grote knop stuurt dan `vacuum.start`. Alleen een stofzuiger zonder ruimtes heeft daarvoor een ronde knop **Start**.
- **Tijdens een klus staan de ruimtes vast** (`isBusy`: bezig, gepauzeerd of een lopende opdracht), ook die van een tegel. Een robot past een lopende klus niet aan: een Xiaomi S40 Pro neemt een nieuwe lijst aan, maar maakt de oude af, en ook de app van Xiaomi staat het niet toe. Een opdracht die toch tussendoor komt, bijvoorbeeld van een automatisering, verandert daarom niets aan wat we tonen.
- **Zuigkracht** is `fan_speed`. Kent Home Assistant geen vertaling, dan vertalen we de bekende namen zelf (`suctionText`).
- **Keuzelijsten** van hetzelfde apparaat. Standaard zie je wat Home Assistant bij Bediening zet, en de schoonmaakstand en het waterniveau, ook als de integratie die configuratie noemt. We herkennen de stand aan zijn keuzes (zuigen en dweilen, `isMode`) en het water aan de namen die Xiaomi, Roborock, Ecovacs, Samsung en Tuya gebruiken (`WATER`). De stand staat bovenaan. De rest staat uit om het rustig te houden. Per tegel is het te wijzigen bij **Meer** (`tile.sheet`, alleen de afwijkingen van de standaard). Meldt de keuzelijst voor de schoonmaakstand dat hij alleen zuigt, dan is het waterniveau weg (`onlyVacuums`). Bij alleen dweilen is de zuigkracht weg (`onlyMops`). Herkennen we de naam van de stand niet, dan blijft alles staan. Een tegel voor ruimtes volgt de tegel van de robot zelf.
- **Plek** (`vacuum.clean_spot`) maakt schoon rond de robot. De knop is er alleen als de robot het kan, en niet tijdens een klus.
- **Accu** komt van de accusensor van hetzelfde apparaat.
- **Kaart:** de afbeelding (`image.*`) van hetzelfde apparaat, met het moment waarop die is gemaakt. Ook een camera telt mee als die een kaart heet (Neato, Dreame); een echte camera op de robot dus niet. Een camera meldt niet wanneer hij is vernieuwd: we halen hem elke 10 seconden op zolang het blad open is, en tonen geen tijd. Zijn er meer kaarten, dan tonen we de kaart die de robot nu gebruikt, als hij een keuzelijst met die namen heeft (Roborock). Anders de eerste. De naam staat er dan onder. Per tegel is een vaste kaart of geen kaart te kiezen bij **Meer** (`tile.map`). Is een gekozen kaart niet bereikbaar, dan tonen we geen andere. Zoomen, schuiven en per kwart draaien (`VacuumMap.jsx`, rekenwerk in `hass/mapview.js`). De draaistand staat per kaart op het apparaat (`rura-dash-vacuum-map`). Met één vinger scrol je het blad, tot je inzoomt. Een nieuwe kaart vervangt de oude pas als hij binnen is. De kaart staat onder de bediening, zodat het blad klein kan openen.
- **Tegel voor ruimtes** (`clean: [ruimtes]`, `SettingsCleanPage.jsx`): één tik maakt die ruimtes schoon, met wat er dan is ingesteld. Lang indrukken opent het detailblad. Er zitten geen knoppen in, want die gaan over het hele huis. Dezelfde stofzuiger mag daarom vaker in een groep staan.

### Mediaspelers

- Speelt er iets, dan staat de titel groot, met artiest en naam eronder. In elke andere stand staat de stand vooraan of staan alleen naam en stand er, ook als de speler zijn laatste titel nog meldt.
- Het volume is een schuif als de speler een stand meldt. Anders zijn het de knoppen − en + (`VolumeButtons.jsx`).
- De aan/uit-knop volgt `isPlayerOn`: idle, playing, paused, buffering en on tellen als aan.

**Balk "speelt nu"** (`hass/nowplaying.js`, `components/PlayingBar/`): speelt er iets, dan zweeft er op elk tabblad een balk boven de tabbalk. Een alarm staat eronder en blijft altijd in beeld.

- Alleen spelers die ergens op een tabblad staan tellen mee, net als bij de alarmbalk. Per tegel uit te zetten bij **Meer** (`noBar`).
- Na een pauze blijft de balk 5 minuten staan (`LINGER_MS`), gerekend vanaf het moment dat Home Assistant de stand meldde. Een grens is nodig: Sonos meldt eindeloos "gepauzeerd". Music Assistant meldt na een pauze vaak "niet actief", dus dat telt hetzelfde. Na een herstart van Home Assistant is dat moment nieuw en kan de balk even terugkomen.
- Film, serie en tv-geluid tellen alleen mee als dat bij de tegel aan staat (`barVideo`). Een soundbar van Sonos noemt tv-geluid "muziek", maar heeft dan de bron "TV". Meldt een speler niet wat hij speelt, dan telt een streamingkastje of tv als video en een luidspreker als muziek.
- Dezelfde muziek staat er één keer (`same`): luidsprekers in een groep, dezelfde luidspreker via Sonos én Music Assistant, of een kastje dat de muziek van Music Assistant afspeelt. We houden de speler die speelt, dan die van Music Assistant, dan de eerste van de groep.
- Tv-geluid van een soundbar (`isTvSound`) heeft geen titel en geen knoppen: pauze en volgende horen bij het kastje. Er staat "Geluid van de tv". Dat geldt ook op de tegel en in de grote speler.
- Wat speelt staat vooraan, daarna het nieuwste. Speelt er nog één, dan staat zijn hoes in een rondje ernaast en wisselt een tik de twee om. Bij drie of meer is het een stapeltje dat openklapt tot een lijst: daar is elke speler los te pauzeren, en een tik op een naam zet hem vooraan. Vegen over de balk gaat alle spelers langs.
- Wat je vooraan zet (`withFront`) blijft vooraan zolang het in de balk staat. We bewaren die keuze niet.
- Bij drie of meer staat er geen knop voor het volgende nummer in de balk, zodat er ruimte is voor de titel.

**Grote speler** (`components/Player/`): opent vanuit de balk en vanuit het detailblad. Hij werkt met elke mediaspeler; wat een speler niet ondersteunt, staat er niet. Zonder titel of bij tv-geluid zou hij bijna leeg zijn (`fillsPlayer`). Dan opent de balk het detailblad, met alle bediening.

- De voortgang rekenen we uit met de laatst gemelde plek en tijd. Zonder lengte (radio) is er geen balkje.
- **Hoes** (`coverOf`): `entity_picture_local` als die er is, anders `entity_picture`. Bij een speler van Music Assistant is `entity_picture` vaak een adres binnen je huis. Buitenshuis en op een pagina met https laadt dat niet. De andere loopt via Home Assistant.
- De achtergrond is de hoes zelf, klein getekend, vervaagd en vergroot. Dat is veel lichter dan een groot vlak vervagen.
- De tekst is altijd wit op een donkere versie van de hoes, ook in de lichte weergave.
- Onderaan staan **Muziek**, **Wachtrij**, **Luidsprekers** en **Slaaptimer**, elk alleen als de speler het kan. De laatste drie komen op de plek van de hoes. Kijk je film of tv, dan blijven alleen de luidsprekers over: de rest, en ook het hartje, gaat over muziek.

**Wachtrij, luidsprekers, slaaptimer en favoriet** (`hass/playerExtras.js`, `Player/Panels.jsx`):

- **Welke speler** (`hostOf`): een Sonos-speaker staat vaak twee keer in Home Assistant, elk met een eigen wachtrij. We gebruiken Music Assistant als de muziek daarvandaan komt (`active_queue`), en anders Sonos zelf. Van een groep telt de eerste.
- **Wachtrij van Sonos:** `queue_position` telt vanaf 1, de opdrachten tellen vanaf 0. Bij radio en Spotify Connect meldt Sonos ook een plek, terwijl er oude nummers in de wachtrij staan. Is het nummer op die plek niet wat er speelt, dan staat er "In de wachtrij" in plaats van "Hierna". Vóór springen of weghalen kijken we of het nummer er nog staat.
- **Wachtrij van Music Assistant:** tik om te springen, het kruisje haalt een nummer weg en met de greep versleep je het (`QueuePanel.jsx`, `queueDrag.js`). Met het toetsenbord: pijl omhoog en omlaag op de greep. Bij de rand schuift de lijst mee.
  - Dit loopt via onze integratie (`music_library.py`, vraag `change_queue`). Home Assistant zelf kan alleen springen en weghalen, vanaf 2027.1. Dat is de terugval.
  - We noemen het nummer waar het achter komt, geen plek: de wachtrij kan intussen veranderd zijn.
  - Het eerstvolgende nummer staat vaak al klaar op de luidspreker en ligt dan vast. Dat meldt Music Assistant niet vooraf. Een nummer dat je vooraan zet, komt op de eerste plek die nog kan.
- **Wachtrij van Sonos zelf:** weghalen kan, verplaatsen niet. Home Assistant heeft daar geen actie voor.
- **Hoezen in de wachtrij:** Home Assistant geeft bij Music Assistant alleen de hoes van het huidige en het volgende nummer. De andere vraagt onze integratie aan de server (`music_library.py`, vraag `covers`), één keer per nummer. Lukt dat niet binnen 3 seconden, dan staat de lijst er zonder. De wachtrij van Sonos zelf heeft geen hoezen: die geeft Home Assistant niet door.
- Home Assistant meldt een gewijzigde wachtrij niet. We halen hem opnieuw op bij elk nummer en elke 15 seconden.
- **Luidsprekers:** we tonen de spelers van dezelfde integratie. Home Assistant zegt niet wie bij wie past; lukt het niet, dan melden we dat. Verplaatsen kan alleen met Music Assistant.
- **Slaaptimer:** van Music Assistant (vanaf 2027.1), en anders van Sonos zelf. Of er een timer loopt, meldt alleen Music Assistant, met twee sensoren die standaard uit staan. Zonder die melding zeggen we dat we het niet weten.
- **Favoriet:** een tik op het hartje maakt het nummer favoriet, nog een tik haalt het weer weg.
  - In Music Assistant heeft iedereen eigen favorieten. We lezen en wijzigen die van degene voor wie het nummer speelt, want daar hoort de muziekdienst bij. Is die niet bekend, dan die van degene die kijkt.
  - Dit loopt via onze integratie (`music_library.py`, vraag `favorite`). Die kijkt alleen naar het nummer dat nu speelt. Een andere uitvoering van hetzelfde nummer telt niet mee.
  - Namens iemand wijzigen kan vanaf Music Assistant 2.12. Een oudere server negeert namens wie we het vragen. Daar gebruiken we voor toevoegen de knop van Home Assistant, en kan weghalen niet.
  - Na elke tik vragen we de stand opnieuw op. Het hartje toont wat Music Assistant meldt, niet waar je op tikte. Bij radio is de stand niet bekend.

### Muziekbibliotheek

Zoeken, bladeren en afspelen (`hass/music.js`, `components/Music/`, `pages/MusicPage.jsx`). Te openen vanuit het detailblad, de grote speler, een tegel (`link: "music:"` of `"music:<speler>"`) en een tabblad (`tab.music`, `""` is automatisch).

- **Welke speler:** heeft een speler een tweeling in Music Assistant, dan gebruiken we die, want daar zitten alle muziekdiensten in. We herkennen hem aan de kenmerken van het apparaat (serienummer, MAC-adres) en anders aan de naam (`twinOf`). Passen er meer, dan gokken we niet. Per tegel te kiezen bij **Meer** (`tile.music`). Een streamingkastje of tv telt niet mee, want bladeren toont daar apps.
- **Music Assistant:** lijsten via `music_assistant.get_library` (per 50, tijdens het scrollen), zoeken via `music_assistant.search`, en de inhoud van een album via het gewone bladeren van Home Assistant. Velden die een oudere versie niet kent, sturen we niet mee.
- **Muziekdiensten** (`hass/musicSources.js`, `music_library.py`): de acties van Home Assistant melden niet van welke dienst iets komt. Daarom vraagt onze integratie het aan de API van Music Assistant, met het adres en token van de Music Assistant-integratie. Alleen lezen (behalve het hartje en de wachtrij, zie hierboven), alleen vaste vragen, en namens het account dat kijkt. Lukt dat niet, dan werkt alles via de acties zoals hierboven, zonder diensten.
  - De naam staat er alleen bij meer dan één dienst, met het icoon ervoor. Dat icoon komt van de Music Assistant-server (`providers/icon`) en gaat ongewijzigd in een `<img>`. In deze repo staan geen merklogo's, en het demohuis toont een gekleurde stip. De naam staat er altijd bij. De keuze geldt per apparaat.
  - **Afspelen via de gekozen dienst:** Music Assistant heeft daar geen veld voor. Een afspeellijst speelt altijd via zijn eigen dienst, maar bij een album of nummer kiest Music Assistant: eerst een dienst van degene voor wie het speelt, anders de beste kwaliteit. Ook het adres van een nummer dwingt niets af. Daarom spelen we af namens de eigenaar van de dienst (`username` bij `music_assistant.play_media`, `play_as` in `music_library.py`).
  - Mag de integratie de eigenaar niet zien (dienst alleen met bepaalde leden gedeeld), dan nemen we een gebruiker voor wie dit de enige muziekdienst is. Is die er niet, dan sturen we niet en gokken we niet.
  - De dienst is wat je bovenaan of in het menu koos, en anders de enige dienst die erbij staat (`wantedSource`). Wat er staat, is dus wat er speelt.
  - De speler toont de dienst uit `stream_details`. Wijkt die af, dan melden we dat (`startedFrom`).
  - De inhoud van een album of afspeellijst halen we ook zelf op. Bladeren via Home Assistant gaat namens de integratie, en die mag een privédienst niet zien.
- **Andere spelers:** alleen wat ze zelf tonen, map voor map (`media_player/browse_media`). Zoeken alleen als de speler het kan.
- De rijen op het beginscherm staan op volgorde van laatst gespeeld. Home Assistant meldt niet wanneer dat was, dus dat zeggen we er niet bij.
- **Hoezen** van eigen bestanden staan op een adres in huis. Die haalt de integratie op (`rura_dash/music_cover`, `music.py`), zodat ze ook buitenshuis werken. De server komt altijd uit de instellingen van Music Assistant, nooit uit het verzoek.
- **Adressen:** `/music/<speler>/<stap>/<stap>`. Elke stap is een pagina dieper, dus terug werkt vanzelf.

### Apple TV en andere streamingkastjes

Een speler telt als streamingkastje door zijn naam of omdat er een `remote.*` bij hoort (`hass/appletv.js`, `Detail/RemotePad.jsx`).

- **Tekst** (`streamerStatus`): "Uit", "Aan · Netflix", "Aan · <titel>" of "Aan · <titel> · Gepauzeerd". Een Apple TV meldt de app alleen in `app_name`, niet in `source`. In de geschiedenis staat alleen de stand (`streamerPast`), nooit de titel van nu.
- **Uit** kan ook betekenen dat de Apple TV slaapt terwijl de HomePods spelen. We tonen wat Home Assistant meldt.
- **Aanraken:** op het icoon tikken zet hem standaard aan of uit. Andere mediaspelers hebben dit als keuze. "Afspelen of pauzeren" zet een speler die uit staat aan.
- **Afstandsbediening:** richtingknoppen, Terug, Beginscherm en Afspelen via `remote.send_command`. De knoppen werken alleen als de speler en de remote aan staan. Een geweigerd commando kleurt de knop kort rood.
- **Remote zoeken:** eerst `tile.remote`, anders de remote van hetzelfde apparaat. Nooit op naam. `tile.remote = "none"` betekent bewust geen.
- **Typen** (`apple_tv.set_keyboard_text`): het veld staat er alleen zolang het toetsenbord op de tv in beeld is. Het kan alleen als het apparaat een toetsenbordsensor heeft en de `config_entry_id` op te halen is. Dat laatste kunnen alleen beheerders. Het tekstveld heeft `user-select: text`, anders werkt typen op iOS niet.

### Weer

De gegevens staan in `hass/weather.js`, de weergave in `components/Weather/`. Een weerdienst is een gewone tegel. Met `tile.forecast` (`now`, `hours`, `days` of `all`) wordt het een blok over de volle breedte, zo hoog als de inhoud.

- **Verwachting:** komt los van de stand, via `weather/subscribe_forecast`. Wat een bron niet levert, staat er niet en is ook niet te kiezen. Geeft een bron dag en nacht apart, dan voegen we ze samen tot één dag.
- **Regenkans:** bij het weertype staat een kans vanaf 20%, of als er neerslag wordt verwacht. Onder Neerslag staat alles. Geeft de bron geen kans, dan staan er millimeters.
- **Zon of maan:** volgt uit `sun.sun`, die alleen de eerstvolgende opkomst en ondergang meldt. Voor latere uren rekenen we met dezelfde tijd een dag later. Dat gebruiken we alleen voor het icoon.
- **Altijd op een lucht**, ook in de lichte weergave: witte wolken heb je anders niet in beeld. De iconen zijn zelf getekend (`WeatherIcon.jsx`); neem geen iconen van Apple over.
- Onbereikbaar: "Weer niet bereikbaar", zonder oude cijfers.

### Scripts, scènes en knoppen

Na het tikken verschijnt een groen vinkje met "Uitgevoerd", en trilt de telefoon kort. Bij een script staat er "Gestart", want het kan nog bezig zijn. Een knop of script toont verder geen stand.

### Personen

Het detailblad toont een kaart (`Detail/PersonMap.jsx`, `hass/location.js`).

- De kaart komt van OpenStreetMap via Home Assistant (`/api/map_tiles/raster`). De telefoon vraagt dus nooit zelf een locatie op bij een kaartdienst. Dit is geen gedocumenteerde interface. Ontbreekt hij, dan staat er "Kaart niet beschikbaar".
- De locatie is de laatst gemelde coördinaten, anders de zone van de persoon, anders "Locatie niet bekend". De blauwe cirkel is de onnauwkeurigheid van de gps.
- De kaart volgt de persoon tot je hem versleept. De knop linksonder brengt je terug.
- De kaartstijl wordt per apparaat bewaard. Home Assistant levert één lichte kaart; de andere stijlen zijn CSS-filters.
- De vermelding "© OpenStreetMap" is verplicht.

## Blok Nu

Eén blok met alleen wat er op dit moment speelt (`hass/now.js`, `components/Now/NowBlock.jsx`, `pages/SettingsNowPage.jsx`). Opgeslagen als tegel `{ id, now, items }`, met `now` als vorm: `card`, `strip` of `big`.

- Een onderdeel is een apparaat met een voorwaarde (`when`: stand, hoger, lager, tot dat moment, altijd) of een van de drie vaste soorten in `KINDS`: lampen aan, deuren en ramen open, neerslag op komst.
- Lampen zijn die op de tabbladen van de gebruiker. Een lampgroep telt niet mee als de lampen zelf er ook staan.
- Neerslag komt uit de verwachting per uur: het eerste uur in de komende 12 uur met 50% kans of meer. Regent het al, dan staat het er niet; dat is het weer van nu.
- Meldt een apparaat niets (`unavailable`, `unknown`), dan staat het er niet, ook niet bij "Altijd".
- De standen om uit te kiezen komen van het soort apparaat of uit `options`. Kennen we ze niet, dan staan alleen de huidige en eerder gekozen standen er en kun je er zelf een typen. We gokken dan ook geen beginkeuze.
- Resterende tijd en voortgang verschijnen alleen als de entiteit die geeft: via "Tekst onder de naam", of "Balkje tonen" bij een sensor in procenten.
- Is er niets te melden, dan is het blok weg, met de titel van de groep als er verder niets in staat (`:has` in `Group.css`).
- De volgorde is die van de lijst. Bij `big` is het bovenste dat iets te melden heeft groot.
- Op een telefoon loopt de strook tot de rand van het scherm. Vanaf 768 px breekt hij af over meer regels, want met een muis kun je niet vegen.
- **Tikken:** een regel over één apparaat opent het blad van dat apparaat, en muziek de grote speler. Gaat een regel over meer apparaten ("7 lampen aan"), dan opent een blad met die apparaten als gewone tegels, per kamer (`MembersSheet.jsx`, `row.members`). Wat je uitzet blijft staan tot het blad sluit, zodat je een vergissing kunt herstellen.
- "Alles uit" staat bewust alleen in dat blad en niet op de regel: daar zie je eerst wat je uitzet.
- **Een mediaspeler** noemt wat er speelt, met een pauzeknop. Een eigen naam of tekst gaat voor.
- Alarmen en muziek hebben een eigen balk. We stellen ze daarom niet voor, maar je kunt een speler wel zelf toevoegen.

## Detailblad

`components/Detail/`. De stijl volgt de Woning-app van Apple: één groot staand vlak (`.tall`). Dimmen, zonwering en volume gebruiken `LevelSlider`, aan en uit `TallSwitch`. De kleine schakelaar is alleen voor instelschermen.

Elk blad heeft dezelfde volgorde: titel, het grote staande vlak, ronde knoppen, en onderaan wat je verder kunt kiezen. Het grote vlak staat altijd rechtop, dus ook het volume. Alleen de grote speler heeft dunne liggende lijnen.

**Mediaspeler** (`Detail/MediaControls.jsx`):

- De kop is wat er speelt, met de naam van de speler eronder. Tikken opent de grote speler, als die iets te tonen heeft; slepen verplaatst het blad. Speelt er niets met een titel, dan is de speler zelf de titel.
- Aan/uit staat in de kop. Is de stand een aanname, dan blijven het twee knoppen in het blad.
- Is er een afstandsbediening, dan komt die op de plek van het grote vlak. Zachter en harder staan in zijn onderste rij, en er komen geen extra afspeelknoppen.
- Onderaan staan hoogstens drie knoppen: bron of app, Muziek en Luidsprekers. Luidsprekers niet bij een film; dat kan in de grote speler.
- Wanneer de stand veranderde, staat bij de geschiedenis.

### Standen en slepen

Het blad heeft twee standen (`detents.js`): half, met alleen de bediening, en volledig, met ook geschiedenis en details.

- Je sleept aan het streepje, de titel of een lege plek. In de volledige stand kun je ook aan de inhoud trekken zodra die bovenaan staat. Tikken op het streepje wisselt van stand.
- Slepen start nooit op iets met een eigen gebaar, zoals een schuif, kaart of grafiek (`OWN_GESTURE`).
- Omlaag trekken aan de inhoud neemt het gebaar na 2 px over. iOS beslist heel snel of er wordt gescrold, en daarna is dat niet meer te stoppen.
- De luisteraars staan op `window`, anders verliest een snelle muis het blad.
- In de halve stand ligt de onderkant gelijk met die van de tabbalk. In de volledige stand loopt het blad tot de schermranden, met alleen ronde bovenhoeken en een maximale breedte van 480 px. `--sheet-t` regelt de overgang.
- De ruimte van 20 px onder `.detail-scroll` is bewust. Zonder die ruimte is de volgende kop zichtbaar in de halve stand.

### Van blad naar grote speler

Het blad en de grote speler zijn twee losse onderdelen, maar de overgang is één beweging (`morph.js`). Van het blad dat verdwijnt maken we een kopie die vervaagt, terwijl het nieuwe blad ernaartoe of ervandaan groeit. De hoes gaat mee van klein naar groot en terug. De donkere achtergrond blijft staan. Bij "beperk beweging" is er geen overgang.

### Openen terwijl je vinger nog ligt

Het blad opent terwijl je de tegel nog ingedrukt houdt. Daarom geldt:

- Inhoud van het blad is niet selecteerbaar, anders begint de browser tekst te selecteren.
- De achtergrond en de knoppen reageren alleen als de aanraking daar ook begon (`onClickCapture` in `Detail.jsx`). Anders sluit het blad of schakelt er iets bij het loslaten.

## Geschiedenis en grafieken

`Detail/Info.jsx` en `Detail/history.js`. De gegevens komen uit `history/history_during_period` en `logbook/get_events`. Lukt dat niet, dan staat er "niet beschikbaar".

| Soort entiteit | Weergave |
|---|---|
| Meting (eenheid of `state_class`) | Grafiek met laagste, gemiddelde en hoogste waarde |
| Thermostaat | Grafiek met gemeten en ingestelde temperatuur, en wanneer hij verwarmde of koelde |
| Script, scène, knop | Alleen activiteit |
| Tijdstempel, weer | Geen geschiedenis |
| Overig | Kleurenbalk met het percentage per stand |

- **Verloop:** de lijn blijft vlak tot de volgende melding en gaat dan met een korte bocht naar de nieuwe waarde (`linePath`). Een schuine lijn zou waarden tonen die nooit zijn gemeld. Was een sensor onbereikbaar, dan staat er een gat (`trendRuns`).
- **Veel metingen:** `thin` bewaart per stukje tijd de laagste, hoogste en laatste waarde, nooit een gemiddelde.
- **Gemiddelde:** gewogen naar tijd, zoals de statistieken van Home Assistant. Meterstanden en richtingen in graden krijgen geen gemiddelde (`hasAverage`).
- **Aflezen:** slepen over een grafiek toont de laatst gemelde waarde op dat moment (`Scrub.jsx`). `touch-action: pan-y` zorgt dat verticaal vegen blijft scrollen.
- **Bijwerken:** nieuwe meldingen komen er meteen bij. Na meer dan 5 minuten slaapstand wordt alles opnieuw geladen (`hass/useWoke.js`).
- **Van periode wisselen:** de vorige grafiek blijft staan tot de nieuwe binnen is (`useRemote.js`), anders verspringt het blad.
- **Labels** (`axis.js`) zijn per weergave uit te zetten (`appearance.graphLabels`).
- **Thermostaat:** temperaturen zijn attributen, dus deze aanvraag is zwaarder (`fetchClimate`). De tijd van een punt is `lu`, niet `lc`.

### Activiteit en oorzaak

De oorzaak komt mee uit het logboek (`Detail/cause.js`): wie het deed, of welke automatisering en waardoor die startte. Meldt Home Assistant niets, dan staat er ook niets.

Namen van personen ziet iedereen. Namen van andere accounts ziet alleen een beheerder; anderen zien "een ander account". Home Assistant bewaart het logboek ongeveer 5 seconden later, dus na een wijziging vragen we het na 7 seconden opnieuw op (`useSaved`).

## Formule 1

`src/f1/`, `components/F1/` en `pages/SettingsF1Page.jsx` tonen gegevens van [F1 Sensor](https://github.com/Nicxe/f1_sensor). We lezen alleen; er is geen code overgenomen en het is geen fork.

### Koppeling met F1 Sensor

- We gebruiken hun gedocumenteerde data-aansluiting (protocol 1, vanaf versie 6.1): `f1_sensor/entities` en `f1_sensor/data/subscribe`. Namen van entiteiten maken dus niet uit.
- **Alles wat we gebruiken, staat in `f1/contract.js`.** Vul dat bestand aan als je iets nieuws gebruikt. Nieuwe versies van F1 Sensor vergelijken we met de hand met die lijst; pas daarna `CHECKED_VERSION` aan. Een automatische controle is er bewust niet.
- Klopt er iets niet, dan meldt alleen dat blok het (`problemText`).
- F1 Sensor 7 (bèta) schrapt de losse kaarten van F1 Sensor. Wij gebruiken die niet.

### Blokken

Een blok staat tussen de tegels als `{ id, f1: <soort>, … }` (soorten in `f1/blocks.js`), heeft geen `entity` en is altijd zo breed als de groep.

- **Volgende race:** "Bezig" staat er alleen als F1 Sensor dat meldt, "Nu gepland" volgt het schema. F1 Sensor geeft geen eindtijd, dus de duur is een schatting (`sessionsOf`). Wat `session_status` meldt, gaat altijd voor.
- **WK-stand:** coureurs, teams of beide met een schakelaar. Teamkleuren staan in `f1/standings.js`, want de stand bevat ze niet.
- **Race control:** het volledige logboek (`race_control_log/get`), want de gewone gegevens bevatten maar vijf berichten. Berichten blijven Engels.
- **Onderzoeken en straffen:** F1 Sensor wist deze lijst kort na de sessie. Daarna staat er "Alleen tijdens een sessie". We vullen de lijst niet aan uit de FIA-documenten.
- **Tv-vertraging:** werkt via vier entiteiten van F1 Sensor en geldt voor alle schermen (`f1/delay.js`). Meten kan vóór de start, of tijdens een race of sprint op de volgende ronde.

Per blok kies je wanneer het zichtbaar is (`when`): altijd, tijdens een sessie of erbuiten. `useSession` volgt `session_status`, en anders het schema vanaf een kwartier voor de start. Is dat nog niet bekend, dan blijven blokken met `when` verborgen.

De blokken voor tijdens een sessie zijn nog niet met een echte sessie getest. De eerste race is op 14 maart 2027.

### FIA-documenten

- Een document opent in een eigen blad (`Detail/DocumentSheet.jsx`). We tekenen de pagina's zelf met pdf.js, want een iPhone toont in een `iframe` alleen de eerste pagina en kan daar niet zoomen.
- Een browser mag geen bestanden van een andere site lezen. Daarom haalt de integratie de pdf op (`rura_dash/pdf`). Dat werkt alleen voor `https://` op fia.com (`safeUrl`, `pdf.py`).
- pdf.js is 2,4 MB en wordt pas bij het openen geladen. Alleen pagina's in de buurt van het beeld worden getekend, vanwege het geheugen van een iPhone.
- Lukt het ophalen niet, dan valt het blad terug op een `iframe` met uitleg. Die heeft geen `sandbox`, want Chrome toont daarin geen pdf.
- Documenten volgen de tv-vertraging niet.

### Niet gebouwd

Teamradio vraagt ongeveer elke 30 dagen opnieuw inloggen via een browserextensie. Inloggen met een wachtwoord in het dashboard doen we niet.

## Uiterlijk

- Kleuren en maten staan in `styles/tokens.css`. Kleur betekent dat iets aan is.
- Licht of donker, de achtergrond, het glas en de labels bij grafieken zijn per weergave in te stellen.
- Het glas is nagebootst met vervaging en randlicht. Echte lichtbreking met een SVG-filter werkt niet in Safari.

### Tegels die meebewegen

`Tile/motion.jsx`. Het icoon volgt wat het apparaat meldt en staat stil zodra dat stopt. `motionOf` bepaalt de soort beweging uit het apparaat én het icoon.

- **Lamp:** het licht spreidt zich vanuit het icoon als hij aangaat. **Rolluik:** het icoon hangt zo laag als de gemelde positie, ook op een gegroepeerde kaart (het gemiddelde, zoals een groep in Home Assistant). **Deur:** open of dicht. **Stofzuiger:** beweegt tijdens het schoonmaken. **Meting:** alleen de cijfers die veranderen, rollen door.
- **Wasmachine en droger:** "aan" zegt alleen dat er stroom op staat. De trommel draait pas als de machine zelf "bezig" meldt, of als een tijd in de toekomst staat waarop hij klaar is. Die tijd mag ook van een andere entiteit komen die je in de tekst van de tegel hebt gezet.
- Een droger draait steeds dezelfde kant op, een wasmachine heen en weer. Een **vaatwasser** sproeit, met dezelfde voorwaarden.
- **Gordijn, zonwering, garagedeur en poort** staan zo ver open als de gemelde positie. **Raam en slot:** open of dicht. Een slot is pas open als het dat meldt, dus niet tijdens het draaien of bij een storing.
- **Thermostaat:** de vlam flakkert als hij echt verwarmt (`hvac_action`). De sneeuwvlok staat bewust stil. **Airco:** lucht stroomt bij koelen, verwarmen, drogen of ventileren. **Afzuigkap:** als de ventilator aan staat. Bij een stekker niet, want die zegt alleen dat er stroom op staat.
- De tekeningen staan in `Tile/parts.jsx`. Gebruik geen `id` in een svg: hetzelfde icoon staat vaker op een pagina. Afsnijden kan met een svg in een svg.
- Een **lamp** gaat aan en uit met dezelfde beweging, heen en terug: het licht komt op terwijl de vulling van de lamp naar zijn helderheid loopt. Een lamp die uit is meldt geen kleur, dus de tegel onthoudt de laatste (`--glow`) alleen om het licht te laten doven. Een kleurverloop kan zelf niet vervagen: alles wat oplicht is daarom een laag met een dekking.
- Een **gegroepeerde kaart** beweegt mee als alles erin op dezelfde manier beweegt (`bundleMotion`): lampen gloeien, en bij rolluiken, gordijnen, zonwering, garagedeuren of poorten toont het icoon het gemiddelde van de standen die bekend zijn.
- Een verandering telt alleen als je hem ziet gebeuren, niet bij het openen van een tabblad of als een apparaat weer bereikbaar wordt (`useChanged`).
- Uit te zetten per tegel (`noSpin`, genoemd naar de ventilator) en per weergave (`appearance.motion`). Bij "beperk beweging" staat alles stil.
- Gebruik voor beweging alleen `transform`, `opacity` en `clip-path`. Dat houdt het licht voor een wandtablet.

### Achtergrond die met de dag meegaat

`Background/day.js` geeft twee kleuren voor dit moment, op basis van zonsopkomst en zonsondergang uit `sun.sun`. Ze verlopen in kleine stapjes, en elke stap is een nieuwe laag, net als bij het wisselen van tabblad. De kleuren zijn die van het dashboard zelf, dus ze werken in licht en donker.

### Een tegel die aan is

Een tegel van een schakelaar of ventilator die aan is, is wit, ook in donkere modus. Bediening in zo'n tegel krijgt daarom daar de kleuren van de lichte modus (`.tile.is-on` in `Tile.css`). Bekijk nieuwe bediening altijd in beide modi, met het apparaat aan en uit.

### Glas in Safari

Safari houdt bij `backdrop-filter` soms de oude achtergrondkleur vast. Daarom verandert de achtergrond niet van kleur, maar verschijnt er een nieuwe laag overheen (`Background/layers.js`). Tijdens zo'n wissel vernieuwt `Glass/useGlassRefresh.js` ook het glas.

Dit probleem is in Chromium niet na te bootsen, dus de tests tonen niet aan dat het op iOS werkt. Gebruik voor nieuw glas op de achtergrond `--glass-nudge` in de blur, zoals `Glass.css`.

### Iconen

Een icoon kies je op een eigen pagina (`pages/IconPage.jsx`): suggesties, groepen die één voor één openklappen, en zoeken. Op de instelpagina's staat alleen het gekozen icoon (`IconRow`).

- **Vaste iconen** (`icons/index.js`) zitten in het dashboard: een deel van Phosphor en onze eigen tekeningen van lampen, zonwering, huishoudelijke apparaten, streamingkastjes, racen en gebouwen in Roermond.
- **De rest van Phosphor** heeft een id met `ph:` ervoor en staat in een los bestand (`rura-dash-icons-<code>.js`, 0,3 MB gecomprimeerd). Dat laadt alleen als een dashboard zo'n icoon gebruikt of als je de iconenpagina opent. De gebruikte iconen blijven op het apparaat bewaard (`rura-dash-icons` in de browser), zodat ze daarna meteen in beeld zijn. Tot een icoon geladen is, blijft de plek leeg.
- **Groepen en Nederlandse namen** staan in `icons/catalog.js`. Wat daar niet in staat, vind je alleen via zoeken, op de Engelse naam. Een id wordt in de indeling bewaard: wijzig hem nooit.
- **Automatisch** is op de instelpagina's altijd hetzelfde icoon als op de tegel: allebei via `tileIcon`. Een thermostaat krijgt een vlam, en een sneeuwvlok zolang hij koelt. Een suggestie die gelijk is aan "Automatisch" laten we weg.
- **Suggesties** (`icons/search.js`) kijken eerst naar de naam van het apparaat en dan naar het soort.
- Lampen, zonwering en streamingkastjes krijgen automatisch een passend icoon. De gebouwen kies je alleen zelf. Combinaties van drie of vier gebouwen zijn op 22 px niet herkenbaar en zitten er daarom niet in.
- Merklogo's komen alleen uit Phosphor (MIT). We tekenen zelf geen logo's na en nemen ze niet over uit andere sets, zoals Custom Brand Icons, waarvan de licentie commercieel gebruik verbiedt. Automatisch kiest het dashboard nooit een logo.

## Integratie

`custom_components/rura_dash/` registreert de pagina `/rura-dash` met de component `rura-dash`, en de opdrachten `rura_dash/pdf`, `rura_dash/music_cover` en `rura_dash/vacuum_jobs`. Wijzig die namen niet, want startpagina's en links verwijzen ernaar.

- Het dashboard zelf zit in de map `www`. Die bestaat alleen in de zip van een release.
- Ontbreekt die map, of is het adres al in gebruik, dan meldt de integratie dat.
- De bestanden en de opdracht worden één keer per start van Home Assistant geregistreerd. Opnieuw laden, verwijderen en opnieuw toevoegen werken zonder herstart.
- Getest in Home Assistant 2026.12.3, inclusief hassfest.
