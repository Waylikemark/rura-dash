// Appliances that Phosphor does not have. Our own drawings, filled like the lamps (lamps.jsx).
const make = (content) =>
  function ApplianceIcon({ size = 24 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        {content}
      </svg>
    );
  };
const line = (d, width = 1.7) => <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
// Shapes for in one path, so that a shape inside another one becomes a hole.
const box = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const Holes = ({ d }) => <path fillRule="evenodd" d={d.join("")} />;

const machine = [box(3, 2, 18, 20, 3), dot(6.8, 5.4, 1), box(12.5, 4.6, 5.5, 1.6, 0.8)]; // front with a button and a display

export const Dishwasher = make(<Holes d={[...machine, box(6.6, 10, 1.6, 6.4, 0.8), box(9.66, 10, 1.6, 6.4, 0.8), box(12.73, 10, 1.6, 6.4, 0.8), box(15.8, 10, 1.6, 6.4, 0.8), box(6.2, 17.7, 11.6, 1.6, 0.8)]} />);
export const Dryer = make(<><Holes d={[...machine, dot(12, 14.2, 5.2)]} />{line("M9.8 11.6c-.9 1 .9 1.8 0 2.7s.9 1.6 0 2.6M12.2 11.6c-.9 1 .9 1.8 0 2.7s.9 1.6 0 2.6M14.6 11.6c-.9 1 .9 1.8 0 2.7s.9 1.6 0 2.6", 1.2)}</>);
export const Fridge = make(<><Holes d={["M7.6 1.5h8.8a2.6 2.6 0 0 1 2.6 2.6v5.1H5V4.1a2.6 2.6 0 0 1 2.6-2.6Z", box(7.3, 4, 1.6, 3, 0.8)]} /><Holes d={["M5 10.7h14v8.8a2.6 2.6 0 0 1-2.6 2.6H7.6A2.6 2.6 0 0 1 5 19.5Z", box(7.3, 12.8, 1.6, 4.8, 0.8)]} /></>);
export const Microwave = make(<Holes d={[box(1.5, 4.5, 21, 15, 3), box(4.2, 7.2, 11.6, 9.6, 1.4), dot(19.2, 8.8, 1), dot(19.2, 12, 1), dot(19.2, 15.2, 1)]} />);
export const Airco = make(<><Holes d={[box(1.5, 3.5, 21, 9.5, 2.8), box(4.8, 9.2, 14.4, 1.5, 0.75)]} />{line("M6.8 15.8c1.2 1.5-1.2 2.7 0 4.5M12 15.8c1.2 1.5-1.2 2.7 0 4.5M17.2 15.8c1.2 1.5-1.2 2.7 0 4.5")}</>);
export const Radiator = make(<path d={[3, 6.85, 10.7, 14.55, 18.4].map((x) => box(x, 4, 2.6, 15, 1.3)).join("") + box(1.6, 7, 20.8, 1.7, 0.85) + box(1.6, 14.4, 20.8, 1.7, 0.85) + box(4.9, 18, 1.7, 3.2, 0.8) + box(17.4, 18, 1.7, 3.2, 0.8)} />);
export const VacuumCleaner = make(<>{line("M20 2.6h-2.3L10.7 18", 1.8)}{line("M15.2 8 12.3 14.3", 5.4)}<path d={box(3, 17.8, 12.5, 4.2, 1.9)} /></>);
export const Hood = make(<><path d="M9.8 2h4.4a.8.8 0 0 1 .8.8V9l6 4.3c.4.3.6.7.6 1.2v1.7a.8.8 0 0 1-.8.8H3.2a.8.8 0 0 1-.8-.8v-1.7c0-.5.2-.9.6-1.2L9 9V2.8a.8.8 0 0 1 .8-.8Z" />{line("M7.5 19.5v2M12 19.5v2M16.5 19.5v2")}</>);
export const Barbecue = make(<><path d="M10.7 2.5h2.6v1.7a8.3 8.3 0 0 1 7 7H3.7a8.3 8.3 0 0 1 7-7ZM3.7 12.7h16.6a8.3 8.3 0 0 1-16.6 0Z" />{line("M8.2 19.5 6.9 22.3M15.8 19.5l1.3 2.8")}</>);
