// Icons drawn in parts, so that one part can move (motion.jsx says when, Tile.css how). Standing still they look like the icon they replace.
// open: how far open it is, 0 to 100.
const Svg = ({ size, box = 24, children }) => <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill="currentColor" overflow="visible" aria-hidden>{children}</svg>;
const line = (d, width = 1.7, more = {}) => <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" {...more} />;
// What is outside this box is not drawn. An svg in an svg does that, without an id that would have to be unique.
const Clip = ({ x, y, width, height, children }) => <svg x={x} y={y} width={width} height={height} overflow="hidden">{children}</svg>;
const share = (open) => Math.max(0, Math.min(1, open / 100));

// Two curtains that push together at the sides.
const FOLDS = [0, 2.85, 5.7];
export function Drapes({ open, size }) {
  const width = 1 - 0.66 * share(open);
  const cloth = (side) => <g className="part" style={{ transform: `scaleX(${side * width})` }}>{FOLDS.map((x) => <rect key={x} x={x} width="2.5" height="14.6" rx="1.1" />)}</g>;
  return <Svg size={size}><rect x="2.5" y="2.6" width="19" height="2" rx="1" /><g transform="translate(3.5 6)">{cloth(1)}</g><g transform="translate(20.5 6)">{cloth(-1)}</g></Svg>;
}

// The cloth of an awning comes out of its cassette, with the edge in front.
export function AwningOut({ open, size }) {
  const out = 0.22 + 0.78 * share(open);
  return (
    <Svg size={size}>
      <rect x="2" y="3" width="2.4" height="18" rx="1.2" /><rect x="3" y="4" width="4" height="4.2" rx="2" />
      <g transform="translate(6 5.4)">
        <g className="part" style={{ transform: `scale(${out})` }}><path d="M0 0 15 6.8v2.6L0 2.6Z" />{line("M0 4.2 12.6 10")}</g>
        <g className="part" style={{ transform: `translate(${15 * out}px, ${6.8 * out}px)` }}><rect x="-1.6" y="1" width="2.6" height="4.4" rx="1.3" /></g>
      </g>
    </Svg>
  );
}

// A garage door goes up, behind the front of the garage.
const PANELS = [0, 3.4, 6.8];
export function GarageDoor({ open, size, filled }) {
  return (
    <Svg size={size}>
      {filled ? <path fillRule="evenodd" d="M12.9 2.8a1.6 1.6 0 0 0-1.8 0L2.9 8.3a1.5 1.5 0 0 0-.7 1.25V19.5a1.2 1.2 0 0 0 1.2 1.2H20.6a1.2 1.2 0 0 0 1.2-1.2V9.55a1.5 1.5 0 0 0-.7-1.25ZM6 10.8h12v9.9H6Z" /> : line("M3 20V9.5L12 3.5l9 6V20", 1.6)}
      <Clip x="6.8" y="10.8" width="10.4" height="9.9"><g className="part" style={{ transform: `translateY(${-10 * share(open)}px)` }}>{PANELS.map((y) => <rect key={y} y={y} width="10.4" height="2.7" rx="0.6" />)}</g></Clip>
    </Svg>
  );
}

// A gate slides aside, behind its post.
const BARS = [6.5, 12.5, 18.2];
export function SlidingGate({ open, size }) {
  return (
    <Svg size={size}>
      <rect x="2" y="4" width="2.4" height="17" rx="1.2" /><rect x="19.6" y="4" width="2.4" height="17" rx="1.2" />
      <Clip x="4.4" y="4" width="15.2" height="17"><g className="part" style={{ transform: `translateX(${-12 * share(open)}px)` }}>{BARS.map((y) => <rect key={y} x="1" y={y - 4} width="13.2" height="2.2" rx="1.1" />)}</g></Clip>
    </Svg>
  );
}

// A window: the frame stays, the pane swings open.
export function SwingWindow({ open, size }) {
  return (
    <Svg size={size}>
      <path fillRule="evenodd" d="M6 2.5h12a2.5 2.5 0 0 1 2.5 2.5v14a2.5 2.5 0 0 1-2.5 2.5H6a2.5 2.5 0 0 1-2.5-2.5V5A2.5 2.5 0 0 1 6 2.5Zm.2 1.9a.8.8 0 0 0-.8.8v13.6a.8.8 0 0 0 .8.8h11.6a.8.8 0 0 0 .8-.8V5.2a.8.8 0 0 0-.8-.8Z" />
      <g transform="translate(5.4 4.4)"><path className="part" style={{ transform: open ? "skewY(13deg) scaleX(0.56)" : "none" }} fillRule="evenodd" d="M0 0h13.2v15.2H0ZM1.7 1.7v5h9.8v-5Zm0 6.8v5h9.8v-5Z" /></g>
    </Svg>
  );
}

// The lock of Phosphor (MIT), with a shackle that turns open.
const LOCK = "M208,80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80Z";
const KEYHOLE = "M140,152a12,12,0,1,1-12-12A12,12,0,0,1,140,152Z";
export function Padlock({ open, size, filled }) {
  return (
    <Svg size={size} box={256}>
      <g transform="translate(88 86)"><path className="part" style={{ transform: open ? "rotate(-32deg)" : "none" }} d="M0,0V-30a40,40,0,0,1,80,0V0" fill="none" stroke="currentColor" strokeWidth="16" /></g>
      <path fillRule="evenodd" d={`${LOCK}${filled ? "" : "M48,96H208V208H48Z"}${KEYHOLE}`} />
    </Svg>
  );
}

// A dishwasher: the plates, with water that sprays while it is busy.
export function Sprayer({ size }) {
  return (
    <Svg size={size}>
      <path fillRule="evenodd" d="M6 2h12a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3ZM5.8 5.4a1 1 0 1 0 2 0a1 1 0 1 0-2 0ZM13.3 4.6a.8.8 0 0 0 0 1.6h3.9a.8.8 0 0 0 0-1.6ZM6.6 8.8a1 1 0 0 0-1 1v8.8a1 1 0 0 0 1 1h10.8a1 1 0 0 0 1-1V9.8a1 1 0 0 0-1-1Z" />
      {[7.4, 11.2, 15].map((x) => <rect key={x} className="plate" x={x} y="10.3" width="1.6" height="5" rx="0.8" />)}
      <g transform="translate(12 17.3)"><rect className="arm" x="-4.6" y="-0.7" width="9.2" height="1.4" rx="0.7" /></g>
      {[9.9, 13.7].map((x, i) => <circle key={x} className="drop" style={{ "--n": i }} cx={x} cy="15.4" r="0.8" />)}
    </Svg>
  );
}

// Air that streams out of an air conditioner, and into a cooker hood.
export const AirOut = ({ size }) => (
  <Svg size={size}>
    <path fillRule="evenodd" d="M4.3 3.5h15.4a2.8 2.8 0 0 1 2.8 2.8v3.9a2.8 2.8 0 0 1-2.8 2.8H4.3a2.8 2.8 0 0 1-2.8-2.8V6.3a2.8 2.8 0 0 1 2.8-2.8ZM5.55 9.2a.75.75 0 0 0 0 1.5h12.9a.75.75 0 0 0 0-1.5Z" />
    {[6.8, 12, 17.2].map((x, i) => line(`M${x} 15.8c1.2 1.5-1.2 2.7 0 4.5`, 1.7, { key: x, className: "air", style: { "--n": i } }))}
  </Svg>
);
export const AirIn = ({ size }) => (
  <Svg size={size}>
    <path d="M9.8 2h4.4a.8.8 0 0 1 .8.8V9l6 4.3c.4.3.6.7.6 1.2v1.7a.8.8 0 0 1-.8.8H3.2a.8.8 0 0 1-.8-.8v-1.7c0-.5.2-.9.6-1.2L9 9V2.8a.8.8 0 0 1 .8-.8Z" />
    {[7.5, 12, 16.5].map((x, i) => line(`M${x} 19.5v2`, 1.7, { key: x, className: "air is-up", style: { "--n": i } }))}
  </Svg>
);
