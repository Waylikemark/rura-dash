// An invented music library, in the shape in which Home Assistant gives the one of Music Assistant.
const svg = (inner) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">${inner}</svg>`)}`;
const waves = [14, 30, 46, 62, 78].map((y, i) => `<path d="M0 ${y}q12-9 25 0t25 0 25 0 25 0" stroke="${["#0f7c82", "#19a0a0", "#f2795a", "#19a0a0", "#0f7c82"][i]}" stroke-width="6" fill="none"/>`).join("");
const ART = {
  coast: svg('<rect width="100" height="100" fill="#18264f"/><circle cx="68" cy="34" r="17" fill="#ffd9a0"/><path d="M0 66 22 44 40 62 62 38 100 72V100H0Z" fill="#3f63b8"/><path d="M0 82 30 62 55 80 78 66 100 80V100H0Z" fill="#e98a6b"/>'),
  salt: svg(`<rect width="100" height="100" fill="#f0e3cf"/>${waves}`),
  neon: svg('<rect width="100" height="100" fill="#2a0f3f"/><rect x="18" y="18" width="64" height="64" rx="32" fill="none" stroke="#ff5fa8" stroke-width="6"/><rect x="33" y="33" width="34" height="34" rx="17" fill="#7be0ff"/>'),
  field: svg('<rect width="100" height="100" fill="#cfe6b4"/><path d="M0 60h100v40H0Z" fill="#4f8b4b"/><path d="M50 18v52M50 40 34 28M50 48 68 32" stroke="#27482a" stroke-width="5" fill="none" stroke-linecap="round"/>'),
  block: svg('<rect width="100" height="100" fill="#ff8a3d"/><rect width="50" height="50" fill="#ffd34d"/><rect x="50" y="50" width="50" height="50" fill="#d9366f"/><circle cx="50" cy="50" r="20" fill="#fff"/>'),
  moon: svg('<rect width="100" height="100" fill="#0e3a46"/><path d="M62 20a32 32 0 1 0 18 52A34 34 0 0 1 62 20Z" fill="#f6eecf"/>'),
  radio: svg('<rect width="100" height="100" fill="#0a6cf0"/><g fill="none" stroke="#fff" stroke-width="5"><circle cx="50" cy="50" r="14"/><circle cx="50" cy="50" r="26"/><circle cx="50" cy="50" r="38"/></g>'),
};
export const COVER = ART.coast;
const ALBUMS = [
  ["Kustlijn", "Noordkaap", "coast", ["Boven de wolken", "Pier in de mist", "Tegenlicht", "Laagwater"]],
  ["Zout water", "De Getijden", "salt", ["Eb", "Zout water", "Laatste veerboot", "Schelpenpad", "Windkracht zes", "Vuurtoren", "Vloed"]],
  ["Na middernacht", "Lumen", "neon", ["Na middernacht", "Stadslicht", "Nachtbus"]],
  ["Boomgaard", "Het Buitenhuis", "field", ["Appelboom", "Hooiwagen", "Zomeravond"]],
  ["Maanstof", "Maanstof", "moon", ["Getijdenlied", "Stille zee", "Baan om de aarde"]],
];
const item = (media_type, name, image, extra) => ({ media_type, name, version: "", image: image && ART[image], uri: `library://${media_type}/${encodeURIComponent(name)}`, ...extra });
// Two services: the first albums are at Apple Music, the last at Spotify, one is at both.
// In a real home the icons come from Music Assistant. These are only a dot in a color: no logos in this repository.
const dot = (color) => `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" fill="${color}"/></svg>`)}`;
export const SOURCES = [{ id: "apple_music--demo", name: "Apple Music", play_as: "one", icon: dot("#e5484d") }, { id: "spotify--demo", name: "Spotify", play_as: "two", icon: dot("#30a46c") }];
const AT = { Kustlijn: [0], "Zout water": [0], "Na middernacht": [0, 1], Boomgaard: [1], Maanstof: [1], Koken: [0], Zondagochtend: [1], "Slaap zacht": [1] };
const sourcesIn = (x) => {
  const album = ALBUMS.find(([name, artist, , songs]) => x.name === name || x.name === artist || songs.includes(x.name));
  return (AT[album?.[0]] ?? AT[x.name] ?? []).map((i) => SOURCES[i].id);
};
export function musicLibrary(get, args) {
  if (get === "sources") return SOURCES;
  if (get === "favorite") return favorite(args);
  if (get === "covers") return Object.fromEntries(queue.slice(args.offset, args.offset + args.limit).map((x) => [x.queue_item_id, x.media_item.image]));
  const at = (list) => list.map((x) => ({ ...x, sources: sourcesIn(x) })).filter((x) => !args.source || x.sources.includes(args.source));
  if (get === "library") return at(LIBRARY[args.kind].filter((x) => has(x, args.search) && (!args.favorite || favorites.has(x.uri)))).slice(args.offset, args.offset + args.limit);
  if (get === "artist") return at(LIBRARY.album.filter((x) => args.uri.endsWith(`/${encodeURIComponent(x.artists[0].name)}`)));
  if (get === "tracks") return at(songsOf(Object.values(LIBRARY).flat().find((x) => x.uri === args.uri)));
  return Object.fromEntries(Object.entries(LIBRARY).map(([kind, list]) => [PLURAL[kind], !args.kind || args.kind === kind ? at(list.filter((x) => has(x, args.text))).slice(0, args.limit) : []]));
}
const artistsOf = (name) => ({ artists: [item("artist", name)] });
const LIBRARY = {
  album: ALBUMS.map(([name, artist, art]) => item("album", name, art, artistsOf(artist))),
  artist: ALBUMS.map(([, artist, art]) => item("artist", artist, art)),
  track: ALBUMS.flatMap(([, artist, art, songs]) => songs.map((s) => item("track", s, art, artistsOf(artist)))),
  playlist: [item("playlist", "Zondagochtend", "block"), item("playlist", "Koken", "field"), item("playlist", "Slaap zacht", "moon")],
  radio: [item("radio", "Golf FM", "radio")], podcast: [], audiobook: [],
};
const PLURAL = { artist: "artists", album: "albums", track: "tracks", playlist: "playlists", radio: "radio", podcast: "podcasts", audiobook: "audiobooks" };
const has = (x, text) => `${x.name} ${x.artists?.[0]?.name ?? ""}`.toLowerCase().includes((text ?? "").toLowerCase());

// The queue: songs of the library, the first one plays.
let queue = LIBRARY.track.slice(0, 14).map((media_item, i) => ({ queue_item_id: `demo${i}`, name: media_item.name, duration: 180 + ((i * 37) % 90), media_item }));
const favorites = new Set();
export const makeFavorite = () => void favorites.add(queue[0].media_item.uri);
function favorite({ uri, set }) {
  if (set != null) set ? favorites.add(uri) : favorites.delete(uri);
  return { is: favorites.has(uri), direct: true };
}
// The next song is already on the speaker, as with the real thing: that one cannot change.
export function moveInQueue({ how, item, after }) {
  const at = queue.findIndex((x) => x.queue_item_id === item);
  if (at < 2) return { locked: true };
  const [song] = queue.splice(at, 1);
  if (how === "move") queue.splice(after ? queue.findIndex((x) => x.queue_item_id === after) + 1 : 2, 0, song);
  return { locked: false };
}
export function changeQueue(service, itemId) {
  const at = queue.findIndex((x) => x.queue_item_id === itemId);
  if (at < 0) return null;
  if (service === "remove_queue_item") return void (queue = queue.filter((_, i) => i !== at));
  queue = queue.slice(at);
  return songOf({ media_id: queue[0].media_item.uri });
}

// Like the real thing: only the song that plays and the next one come with a cover; for the others there is musicLibrary("covers").
const plain = (x, i) => (i < 2 ? x : { ...x, media_item: { ...x.media_item, image: null, album: undefined } });
export function musicService(service, data) {
  if (service === "get_queue") return { [data.entity_id]: { queue_id: "demo", items: queue.length, current_index: 0, current_item: { ...queue[0], stream_details: { provider: viaOf(started ?? queue[0].media_item) } }, next_item: queue[1], ...(data.limit && { queue_items: queue.map(plain).slice(data.offset, data.offset + data.limit) }) } };
  if (service === "get_library") return { items: LIBRARY[data.media_type].filter((x) => has(x, data.search) && (!data.favorite || !data.search || favorites.has(x.uri))).slice(data.offset, data.offset + data.limit) };
  if (service === "search") return Object.fromEntries(Object.entries(LIBRARY).map(([kind, list]) => [PLURAL[kind], !data.media_type || data.media_type.includes(kind) ? list.filter((x) => has(x, data.name)).slice(0, data.limit) : []]));
  return null;
}

const child = (x) => ({ title: x.artists ? `${x.artists[0].name} - ${x.name}` : x.name, media_class: x.media_type, media_content_id: x.uri, media_content_type: "music", can_play: true, can_expand: x.media_type !== "track", thumbnail: x.image });
export function browseMusic(id) {
  const all = Object.values(LIBRARY).flat();
  const found = all.find((x) => x.uri === id);
  if (!found) return { title: "Music Assistant", media_class: "directory", can_play: false, children: [{ title: "Radio Browser", media_class: "app", media_content_id: "media-source://radio_browser", media_content_type: "app", can_play: false, can_expand: true }] };
  return { title: found.name, media_class: found.media_type, can_play: true, children: songsOf(found).map(child) };
}
function songsOf(found) {
  const album = ALBUMS.find(([name]) => found.media_type === "album" && name === found.name);
  return album ? LIBRARY.track.filter((t) => album[3].includes(t.name) && t.artists[0].name === album[1]) : found.media_type === "artist" ? LIBRARY.album.filter((a) => a.artists[0].name === found.name) : LIBRARY.track.filter((_, i) => i % 3 === 0);
}

// What a player reports when this starts to play.
let playsFor; // plays through the service of this one
let started;
const viaOf = (song) => SOURCES.find((s) => s.play_as === playsFor && sourcesIn(song).includes(s.id))?.id ?? sourcesIn(song)[0];
export function songOf({ media_id, start_item, username }) {
  playsFor = username;
  const all = Object.values(LIBRARY).flat();
  const picked = all.find((x) => x.uri === (start_item ?? media_id));
  const song = picked?.media_type === "track" ? picked : LIBRARY.track.find((t) => t.name === ALBUMS.find(([name, artist]) => name === picked?.name || artist === picked?.name)?.[3][0]) ?? picked;
  const album = ALBUMS.find(([, , , songs]) => songs.includes(song?.name));
  started = song;
  return song && { media_title: song.name, media_artist: song.artists?.[0]?.name, media_album_name: album?.[0], entity_picture: song.image, media_content_type: "music", media_duration: 221, media_position: 0, media_position_updated_at: new Date().toISOString() };
}
