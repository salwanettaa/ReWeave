import type { AgentEntry } from "@/lib/demo";
import { rupiah } from "@/lib/demo";

const W = 520;
const H = 128;
const PAD = { top: 16, right: 14, bottom: 30, left: 14 };

/** Price per kg at every offer, one line per agent, so the two sides visibly converge on the agreed price. */
export function OfferChart({ entries, agreed }: { entries: AgentEntry[]; agreed?: number }) {
  const offers = entries
    .map((entry, index) => ({ ...entry, index }))
    .filter((entry): entry is typeof entry & { price: number } => entry.price != null && entry.agent !== "System");
  if (offers.length < 2) return null;

  const prices = offers.map((o) => o.price).concat(agreed ?? []);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  // Agreement on the opening price draws a flat line with nothing to read; the feed already says it.
  if (max === min) return null;
  const span = max - min;
  const x = (i: number) => PAD.left + (i / Math.max(1, offers.length - 1)) * (W - PAD.left - PAD.right);
  const y = (price: number) => PAD.top + (1 - (price - min) / span) * (H - PAD.top - PAD.bottom);

  const series = (agent: AgentEntry["agent"]) =>
    offers.map((o, i) => ({ ...o, cx: x(i), cy: y(o.price) })).filter((o) => o.agent === agent);
  const producer = series("Producer Agent");
  const buyer = series("Buyer Agent");
  const path = (points: { cx: number; cy: number }[]) => points.map((p) => `${p.cx},${p.cy}`).join(" ");

  const first = offers[0].price;
  const final = agreed ?? offers[offers.length - 1].price;
  const summary = `Tawaran bergerak dari ${rupiah(first)} ke ${rupiah(final)} per kg dalam ${offers.length} tawaran.`;

  return (
    <figure className="offer-chart">
      <figcaption>
        <strong>Pergerakan harga</strong>
        <span className="offer-legend">
          <i className="producer" /> Producer
          <i className="buyer" /> Buyer
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
        {agreed != null && (
          <g className="offer-agreed">
            <line x1={PAD.left} x2={W - PAD.right} y1={y(agreed)} y2={y(agreed)} />
            <text x={PAD.left} y={y(agreed) - 8} textAnchor="start">
              Sepakat {rupiah(agreed)}
            </text>
          </g>
        )}
        {producer.length > 1 && <polyline className="offer-line producer" points={path(producer)} />}
        {buyer.length > 1 && <polyline className="offer-line buyer" points={path(buyer)} />}
        {offers.map((o, i) => (
          <g key={o.index}>
            <circle
              className={`offer-dot ${o.agent === "Buyer Agent" ? "buyer" : "producer"}`}
              cx={x(i)}
              cy={y(o.price)}
              r={6}
              style={{ animationDelay: `${i * 140}ms` }}
            />
            <text className="offer-tick" x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === offers.length - 1 ? "end" : "middle"}>
              {rupiah(o.price)}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
