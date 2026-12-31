// ReWeave's identity motif: warp (vertical) and weft (horizontal) threads in a plain weave,
// the literal structure of the textile surplus the product re-sells. Purely decorative.
const WARP = ["#7a4bb3", "#62359b", "#8f62c4", "#4f2a80", "#7a4bb3", "#62359b", "#8f62c4", "#4f2a80"];
const WEFT = ["#2f8b60", "#c4f3a3", "#3f9e70", "#e9d9fb", "#2f8b60", "#c4f3a3"];

export function WeaveMotif({ className = "", cols = 8, rows = 6 }: { className?: string; cols?: number; rows?: number }) {
  const cell = 40;
  const band = 26;
  const inset = (cell - band) / 2;
  const width = cols * cell;
  const height = rows * cell;
  const weftOver: { x: number; y: number; color: string; key: string }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Plain weave: the weft crosses over the warp on alternating cells.
      if ((r + c) % 2 === 1) weftOver.push({ x: c * cell, y: r * cell + inset, color: WEFT[r % WEFT.length], key: `${r}-${c}` });
    }
  }
  return (
    <svg className={`weave ${className}`} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <g className="weave-weft">
        {Array.from({ length: rows }, (_, r) => (
          <rect key={r} className="weave-thread" style={{ animationDelay: `${r * 70}ms` }} x={0} y={r * cell + inset} width={width} height={band} rx={band / 2} fill={WEFT[r % WEFT.length]} />
        ))}
      </g>
      <g className="weave-warp">
        {Array.from({ length: cols }, (_, c) => (
          <rect key={c} className="weave-thread weave-thread-v" style={{ animationDelay: `${300 + c * 60}ms` }} x={c * cell + inset} y={0} width={band} height={height} rx={band / 2} fill={WARP[c % WARP.length]} />
        ))}
      </g>
      <g className="weave-over">
        {weftOver.map(({ x, y, color, key }) => (
          <rect key={key} x={x} y={y} width={cell} height={band} fill={color} />
        ))}
      </g>
    </svg>
  );
}
