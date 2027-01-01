"use client";

import { useEffect, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";

// The privacy guarantee as a picture: price rises left to right, each side's limit sits locked at its end,
// the public offers slide toward each other in between, and they meet without either lock opening.
export function PriceTrack() {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setRun(true), { threshold: 0.5 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`track ${run ? "is-run" : ""}`} role="img" aria-label="Tawaran Producer turun dari Rp5.800 dan tawaran Buyer bertemu di Rp5.200, tanpa batas harga rahasia kedua pihak terbuka.">
      <div className="track-lock left">
        <LockKeyhole size={16} aria-hidden="true" />
        <span>Batas minimum Producer</span>
        <b>Rp ••••</b>
      </div>
      <div className="track-rail">
        <span className="track-meet">Sepakat Rp5.200</span>
        <span className="track-puck buyer">
          <i>Buyer</i>Rp5.200
        </span>
        <span className="track-puck producer">
          <i>Producer</i>
          <span className="track-from">Rp5.800</span>
          <span className="track-to">Rp5.200</span>
        </span>
      </div>
      <div className="track-lock right">
        <LockKeyhole size={16} aria-hidden="true" />
        <span>Batas maksimum Buyer</span>
        <b>Rp ••••</b>
      </div>
    </div>
  );
}
