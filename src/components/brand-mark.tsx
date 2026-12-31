// The ReWeave mark: a 3x3 plain weave, lime weft crossing violet warp on the brand's deep purple.
// Same geometry as src/app/icon.svg, which also produces favicon.ico and apple-icon.png.
const BANDS = [13, 27, 41];
const WARP = [12, 26, 40];
const OVER = [
  { x: 24, y: 13, rx: 0 },
  { x: 10, y: 27, rx: 2 },
  { x: 38, y: 27, rx: 2 },
  { x: 24, y: 41, rx: 0 },
];

export function BrandMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="15" fill="#32194c" />
      <g fill="#c4f3a3">
        {BANDS.map((y) => <rect key={y} x="10" y={y} width="44" height="10" rx="2" />)}
      </g>
      <g fill="#a57ad8" stroke="#32194c" strokeWidth="2">
        {WARP.map((x) => <rect key={x} x={x} y="9" width="12" height="46" rx="2" />)}
      </g>
      <g fill="#c4f3a3" stroke="#32194c" strokeWidth="2">
        {OVER.map(({ x, y, rx }) => <rect key={`${x}-${y}`} x={x} y={y} width="16" height="10" rx={rx} />)}
      </g>
    </svg>
  );
}
