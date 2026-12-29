// The icon of a music service, as Music Assistant has it (music_library.py): we do not have logos of our own. Always next to the name.
// An <img> on purpose: what is in an svg can do nothing there.
const isIcon = (x) => typeof x === "string" && /^data:image\/(svg\+xml|png);base64,/.test(x);
export const ServiceIcon = ({ service, size = 15 }) => (isIcon(service?.icon) ? <img className="service-icon" src={service.icon} width={size} height={size} alt="" /> : null);
// The services something comes from, by name. list: those of sourcesAt (musicSources.js).
export const Services = ({ list }) => list.map((s) => <span className="service" key={s.id}><ServiceIcon service={s} />{s.name}</span>);
