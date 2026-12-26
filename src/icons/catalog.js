// The icons you can browse, per group, with their Dutch name and extra words to find them by. Everything else in Phosphor can only be found by
// searching (library.js). Each line: id | name | words. An id without "ph:" is one of our own list (index.js), "ph:<name>" comes from Phosphor.
// Ids are stored in the layout: do not change them.
const GROUPS = {
  "Kamers en huis|house": `
house|Huis|thuis woning
ph:house-line|Huis met lijn|woning
couch|Bank|woonkamer zitkamer
armchair|Stoel|fauteuil zitkamer
bed|Bed|slaapkamer logeerkamer
baby|Baby|babykamer kinderkamer kind
ph:baby-carriage|Kinderwagen|baby kind
bath|Bad|badkamer
ph:shower|Douche|badkamer
toilet|Toilet|wc
ph:toilet-paper|Wc-papier|toilet
ph:towel|Handdoek|badkamer
desk|Bureau|kantoor werkkamer studeerkamer
ph:office-chair|Bureaustoel|kantoor werkkamer
ph:chair|Eetkamerstoel|stoel eetkamer
ph:dresser|Ladekast|kast commode dressoir
ph:rug|Vloerkleed|tapijt kleed
ph:lockers|Kluisjes|kast kleedkamer
ph:coat-hanger|Kleerhanger|kledingkast garderobe inloopkast
stairs|Trap|hal overloop
ph:ladder|Ladder|zolder
ph:elevator|Lift|
door|Deur|voordeur achterdeur
ph:door-open|Open deur|deur
garage|Garage|garagedeur poort
ph:barn|Schuur|berging stal
ph:warehouse|Loods|schuur berging magazijn overkapping
ph:building-apartment|Appartement|flat gebouw
ph:building-office|Kantoor|gebouw werk
ph:buildings|Gebouwen|stad
ph:farm|Boerderij|
ph:wall|Muur|steen
ph:key|Sleutel|
ph:mailbox|Brievenbus|post
ph:island|Eiland|vakantie
ph:tipi|Tipi|tent speelkamer
map|Plattegrond|kaart gebied
`,
  "Verlichting|lamp": `
lamp|Lamp|licht gloeilamp verlichting
floor-lamp|Vloerlamp|staande lamp licht
table-lamp|Tafellamp|licht nachtlamp
pendant-lamp|Hanglamp|licht
ring-lamp|Ringlamp|licht donut
ceiling-lamp|Plafondlamp|licht plafonnière
spot|Spot|licht inbouwspot
led-strip|Ledstrip|licht
ph:lightbulb-filament|Gloeidraadlamp|licht lamp
ph:flashlight|Zaklamp|licht
ph:headlights|Koplampen|licht auto
ph:lighthouse|Vuurtoren|licht
ph:campfire|Kampvuur|vuur sfeer
ph:disco-ball|Discobal|feest
ph:sun-dim|Gedimde zon|dimmen helderheid
star|Scène|sfeer glans schitteren
ph:magic-wand|Toverstaf|automatisch scène
tree|Boom|kerstboom kerst tuin
ph:confetti|Confetti|feest
`,
  "Keuken en eten|kitchen": `
kitchen|Keuken|pan koken
food|Eten|bestek eetkamer restaurant
ph:chef-hat|Koksmuts|koken keuken
ph:knife|Mes|keuken
ph:oven|Oven|keuken bakken
microwave|Magnetron|combi oven keuken
fridge|Koelkast|vriezer diepvries keuken
dishwasher|Vaatwasser|afwasmachine keuken
hood|Afzuigkap|afzuiging keuken
ph:coffee|Koffie|koffiezetapparaat thee
ph:coffee-bean|Koffieboon|koffiezetapparaat
ph:tea-bag|Thee|theezakje
ph:bowl-steam|Kom met stoom|soep waterkoker stoom
ph:bowl-food|Kom|eten voer voerbak
ph:pizza|Pizza|
ph:hamburger|Hamburger|
ph:cake|Taart|verjaardag vlaai
ph:cookie|Koekje|
ph:bread|Brood|broodrooster
ph:cheese|Kaas|
ph:egg|Ei|
ph:fish-simple|Vis op tafel|eten
ph:shrimp|Garnaal|
ph:carrot|Wortel|groente
ph:pepper|Peper|groente
ph:orange|Sinaasappel|fruit
ph:cherries|Kersen|fruit
ph:avocado|Avocado|
ph:ice-cream|IJsje|vriezer
ph:popsicle|Waterijsje|vriezer
ph:popcorn|Popcorn|film
ph:beer-bottle|Bier|fles koelkast
ph:beer-stein|Bierpul|bier bar
ph:wine|Wijn|wijnkoeler
ph:champagne|Champagne|feest
ph:martini|Cocktail|bar
ph:cheers|Proost|feest bar
ph:jar|Pot|voorraad
`,
  "Huishouden|washer": `
washer|Wasmachine|was
dryer|Droger|wasdroger was
vacuum-cleaner|Stofzuiger|zuigen schoonmaken
ph:t-shirt|T-shirt|kleding was strijken
ph:pants|Broek|kleding was
ph:sock|Sok|kleding was
ph:dress|Jurk|kleding
ph:hoodie|Trui|kleding
ph:sneaker|Schoen|
ph:hair-dryer|Föhn|haardroger droger badkamer
robot|Robot|robotstofzuiger robotmaaier
broom|Bezem|vegen schoonmaken
ph:spray-bottle|Spuitfles|schoonmaken poetsen
trash|Afval|prullenbak vuilnis kliko container
ph:trash-simple|Prullenbak|afval vuilnis
ph:recycle|Recyclen|papier plastic pmd glas afval
ph:leaf|Blad|gft groen afval natuur eco
ph:package|Pakket|doos bezorging papier karton
ph:newspaper|Krant|oud papier
ph:yarn|Wol|hobby
ph:scissors|Schaar|
ph:hammer|Hamer|klussen gereedschap
ph:wrench|Moersleutel|klussen onderhoud gereedschap
ph:screwdriver|Schroevendraaier|klussen gereedschap
ph:toolbox|Gereedschapskist|klussen onderhoud
ph:paint-roller|Verfroller|klussen schilderen
ph:shopping-cart|Winkelwagen|boodschappen
ph:basket|Mandje|boodschappen wasmand
`,
  "Klimaat en lucht|thermometer": `
thermometer|Thermometer|temperatuur
ph:thermometer-hot|Warm|temperatuur verwarming heet
ph:thermometer-cold|Koud|temperatuur koelkast vriezer
fire|Vuur|rook gas verwarming cv
ph:flame|Vlam|verwarming cv ketel gas
ph:snowflake|Sneeuwvlok|koelen koelkast vriezer
airco|Airco|airconditioning koelen klimaat
radiator|Radiator|verwarming cv
ph:fire-simple|Haard|vuur open haard kachel
fan|Ventilator|ventilatie afzuiging mechanische
wind|Wind|ventilatie tocht lucht afzuiging
drop|Druppel|water vochtigheid lekkage
ph:drop-half|Vochtigheid|druppel luchtvochtigheid
ph:drop-simple|Waterdruppel|water
ph:drop-slash|Geen water|droog
ph:waves|Golven|water zwembad warmte
ph:gradient|Verloop|
ph:mask-happy|Masker|
ph:face-mask|Mondkapje|fijnstof luchtkwaliteit filter
ph:circles-three|CO₂|luchtkwaliteit koolstofdioxide lucht
ph:virus|Virus|luchtkwaliteit
ph:hourglass|Zandloper|timer wachten
ph:timer|Timer|tijd kookwekker
clock|Klok|tijd
ph:alarm|Wekker|alarm tijd
`,
  "Energie en water|lightning": `
lightning|Stroom|elektriciteit energie vermogen
ph:lightning-slash|Geen stroom|storing
plug|Stekker|stopcontact
ph:plugs|Stekkers|stopcontact stekkerdoos
ph:plugs-connected|Verbonden stekkers|stopcontact
ph:plug-charging|Laadstekker|opladen
power|Aan/uit|schakelaar
gauge|Meter|verbruik slimme meter
ph:speedometer|Snelheidsmeter|meter
ph:solar-panel|Zonnepaneel|zonnepanelen opbrengst energie
ph:solar-roof|Zonnedak|zonnepanelen energie
ph:battery-charging|Accu laadt|batterij opladen thuisbatterij
ph:battery-full|Batterij|accu thuisbatterij
ph:battery-low|Lege batterij|accu
ph:charging-station|Laadpaal|auto opladen elektrisch
ph:gas-pump|Tankstation|benzine brandstof
ph:gas-can|Jerrycan|benzine
ph:pipe|Leiding|buis water riool
ph:pipe-wrench|Leiding met sleutel|loodgieter water
ph:windmill|Windmolen|energie
ph:factory|Fabriek|
ph:engine|Motor|pomp
ph:chart-line|Grafiek|verloop statistiek
ph:chart-bar|Staafdiagram|statistiek verbruik
ph:coins|Munten|geld prijs kosten
ph:currency-eur|Euro|geld prijs kosten tarief
ph:piggy-bank|Spaarvarken|geld besparen
`,
  "Ramen en zonwering|shutter": `
shutter|Rolluik|raam rolluiken zonwering
awning|Luifel|zonnescherm zonwering terras
curtain|Gordijn|gordijnen raam
ph:frame-corners|Raam|venster
ph:sun-horizon|Zonsondergang|zonsopkomst schemering
sun|Zon|zonwering weer dag
ph:sunglasses|Zonnebril|zomer zonwering
ph:umbrella|Paraplu|parasol regen
ph:arrows-vertical|Omhoog en omlaag|rolluik
ph:arrows-horizontal|Links en rechts|schuifdeur gordijn
`,
  "Beveiliging|lock": `
lock|Slot|vergrendelen deur dicht
ph:lock-open|Open slot|ontgrendelen deur
ph:lock-key|Slot met sleutelgat|deur
ph:shield-check|Beveiligd|alarm veilig
ph:shield-warning|Alarm|beveiliging waarschuwing
ph:security-camera|Beveiligingscamera|camera
ph:camera|Camera|foto
ph:video-camera|Videocamera|camera
ph:webcam|Webcam|camera
bell|Bel|deurbel melding
ph:bell-ringing|Rinkelende bel|deurbel alarm
ph:siren|Sirene|alarm
ph:warning|Waarschuwing|storing alarm
ph:eye|Oog|zien beweging
ph:footprints|Voetstappen|beweging bewegingssensor
ph:person-simple-walk|Lopend persoon|beweging bewegingssensor
ph:fingerprint|Vingerafdruk|toegang
ph:password|Pincode|wachtwoord toegang
ph:vault|Kluis|
ph:fire-extinguisher|Brandblusser|brand
ph:first-aid-kit|EHBO|verband hulp
ph:lifebuoy|Reddingsboei|zwembad hulp
`,
  "Media en spel|tv": `
tv|Tv|televisie scherm
ph:monitor|Monitor|scherm beeldscherm
ph:monitor-play|Scherm met film|tv film
ph:projector-screen|Projectiescherm|beamer film
streamer|Streamer|apple tv chromecast kastje
speaker|Speaker|luidspreker geluid muziek
ph:speaker-high|Volume|geluid
ph:speaker-slash|Stil|geluid dempen mute
ph:headphones|Koptelefoon|muziek geluid
ph:radio|Radio|muziek
music|Muziek|noten
ph:vinyl-record|Platenspeler|muziek vinyl lp
ph:cassette-tape|Cassette|muziek
ph:microphone|Microfoon|
ph:guitar|Gitaar|muziek
ph:piano-keys|Piano|muziek
ph:film-slate|Film|bioscoop
ph:film-strip|Filmrol|bioscoop
play|Start|afspelen
pause|Pauze|
stop|Stop|
game|Spelletjes|spelcomputer controller playstation xbox
ph:joystick|Joystick|spelletjes
ph:puzzle-piece|Puzzelstuk|spelletjes
ph:dice-five|Dobbelsteen|spelletjes
ph:lego|Bouwsteen|speelgoed
book|Boeken|lezen
ph:books|Boekenplank|lezen boekenkast
ph:palette|Verfpalet|schilderen kleur hobby
`,
  "Computer en netwerk|server": `
server|Server|nas opslag
ph:computer-tower|Computer|pc
ph:desktop|Desktop|pc computer
ph:laptop|Laptop|computer
ph:device-mobile|Telefoon|mobiel iphone
ph:device-tablet|Tablet|ipad
ph:watch|Horloge|smartwatch
ph:keyboard|Toetsenbord|
ph:mouse|Muis van een computer|pc
ph:printer|Printer|
ph:wifi-high|Wifi|netwerk internet
ph:wifi-slash|Geen wifi|netwerk internet
ph:network|Netwerk|internet
ph:globe|Internet|wereld
ph:bluetooth|Bluetooth|
ph:cell-tower|Zendmast|zigbee
ph:broadcast|Signaal|zigbee zender
ph:cloud|Wolk|cloud
ph:hard-drive|Harde schijf|opslag nas
ph:cpu|Processor|chip
ph:memory|Geheugen|ram
ph:usb|Usb|
ph:code|Code|programmeren
ph:terminal-window|Terminal|programmeren
ph:database|Database|opslag
ph:download-simple|Downloaden|update
ph:arrows-clockwise|Vernieuwen|update herstarten
ph:gear|Instellingen|tandwiel
ph:sliders-horizontal|Regelaars|instellingen
ph:qr-code|Qr-code|
`,
  "Tuin en natuur|plant": `
plant|Plant|tuin planten
ph:potted-plant|Potplant|plant
ph:flower|Bloem|tuin
ph:flower-tulip|Tulp|bloem tuin
ph:flower-lotus|Lotus|bloem rust yoga
ph:tree-palm|Palmboom|vakantie
ph:cactus|Cactus|plant
ph:clover|Klavertje|geluk gras
ph:grains|Graan|gras gazon
ph:shovel|Schep|tuinieren
ph:tractor|Tractor|grasmaaier
barbecue|Barbecue|bbq grill
ph:picnic-table|Picknicktafel|terras overkapping tuin
ph:park|Park|bank tuin
ph:tent|Tent|kamperen partytent
ph:swimming-pool|Zwembad|water jacuzzi
ph:mountains|Bergen|
ph:bug|Insect|
ph:butterfly|Vlinder|
ph:bird|Vogel|vogelhuis
fish|Vis|aquarium vijver
ph:dog|Hond|huisdier
ph:cat|Kat|poes huisdier kattenluik
ph:rabbit|Konijn|huisdier
ph:horse|Paard|stal
ph:cow|Koe|
ph:paw-print|Pootafdruk|huisdier hond kat
ph:bone|Bot|hond
`,
  "Weer en tijd van de dag|ph:cloud-sun": `
ph:cloud-sun|Half bewolkt|weer
ph:cloud-rain|Regen|weer
ph:cloud-lightning|Onweer|weer
ph:cloud-snow|Sneeuw|weer winter
ph:cloud-fog|Mist|weer
ph:rainbow|Regenboog|weer
ph:tornado|Tornado|storm
ph:umbrella-simple|Open paraplu|regen
ph:moon|Maan|nacht slapen
ph:moon-stars|Nacht|maan sterren slapen welterusten
ph:shooting-star|Vallende ster|nacht
ph:planet|Planeet|ruimte
ph:calendar|Kalender|agenda
ph:calendar-check|Afspraak|agenda kalender
ph:gift|Cadeau|verjaardag sinterklaas kerst
ph:balloon|Ballon|feest verjaardag carnaval
ph:ghost|Spook|halloween
`,
  "Vervoer|car": `
car|Auto|oprit parkeren
ph:car-profile|Auto van opzij|
ph:jeep|Jeep|auto
ph:van|Bestelbus|bezorging camper
ph:truck|Vrachtwagen|bezorging pakket
ph:motorcycle|Motor op twee wielen|motorfiets
ph:moped|Brommer|scooter
ph:scooter|Step|elektrische step
ph:bicycle|Fiets|
ph:bus|Bus|openbaar vervoer
ph:train|Trein|station openbaar vervoer
ph:tram|Tram|openbaar vervoer
ph:airplane-tilt|Vliegtuig|vakantie schiphol
ph:boat|Boot|schip
ph:sailboat|Zeilboot|schip
ph:rocket-launch|Raket|
ph:drone|Drone|
ph:steering-wheel|Stuur|auto
ph:tire|Band|auto wiel
ph:road-horizon|Weg|reistijd verkeer
ph:traffic-cone|Pion|verkeer file
ph:suitcase-rolling|Koffer|vakantie reizen
ph:map-pin|Locatie|plek
ph:compass|Kompas|richting
ph:anchor|Anker|boot
`,
  "Mensen en gezondheid|person": `
person|Persoon|iemand
ph:users|Twee personen|gezin bezoek gasten
ph:users-three|Groep|gezin bezoek gasten
ph:student|Student|school
ph:briefcase|Werktas|werk
ph:backpack|Rugzak|school
ph:handbag|Handtas|
ph:heart|Hart|favoriet liefde
ph:heartbeat|Hartslag|gezondheid
ph:scales|Weegschaal|balans gewicht
ph:pill|Pil|medicijn
ph:tooth|Tand|tandenborstel
ph:stethoscope|Stethoscoop|dokter
ph:wheelchair|Rolstoel|
ph:smiley|Lachend gezicht|blij
ph:hand-waving|Zwaaiende hand|hallo weggaan
ph:thumbs-up|Duim omhoog|goed
ph:check-circle|Vinkje|klaar goed
ph:x-circle|Kruisje|fout uit
ph:prohibit|Verboden|niet storen
ph:question|Vraagteken|onbekend
ph:info|Informatie|
ph:chat-circle|Tekstballon|bericht
ph:envelope|Envelop|mail post bericht
ph:phone|Bellen|telefoon
`,
  "Sport|sport": `
sport|Sport|fitness halter gym
race|Finishvlag|racen f1 formule
race-car|Raceauto|f1 formule racen
helmet|Racehelm|f1 formule racen
ph:trophy|Beker|winnaar prijs
ph:medal|Medaille|winnaar prijs
ph:soccer-ball|Voetbal|
ph:basketball|Basketbal|
ph:tennis-ball|Tennis|padel
ph:volleyball|Volleybal|
ph:golf|Golf|
ph:hockey|Hockey|
ph:boxing-glove|Bokshandschoen|boksen
ph:bowling-ball|Bowlingbal|bowlen
ph:ping-pong|Tafeltennis|pingpong
ph:person-simple-run|Hardlopen|rennen loopband
ph:person-simple-bike|Fietsen|hometrainer
ph:person-simple-swim|Zwemmen|zwembad
ph:person-simple-ski|Skiën|wintersport
ph:person-simple-tai-chi|Yoga|ontspannen
ph:target|Doel|darten dartbord
`,
  "Roermond|skyline-roermond": `
skyline-roermond|Roermond|skyline stad
munsterkerk|Munsterkerk|roermond kerk
cathedral|Kathedraal|roermond kerk
cuypershuis|Cuypershuis|roermond museum
town-hall|Stadhuis|roermond gemeente
`,
  "Merken|ph:spotify-logo": `
ph:spotify-logo|Spotify|muziek
ph:youtube-logo|YouTube|video
ph:apple-logo|Apple|
ph:apple-podcasts-logo|Apple Podcasts|
ph:google-logo|Google|
ph:google-play-logo|Google Play|
ph:amazon-logo|Amazon|prime alexa
ph:twitch-logo|Twitch|streamen
ph:tidal-logo|Tidal|muziek
ph:soundcloud-logo|SoundCloud|muziek
ph:steam-logo|Steam|spelletjes
ph:discord-logo|Discord|
ph:whatsapp-logo|WhatsApp|bericht
ph:telegram-logo|Telegram|bericht
ph:messenger-logo|Messenger|bericht
ph:instagram-logo|Instagram|
ph:facebook-logo|Facebook|
ph:tiktok-logo|TikTok|
ph:x-logo|X|twitter
ph:github-logo|GitHub|
ph:windows-logo|Windows|pc
ph:linux-logo|Linux|pc
ph:android-logo|Android|telefoon
ph:microsoft-teams-logo|Teams|werk vergaderen
ph:paypal-logo|PayPal|betalen
`,
  "Overig|squares": `
squares|Overig|
ph:star|Ster|favoriet
ph:flag|Vlag|
ph:push-pin|Punaise|
ph:lightbulb|Idee|lamp
ph:rocket|Raket recht|
ph:crown|Kroon|
ph:mask-sad|Verdrietig masker|theater
ph:cube|Kubus|3d-printer
ph:image|Foto|afbeelding fotolijst
ph:list|Lijst|menu
ph:list-checks|Takenlijst|to-do
ph:note-pencil|Notitie|
ph:toggle-left|Schakelaar uit|
ph:toggle-right|Schakelaar aan|schakelaar
ph:cursor-click|Klik|knop
ph:circle|Cirkel|
ph:square|Vierkant|
ph:triangle|Driehoek|
ph:number-circle-one|Eén|1 verdieping
ph:number-circle-two|Twee|2 verdieping
ph:number-circle-three|Drie|3 verdieping
`,
};

export const CATALOG = Object.entries(GROUPS).map(([head, lines]) => {
  const [label, icon] = head.split("|");
  const items = lines.trim().split("\n").map((line) => {
    const [id, name, words] = line.split("|");
    return { id, name, words };
  });
  return { label, icon, items };
});

const NAMES = new Map(CATALOG.flatMap((g) => g.items.map((i) => [i.id, i.name])));
// What an icon is called: its Dutch name, or the English one of Phosphor for what is not in a group. null = nothing chosen.
export const iconName = (id) => (id ? NAMES.get(id) ?? englishName(id) : null);
export const englishName = (id) => {
  const text = id.replace("ph:", "").replace(/-logo$/, "").replaceAll("-", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
