"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

// One example deal told in four chapters. As each chapter reaches the middle of the screen,
// the deal sheet beside it fills in the rows that chapter produced, so the page reads like
// the product's own record rather than a list of features.
const chapters = [
  {
    kicker: "Gudang, Cimahi",
    title: "500 kg kain sisa berhenti jadi limbah.",
    body: "PT Tekstil Maju Jaya mengunggah laporan sisa produksi. Sistem membaca jenis kain, komposisi, dan jumlahnya, lalu manusia di pabrik memeriksa setiap field sebelum material ditawarkan.",
  },
  {
    kicker: "Dua agen, tiga putaran",
    title: "Mereka menawar. Rahasianya tidak bocor.",
    body: "Agen Producer membuka di Rp5.800 per kg. Agen Buyer menghitung ongkir dan biaya sortir, lalu menawar balik Rp5.200. Batas harga masing-masing hanya dibaca server.",
  },
  {
    kicker: "Biaya sampai pabrik",
    title: "Angkanya dihitung, bukan dikarang.",
    body: "Material, ongkir Cimahi ke Bandung, dan biaya sortir dijumlahkan oleh fungsi server, lalu dibandingkan dengan harga supplier biasa yang dipakai Buyer.",
  },
  {
    kicker: "Dua tanda tangan",
    title: "Deal berlaku kalau keduanya setuju.",
    body: "Kedua perusahaan menyetujui versi syarat yang sama. Kalau harga berubah sedikit saja, persetujuan lama batal dan keduanya meninjau ulang.",
  },
];

type Row = { step: number; label: string; value: number; prefix?: string; suffix?: string; strong?: boolean; tone?: "green" | "struck" };
const rows: Row[] = [
  { step: 0, label: "Katun-polyester 60/40", value: 500, suffix: " kg" },
  { step: 1, label: "Tawaran Producer", value: 5800, prefix: "Rp", suffix: "/kg", tone: "struck" },
  { step: 1, label: "Harga sepakat", value: 5200, prefix: "Rp", suffix: "/kg", strong: true },
  { step: 2, label: "Material", value: 2600000, prefix: "Rp" },
  { step: 2, label: "Ongkir Cimahi ke Bandung", value: 125000, prefix: "Rp" },
  { step: 2, label: "Sortir", value: 175000, prefix: "Rp" },
  { step: 2, label: "Total sampai pabrik", value: 2900000, prefix: "Rp", strong: true },
  { step: 2, label: "Hemat dari supplier biasa", value: 1100000, prefix: "Rp", tone: "green" },
];

const fmt = (n: number) => Math.round(n).toLocaleString("id-ID");

function Count({ value, run }: { value: number; run: boolean }) {
  const [shown, setShown] = useState(run ? value : 0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const begin = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - begin) / 700);
      setShown(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, value]);
  return <>{fmt(shown)}</>;
}

export function DealStory() {
  const [active, setActive] = useState(-1);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive((prev) => Math.max(prev, Number((entry.target as HTMLElement).dataset.step)));
        });
      },
      { rootMargin: "-40% 0px -40% 0px" },
    );
    refs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="story" aria-labelledby="story-title">
      <div className="story-intro">
        <h2 id="story-title">Ikuti satu deal dari gudang sampai pabrik.</h2>
      </div>
      <div className="story-grid">
        <div className="story-chapters">
          {chapters.map((chapter, index) => (
            <article
              key={chapter.title}
              data-step={index}
              ref={(el) => {
                refs.current[index] = el;
              }}
              className={index <= active ? "is-on" : ""}
            >
              <span className="story-kicker">
                <b>{String(index + 1).padStart(2, "0")}</b> {chapter.kicker}
              </span>
              <h3>{chapter.title}</h3>
              <p>{chapter.body}</p>
            </article>
          ))}
        </div>
        <aside className="story-sheet" aria-label="Lembar deal contoh">
          <header>
            <span>Lembar deal · contoh</span>
            <strong>Potongan kain katun-polyester</strong>
            <small>PT Tekstil Maju Jaya dan CV Furnitur Nusantara</small>
          </header>
          <dl>
            {rows.map((row) => {
              const on = row.step <= active;
              // Phones only show the rows the current chapter added, so the pinned sheet stays short.
              const latest = row.step === Math.min(Math.max(active, 0), 2);
              return (
                <div key={row.label} className={`sheet-row ${on ? "is-on" : ""} ${latest ? "is-latest" : ""} ${row.strong ? "strong" : ""} ${row.tone ?? ""}`}>
                  <dt>{row.label}</dt>
                  <dd>
                    {row.prefix}
                    <Count value={row.value} run={on} />
                    {row.suffix}
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className={`sheet-sign ${active >= 3 ? "is-on" : ""}`}>
            <span><Check size={14} strokeWidth={3} aria-hidden="true" /> Producer</span>
            <span><Check size={14} strokeWidth={3} aria-hidden="true" /> Buyer</span>
            <em>Deal selesai</em>
          </div>
          {active < 0 && <p className="sheet-hint">Gulir untuk mengisi lembar ini.</p>}
        </aside>
      </div>
    </section>
  );
}
