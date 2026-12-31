# Changelog

De nieuwste versie staat bovenaan. Het nummer tussen haakjes verwijst naar de pull request.

## 1.33.0 (nog niet uitgebracht)

**Herstart Home Assistant na deze update.**

### Nieuw
- Muziek uit Music Assistant: bij elk album, nummer en elke afspeellijst staat van welke muziekdienst het komt, met het icoon van die dienst. Met de keuze bovenaan zie je één dienst. Alleen zichtbaar als je er meer dan één hebt (#80, #90).
- Muziek speelt via de dienst die je kiest. Staat iets op meer diensten, dan staat er in het menu ook "Afspelen via …". Hiervoor moet elke dienst in Music Assistant een eigenaar hebben (#80).
- De grote speler toont via welke dienst de muziek echt speelt. Is dat een andere dan je koos, dan krijg je een melding (#80).
- Iedereen ziet de bibliotheek van het eigen account. Een muziekdienst die in Music Assistant privé is, ziet alleen de eigenaar (#80).
- Tegels bewegen mee met wat het apparaat meldt: een lamp gloeit op, een rolluik zakt, een wasmachine draait, een deur gaat open en cijfers rollen door. Ook gordijn, zonwering, garagedeur, poort, raam, slot, thermostaat, vaatwasser, airco en afzuigkap bewegen mee. Een gegroepeerde kaart met lampen, rolluiken, gordijnen of zonwering doet dat ook. Uit te zetten per tegel bij Icoon, of voor alles bij Uiterlijk › Beweging (#83, #87, #92).
- Nieuw blok "Nu": toont alleen wat er op dit moment speelt, zoals lampen die aan zijn, een open deur, regen op komst of een apparaat dat bezig is. Een tik op "7 lampen aan" opent een lijst met die lampen, waar je ze los of allemaal uitzet. Je kiest zelf wat erin kan staan, wanneer, en de vorm: kaart, strook of één groot. Toe te voegen bij Toevoegen › Blokken (#84, #91).
- Nieuwe achtergrond "Met de dag mee", die verkleurt van zonsopkomst tot nacht. Te kiezen bij Uiterlijk (#83).

### Verbeterd
- De wachtrij van Music Assistant is aan te passen: versleep een nummer met de greep, haal het weg met het kruisje of tik erop om het meteen af te spelen. Bij de wachtrij van Sonos zelf kun je nummers weghalen, maar niet verplaatsen (#94).
- Het hartje in de grote speler werkt nu ook andersom: tik nog een keer om een nummer uit je favorieten te halen. Hiervoor is Music Assistant 2.12 of nieuwer nodig (#93).
- Een lamp dooft nu geleidelijk uit op de tegel. Eerst was het licht in één keer weg (#89).
- Speelt er meer tegelijk, dan zie je dat meteen in de balk onderin: de hoes van de andere speler staat ernaast. Een tik wisselt ze om. Bij drie of meer opent een tik een lijst, waarin je elke speler los kunt pauzeren (#85).
- Het detailblad van een mediaspeler is opgeruimd. Bovenaan staat wat er speelt, met de aan/uit-knop ernaast. Een tik daarop opent de grote speler. Bij muziek staan er nu ook knoppen voor vorige, pauze en volgende (#81).
- De bron of app, Muziek en Luidsprekers staan als kleine knoppen onderaan (#81).
- De balk onderin opent bij tv-geluid, en bij een speler die geen titel meldt, meteen het blad met de bediening in plaats van een bijna lege grote speler (#82).
- Het detailblad en de grote speler gaan vloeiend in elkaar over, met de hoes die meegroeit (#82).
- Afstandsbediening: zachter en harder staan in dezelfde rij als Terug en Beginscherm. Het typveld verschijnt alleen als de Apple TV om tekst vraagt (#81).

### Opgelost
- Het hartje was soms al gevuld terwijl alleen een andere uitvoering van het nummer favoriet was. Je kon er dan niet op tikken. Ook kijkt het nu naar de favorieten van degene voor wie de muziek speelt (#93).
- Mislukt het hartje, dan zie je of het nummer nergens is opgeslagen of alleen niet bij de muziekdienst (#93).
- Buitenshuis en via https had een speler van Music Assistant geen hoes in de balk en de grote speler (#93).
- In de wachtrij van Music Assistant had alleen het eerstvolgende nummer een hoes. Nu staan ze er allemaal (#88).
- Een raamsensor krijgt automatisch een raam als icoon in plaats van een deur (#87).
- Een zelfgekozen icoon werkte niet op de tegel van een thermostaat (#86).
- Bij het kiezen van een icoon is "Automatisch" nu altijd het icoon dat de tegel echt krijgt, en staat hetzelfde icoon er niet meer twee keer (#86).

Eigenaars instellen, ook voor een gezamenlijke tablet: zie [Ieder een eigen muziekdienst](README.md#ieder-een-eigen-muziekdienst).

## 1.32.1 (28 december 2026)

### Opgelost
- De knop voor de zijbalk van Home Assistant staat er nu voor iedereen, niet alleen voor beheerders. Per weergave uit te zetten bij Uiterlijk, bijvoorbeeld voor een wandtablet (#78).

## 1.32.0 (28 december 2026)

### Nieuw
- Weerblok met nu, de komende uren en de komende dagen, op een lucht die met het weer meekleurt. Wissel tussen weer, neerslag en wind. Toevoegen via Toevoegen › Blokken, of kies bij je weerdienst een andere vorm (#77).
- Detailblad voor het weer: een grafiek per dag voor temperatuur, neerslag en wind, met onder andere vochtigheid, luchtdruk en uv-index (#77).
- Eigen weericonen in kleur. Een gewone weertegel toont nu ook de temperatuur (#77).

Je ziet wat je weerdienst levert. Buienradar geeft in Home Assistant alleen dagen, Met.no ook uren.

## 1.31.2 (28 december 2026)

### Verbeterd
- Lichter voor je tablet en telefoon: verandert er iets in Home Assistant, dan wordt alleen opnieuw getekend wat dat gebruikt. Dat kost ongeveer vijf keer minder rekenwerk (#76).

### Opgelost
- Staat Tikken bij een soundbar op "Afspelen of pauzeren", dan opent de tegel bij tv-geluid nu het detailblad in plaats van een pauze te sturen (#76).

## 1.31.1 (28 december 2026)

### Opgelost
- Kijk je film, tv of YouTube, dan staan er in de grote speler geen hartje, wachtrij en andere muziekknoppen meer. Zonder plaatje zie je een tv in plaats van een muzieknoot (#75).
- Geeft een soundbar het geluid van de tv door, dan heet dat "Geluid van de tv". De knoppen voor pauze en volgende zijn dan weg: daar luistert een soundbar niet naar (#75).

## 1.31.0 (28 december 2026)

### Nieuw
- Wachtrij in de grote speler: zie wat er hierna komt, spring naar een nummer of haal het weg. Voor Music Assistant en voor Sonos zelf (#74).
- Luidsprekers: laat ze samen spelen, regel per luidspreker het volume en verplaats de muziek met wachtrij en al naar een andere. Verplaatsen kan met Music Assistant (#74).
- Slaaptimer van 15 tot 90 minuten, voor Sonos en Music Assistant (#74).
- Hartje: maakt het nummer dat speelt favoriet in Music Assistant (#74).

Met Music Assistant kun je pas vanaf Home Assistant 2027.1 springen, weghalen en de eigen slaaptimer gebruiken. Een Sonos-speaker gebruikt tot die tijd zijn eigen slaaptimer.

## 1.30.0 (28 december 2026)

**Herstart Home Assistant na deze update.**

### Nieuw
- Muziekbibliotheek: zoeken, bladeren en afspelen met alles wat je in Music Assistant hebt gekoppeld. Je opent hem vanuit het detailblad of de grote speler (#73).
- Een tegel Muziek (Toevoegen › Blokken) en een tabblad met je muziek (instellingen van het tabblad) (#73).
- Staat een luidspreker ook in Music Assistant, dan vindt Rura Dash die zelf. Je kunt het per tegel anders kiezen bij Meer. Spelers zonder Music Assistant tonen wat ze zelf aanbieden, zoals Sonos-favorieten (#73).

## 1.29.0 (28 december 2026)

### Nieuw
- Speelt er muziek, dan zie je dat op elk tabblad in een balk boven de tabbalk, met hoes, pauze en volgende. Na een pauze blijft hij 5 minuten staan. Per tegel in te stellen bij Meer, ook voor film en tv (#72).
- Grote speler in de kleuren van de hoes: tik op de balk. Met vorige, volgende, spoelen, willekeurig, herhalen en volume, voor zover je speler dat ondersteunt (#72).

### Opgelost
- Laadt een hoes niet, dan toont de tegel van een mediaspeler nu een icoon in plaats van een kapot plaatje (#72).

## 1.28.0 (27 december 2026)

### Nieuw
- Stofzuigers met een kaart per verdieping: je ziet de kaart die de robot nu gebruikt, als hij dat meldt. Bij Meer kies je een vaste kaart of geen kaart (#71).
- Een kaart die als camera binnenkomt, zoals bij Neato en Dreame, staat nu ook in het detailblad (#71).
- Knop Plek: schoonmaken rond de robot, als hij dat kan (#71).

## 1.27.2 (27 december 2026)

**Herstart Home Assistant na deze update.**

### Opgelost
- Stofzuigers van Roborock, Ecovacs en Samsung: de schoonmaakstand en het waterniveau staan nu vanzelf in het detailblad. Bij Tuya geldt dat voor het waterniveau (#70).
- Roborock: de gekozen ruimtes blijven staan als de robot halverwege naar het station gaat om de dweil te wassen of bij te laden (#70).

## 1.27.1 (27 december 2026)

### Gewijzigd
- In het detailblad van een stofzuiger zie je het waterniveau alleen nog als er ook gedweild wordt, en de zuigkracht alleen als er ook gezogen wordt (#69).

## 1.27.0 (27 december 2026)

### Gewijzigd
- Een tegel toevoegen gaat nu zoals in Home Assistant: je opent een ruimte, dan een apparaat, en kiest daarin de entiteit. Hetzelfde geldt voor badges, voorwaarden en gegroepeerde kaarten (#68).
- Je vindt nu ook de instellingen en diagnose van een apparaat zonder te zoeken, en zoeken werkt ook op de naam van het apparaat (#68).

## 1.26.5 (27 december 2026)

### Gewijzigd
- Kies je geen ruimte, dan maakt de grote knop in het detailblad het hele huis schoon (#67).
- Duidelijkere tekst als je tijdens het schoonmaken geen ruimtes kunt kiezen (#67).

## 1.26.4 (27 december 2026)

**Herstart Home Assistant na deze update.**

### Gewijzigd
- Zolang een stofzuiger bezig is, zie je de ruimtes van die klus en kun je geen andere kiezen. De robot voert een wijziging tussendoor niet uit (#66).
- Een tegel voor ruimtes start dan ook niets en zegt "Nog bezig" (#66).

## 1.26.3 (27 december 2026)

**Herstart Home Assistant na deze update.**

### Opgelost
- De ruimtes van een lopende opdracht verdwenen als de robot na de start nog even "In het station" meldde (#65).

## 1.26.2 (27 december 2026)

### Nieuw
- Het waterniveau van een stofzuiger met dweil staat nu in het detailblad (#64).
- Bij de tegel van je stofzuiger kies je onder **Meer** welke keuzelijsten van de robot in het detailblad staan (#64).

## 1.26.1 (27 december 2026)

**Herstart Home Assistant na deze update.** Zonder herstart werkt alles, behalve het tonen van de lopende ruimtes.

### Nieuw
- Is een stofzuiger bezig, dan zie je in het detailblad welke ruimtes in de opdracht zitten. Je kunt er een toevoegen of weghalen (#63).
- De kaart van de robot kun je vergroten, verschuiven en per kwart draaien. De draaistand blijft bewaard op dat apparaat (#63).

## 1.26.0 (27 december 2026)

### Nieuw
- In het detailblad van een stofzuiger kies je welke ruimtes schoon moeten (#62). Hiervoor moeten de kamers van de robot in Home Assistant aan ruimtes gekoppeld zijn.
- Een tegel die alleen de ruimtes schoonmaakt die je kiest. Je maakt hem via **Toevoegen** bij je stofzuiger (#62).
- Het detailblad toont ook de zuigkracht, de keuzelijsten, de accu en de kaart van de robot. Met **Zoeken** laat hij zich horen (#62).

## 1.25.0 (27 december 2026)

### Nieuw
- Back-ups van je indeling staan nu in Home Assistant zelf. Je bewaart ze met één tik en zet ze ook zo terug (#61).
- Voor je eerste wijziging van een dag wordt je indeling vanzelf bewaard. De laatste 10 automatische back-ups blijven staan (#61).
- Voor het terugzetten wordt eerst bewaard wat er staat, zodat je altijd terug kunt (#61).

### Gewijzigd
- De indeling als tekst kopiëren en plakken is alleen nog nodig voor een ander Home Assistant (#61).

## 1.24.0 (27 december 2026)

### Nieuw
- Per tegel kies je bij **Meer** of een melding van die sensor boven de tabbalk komt (#60).

### Gewijzigd
- Een sensor die een probleem meldt, zoals een lege inktpatroon, is oranje in plaats van rood. Rood is er alleen nog bij gevaar (#60).
- In de instellingen heet de pagina voor achtergrond en tabbalk nu **Uiterlijk** in plaats van Weergave (#60).

### Opgelost
- Je indeling kopiëren werkt nu ook als je Home Assistant via een gewoon http-adres opent, zoals vaak thuis in de app (#60).
- Mislukt het terugzetten van een back-up, dan blijft de tekst die je hebt geplakt staan (#60).
- F1-sessies die geweest zijn, zijn beter leesbaar (#60).

## 1.23.0 (27 december 2026)

### Nieuw
- Een melding bij rook, gas, koolmonoxide, lekkage of een ander probleem staat nu op elk tabblad, boven de tabbalk. Tik erop om de sensor te openen. Bij meer meldingen klapt de balk open (#59).

### Gewijzigd
- Een tegel met een alarm gloeit rood, in plaats van helemaal rood te zijn (#59).

### Opgelost
- In de geschiedenis van een rookmelder of waterdetector is het alarm rood in plaats van blauw (#59).

## 1.22.0 (26 december 2026)

### Nieuw
- Ruim 400 iconen in groepen met Nederlandse namen, en nog eens zo'n 1100 via zoeken op de Engelse naam (#58).
- Eigen iconen voor onder meer vaatwasser, koelkast, droger, magnetron, airco en radiator (#58).

### Gewijzigd
- Een icoon kies je op een eigen pagina, met zoeken en iconen die bij het apparaat passen bovenaan (#58).

## 1.21.1 (26 december 2026)

### Opgelost
- In donkere modus was de bediening in de tegel van een ventilator die aan staat slecht te lezen (#57).
- De programma's "low", "medium" en "high" van een ventilator staan er nu in het Nederlands (#57).

## 1.21.0 (26 december 2026)

### Nieuw
- Ventilatoren: snelheid, programma, zwenken en draairichting, in de tegel en in het detailblad. Je ziet alleen wat de ventilator kan (#56).
- Het icoon van een ventilator draait zolang hij aan staat. Uit te zetten per tegel bij Uiterlijk › Icoon (#56).

## 1.20.0 (26 december 2026)

### Nieuw
- In de tekst onder de naam van een tegel kun je ook de waarde van een andere entiteit tonen, zoals het stroomverbruik bij een schakelaar (#55).

## 1.19.2 (26 december 2026)

### Gewijzigd
- Bij lampen, schakelaars en streamingkastjes verandert "Op icoon tikken" niet meer mee met "Tikken". Tegels die je al had aangepast, blijven doen wat ze deden (#54).

## 1.19.1 (26 december 2026)

### Gewijzigd
- Bij Aanraken staat de standaardkeuze nog maar één keer in de lijst. De keuze met "(altijd)" is weg (#53).

## 1.19.0 (26 december 2026)

### Nieuw
- Snelkoppeling: een tegel die een tabblad of een pagina van Home Assistant opent, zoals Energie of een ander dashboard. Je voegt hem toe via Toevoegen › Blokken (#52).

### Gewijzigd
- Bij Aanraken van een gewone tegel kun je geen tabblad meer kiezen. Had je dat al ingesteld, dan blijft het werken tot je iets anders kiest (#52).

## 1.18.0 (26 december 2026)

**Herstart nodig.**

### Nieuw
- Installeren en bijwerken gaat via de Marketplace van Home Assistant (#50).

### Gewijzigd
- Het dashboard heet nu Rura Dash en staat op `/rura-dash` in plaats van `/calm`. Bestaande indelingen blijven bewaard (#50).

### Verwijderd
- Installeren met `calm_dashboard.yaml` en bijwerken met `update.py` (#50).

## 1.17.0 (23 december 2026)

### Nieuw
- Volgorde van de tekst onder de naam aanpassen door te slepen, bij tegels, badges en de ondertitel (#49).

## 1.16.0 (23 december 2026)

### Nieuw
- Activiteit in het detailblad toont wie of wat een wijziging veroorzaakte, als Home Assistant dat weet (#48).

### Opgelost
- Een actie die je uitvoert terwijl het detailblad openstaat, ontbrak vaak bij Activiteit (#48).
- Activiteit van scripts en automatiseringen was deels in het Engels (#48).

## 1.15.3 (22 december 2026)

### Opgelost
- Een fout in één tegel maakte het hele dashboard leeg. Nu toont alleen die tegel "Kan niet getoond worden". Dit geldt ook voor groepen, F1-blokken, badges, het detailblad en pagina's (#47).
- Een indeling kon worden overschreven als het laden was mislukt. Aanpassen kan nu pas als de indeling is geladen (#47).

## 1.15.2 (22 december 2026)

### Opgelost
- Het detailblad versprong bij het wisselen tussen 6 u, 24 u en 7 d (#46).
- De lijst met activiteit knipperde als een apparaat veranderde (#46).

## 1.15.1 (22 december 2026)

### Gewijzigd
- Apparaten die hun stand niet terugmelden, zoals sommige 433MHz-schakelaars, hebben in het detailblad twee knoppen: Aan en Uit (#45).

## 1.15.0 (22 december 2026)

### Nieuw
- Volumeknoppen − en + voor mediaspelers die hun volume niet melden, zoals een Apple TV aan een tv (#44).

### Gewijzigd
- Een script toont na het tikken "Gestart" in plaats van "Uitgevoerd" (#44).
- Een schakelaar met een onbekende stand toont twee knoppen: Aan en Uit (#44).

### Opgelost
- Als de gekozen weerdienst niet meer bestond, verscheen ongemerkt een andere. Nu staat er "Weer niet gevonden" (#44).
- De aan-knop van een mediaspeler was blauw bij een onbekende stand of stand-by (#44).
- Een F1-sessie die uitliep, werd te vroeg als afgelopen getoond (#44).
- De geschiedenis in het detailblad stopte bij het moment van openen (#44).
- Een thermostaat met een onbekende stand toonde "Stand: unknown" (#44).
- Race control meldde het niet als de baanstatus niet bijgewerkt kon worden (#44).

## 1.14.1 (22 december 2026)

### Gewijzigd
- Het gemiddelde bij grafieken telt mee hoelang een waarde gold. Meterstanden en windrichting hebben geen gemiddelde meer (#43).
- De lijn in grafieken blijft vlak tot de volgende meting (#43).
- Een lange naam maakt een tegel van één rij niet meer hoger (#43).

### Opgelost
- Een gegroepeerde kaart telde een onbekende stand als dicht of uit (#43).
- Korte pieken ontbraken in grafieken (#43).
- De geschiedenis van een Apple TV toonde de huidige titel ook bij eerdere momenten (#43).
- Een gepauzeerde of gestopte mediaspeler toonde de laatste titel alsof die nog speelde (#43).
- Een lamp op de laagste stand toonde 0% (#43).
- De geopende app van een Apple TV werd niet herkend (#43).
- Keuzelijsten toonden "Geen app" of "Geen effect" terwijl er wel iets was gemeld (#43).

## 1.14.0 (22 december 2026)

### Nieuw
- WK-stand met coureurs en teams in één kaart, met een schakelaar (#42).

### Gewijzigd
- Bij Toevoegen staat nog één kaart voor de WK-stand. Daarna kies je coureurs, teams of beide (#42).

## 1.13.1 (22 december 2026)

### Opgelost
- FIA-documenten toonden op een iPhone alleen de eerste pagina. Je ziet nu alle pagina's en kunt zoomen (#41).

## 1.13.0 (22 december 2026)

### Nieuw
- F1-blokken voor tijdens een sessie: race control, onderzoeken en straffen, en tv-vertraging (#40).
- F1-blok met de FIA-documenten van het raceweekend (#40).
- Per F1-blok instellen wanneer het zichtbaar is: altijd, tijdens een sessie of erbuiten (#40).
- "Volgende race" toont "Bezig" als F1 Sensor meldt dat de sessie loopt (#40).

## 1.12.0 (22 december 2026)

### Nieuw
- Iconen "Raceauto" en "Racehelm" (#39).

### Gewijzigd
- Toevoegen aan een groep gaat via één knop, met apparaten per ruimte en blokken. Bij een apparaat kies je eerst een vorm (#39).
- Entiteiten staan ook per ruimte bij badges, voorwaarden en gegroepeerde kaarten (#39).

## 1.11.0 (22 december 2026)

### Nieuw
- F1-blokken voor de volgende race en de WK-stand, met gegevens van [F1 Sensor](https://github.com/Nicxe/f1_sensor) 6.1 of nieuwer (#38).
- Icoon "Finishvlag" (#38).

## 1.10.0 (22 december 2026)

### Nieuw
- Titels en ondertitels binnen een groep (#37).
- Groepen samenvoegen tot één kolom, en weer splitsen (#37).

## 1.9.0 (22 december 2026)

### Nieuw
- Waarden en tijden bij grafieken in het detailblad, uit te zetten bij Instellingen › Weergave › Grafieken (#36).

### Opgelost
- De grafiek in het detailblad stopte bij de laatste meting. Hij loopt nu door tot nu, met een gat als de sensor onbereikbaar was (#36).

## 1.8.0 (22 december 2026)

### Nieuw
- Grafiek in de tegel van een meting, over 6, 12 of 24 uur of 7 dagen (#35).

### Gewijzigd
- Tegels van metingen met twee of meer rijen tonen vanzelf een grafiek (#35).
- Een nieuwe groep heeft geen kopje tot je een naam invult (#35).

### Opgelost
- Bij een nieuw tabblad moest je eerst de naam "Nieuw" weghalen (#35).

## 1.7.1 (22 december 2026)

### Opgelost
- Een account terugzetten van een dashboard van Home Assistant naar een weergave werkte niet (#34).
- De keuze bij "Wie ziet wat" werd vastgelegd in het profiel van het account. Dat gebeurt niet meer, en de oude instelling wordt opgeruimd (#34).

## 1.7.0 (22 december 2026)

Bevat alle wijzigingen sinds de eerste versie (#1 tot en met #33).

### Nieuw
- Meerdere weergaven, elk met eigen tabbladen, tegels en uiterlijk (#25, #27).
- Per account kiezen welke weergave of welk dashboard opent (#28).
- Kaart met de locatie van een persoon (#30, #31).
- Detailblad met geschiedenis, activiteit en details (#3, #4, #5).
- Ondertitel en badges per tabblad (#19, #20, #21).
- Apple TV: aan en uit, app kiezen, afstandsbediening en typen (#23, #24).
- Helderheid van lampen als schuif in de tegel (#7).
- Soorten zonwering, zoals luifel, gordijn en garagedeur (#12, #13, #14).
- Tabbladen wisselen door over de tabbalk te slepen (#1).
- Begroeting uitzetten (#32).
- Eigen keuzelijsten in plaats van die van het systeem (#22).
- Iconen voor streamingkastjes en gebouwen in Roermond (#17, #18).
- Versie en bouwcode in Instellingen (#33).

### Gewijzigd
- De tikactie van lampen en schakelaars stel je per tegel in (#10).
- De schakelaars voor de startpagina zijn vervangen door "Wie ziet wat" (#28).

### Opgelost
- Schuiven in tegels stopten soms na een klein stukje (#9).
- Ingedrukt houden opende het detailblad niet altijd (#1, #6).
- Glas hield in Safari soms de oude achtergrondkleur (#2).
- Instelschermen scrolden zijwaarts (#16).
- Kleine verbeteringen aan teksten en rolluiken (#11, #15, #26).

## 1.6.0 (20 december 2026)

Eerste openbare versie.
