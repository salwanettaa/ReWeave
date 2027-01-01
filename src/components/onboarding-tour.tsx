"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

type Role = "buyer" | "producer";
type Step = { target?: string; title: string; body: string };
export type TourKey = "dashboard" | "requirements" | "listings" | "deal";

// Steps point at data-tour attributes. A step whose target is missing or hidden (for example a
// producer-only panel, or the sidebar on a phone) is skipped, so one list serves every layout.
function stepsFor(key: TourKey, role: Role, company: string): Step[] {
  const buyer = role === "buyer";
  switch (key) {
    case "dashboard":
      return [
        {
          title: `Selamat datang, ${company}`,
          body: buyer
            ? "ReWeave membantu Anda mendapatkan kain sisa pabrik tekstil sebagai bahan baku, lengkap dengan perhitungan biaya sampai pabrik. Tur singkat ini menunjukkan alurnya."
            : "ReWeave membantu Anda menjual kain sisa produksi ke pabrik yang membutuhkannya. Tur singkat ini menunjukkan alurnya.",
        },
        {
          target: "primary-cta",
          title: buyer ? "Mulai dari kebutuhan material" : "Mulai dari laporan sisa produksi",
          body: buyer
            ? "Tulis spesifikasi kain, volume, kota tujuan, dan budget maksimum. Budget itu rahasia dan tidak pernah dilihat Producer."
            : "Unggah laporan PDF atau CSV. Sistem membaca isinya, lalu Anda memeriksa hasilnya sebelum material ditawarkan.",
        },
        {
          target: buyer ? "nav-requirements" : "nav-listings",
          title: buyer ? "Halaman Kebutuhan Material" : "Halaman Material Sisa",
          body: buyer ? "Semua profil kebutuhan Anda dan kandidat pasokan yang cocok ada di sini." : "Semua listing Anda dan kandidat Buyer yang cocok ada di sini.",
        },
        {
          target: "nav-deals",
          title: "Deal Room",
          body: "Agen Anda dan agen pihak lawan saling menawar di sini. Hasilnya baru berlaku setelah kedua perusahaan menyetujui.",
        },
        {
          target: "next-action",
          title: "Yang perlu Anda tindak lanjuti",
          body: "Jumlah deal yang menunggu persetujuan Anda selalu tampil di sini.",
        },
        {
          target: "stats",
          title: "Angka yang bisa dipertanggungjawabkan",
          body: "Material dialihkan dan penghematan hanya dihitung dari deal yang sudah disetujui kedua pihak.",
        },
        {
          target: "help",
          title: "Butuh panduan lagi?",
          body: "Klik tombol ini di halaman mana pun untuk membuka panduan halaman tersebut.",
        },
      ];
    case "requirements":
      return [
        {
          target: "privacy",
          title: "Budget Anda tetap rahasia",
          body: "Batas harga maksimum hanya dipakai server untuk menilai tawaran. Producer dan agennya tidak pernah melihatnya.",
        },
        { target: "add-requirement", title: "Tambah kebutuhan", body: "Isi jenis kain, komposisi, volume, kota tujuan, radius, dan harga supplier pembanding." },
        {
          target: "requirement-list",
          title: "Profil kebutuhan Anda",
          body: "Klik Cari pasokan untuk mencari listing yang cocok. Kebutuhan bisa dijeda tanpa dihapus.",
        },
        {
          target: "match-panel",
          title: "Kandidat pasokan",
          body: "Setiap kandidat punya skor 0 sampai 100 dari lima aspek: material, kualitas, volume, ekonomi, dan logistik. Buka deal room untuk mulai negosiasi.",
        },
      ];
    case "listings":
      return [
        { target: "upload", title: "Unggah laporan sisa produksi", body: "PDF atau CSV sampai 5 MB. Sistem membaca jenis kain, komposisi, jumlah, kondisi, kota, dan harga." },
        { target: "samples", title: "Belum punya laporan?", body: "Coba Sample A untuk melihat alur yang berhasil, atau Sample B untuk material berkualitas rendah." },
        {
          target: "review",
          title: "Anda yang memutuskan",
          body: "Periksa setiap field dan tingkat keyakinannya. Material baru bisa dicocokkan setelah Anda mengonfirmasi.",
        },
        { target: "candidates", title: "Kandidat Buyer", body: "Setelah listing aktif, Buyer yang cocok muncul di sini lengkap dengan skornya." },
      ];
    case "deal":
      return [
        { target: "deal-steps", title: "Empat tahap sebuah deal", body: "Matching, negosiasi agen, review biaya, lalu persetujuan kedua perusahaan." },
        {
          target: "negotiation",
          title: "Negosiasi antar agen",
          body: "Agen Producer dan agen Buyer bertukar maksimal 3 putaran tawaran. Harga privat masing-masing tidak pernah dikirim ke lawan.",
        },
        { target: "tool-log", title: "Setiap langkah tercatat", body: "Log ini menunjukkan alat apa yang dipakai agen di tiap langkah, tanpa membuka harga rahasia." },
        {
          target: "economics",
          title: "Biaya dihitung server",
          body: buyer
            ? "Material, ongkir, dan biaya sortir dijumlahkan jadi biaya sampai pabrik, lalu dibandingkan dengan supplier biasa."
            : "Material, ongkir, dan biaya sortir dihitung server, bukan dikarang model AI.",
        },
        {
          target: "approval",
          title: "Keputusan akhir di tangan manusia",
          body: "Deal selesai hanya jika kedua perusahaan menyetujui versi syarat yang sama. Mengubah harga membatalkan persetujuan sebelumnya.",
        },
      ];
  }
}

const storageKey = (key: TourKey, role: Role) => `reweave-tour:v1:${role}:${key}`;

function seen(key: TourKey, role: Role) {
  try {
    return localStorage.getItem(storageKey(key, role)) === "done";
  } catch {
    return true;
  }
}

function markSeen(key: TourKey, role: Role) {
  try {
    localStorage.setItem(storageKey(key, role), "done");
  } catch {
    // Without storage the tour simply offers itself again next time.
  }
}

function findTarget(name?: string): HTMLElement | null {
  if (!name) return null;
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`));
  return candidates.find((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden") ?? null;
}

type Rect = { top: number; left: number; width: number; height: number };
const PAD = 8;

export function OnboardingTour({
  tourKey,
  role,
  company,
  openSignal,
}: {
  tourKey: TourKey | null;
  role: Role;
  company: string;
  openSignal: number;
}) {
  const [steps, setSteps] = useState<Step[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<Rect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardSize, setCardSize] = useState({ width: 360, height: 200 });

  const start = useCallback(() => {
    if (!tourKey) return;
    // Keep only the steps whose target is on screen right now (or that have no target).
    const available = stepsFor(tourKey, role, company).filter((step) => !step.target || findTarget(step.target));
    if (available.length === 0) return;
    setSteps(available);
    setIndex(0);
    setOpen(true);
  }, [tourKey, role, company]);

  // First visit to a page: offer its tour once the page has rendered.
  useEffect(() => {
    if (!tourKey || seen(tourKey, role)) return;
    const timer = window.setTimeout(start, 700);
    return () => window.clearTimeout(timer);
  }, [tourKey, role, start]);

  // The help button bumps openSignal to replay the current page's tour. The value at mount is
  // ignored, so a click on an earlier page does not reopen the tour after navigating.
  const mountedSignal = useRef(openSignal);
  useEffect(() => {
    if (openSignal !== mountedSignal.current) start();
  }, [openSignal, start]);

  const close = useCallback(() => {
    if (tourKey) markSeen(tourKey, role);
    setOpen(false);
    setRect(null);
  }, [tourKey, role]);

  const step = steps[index];

  const measure = useCallback(() => {
    const el = findTarget(step?.target);
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
  }, [step]);

  // Bring the target into view, then measure; keep measuring while the page scrolls or resizes.
  useEffect(() => {
    if (!open || !step) return;
    const el = findTarget(step.target);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    if (el && window.innerWidth <= 640) {
      // Phones: the card is a bottom sheet, so park the target just under the top bar instead of mid-screen.
      const fixedParent = el.closest(".bottom-nav, .topbar, .sidebar");
      if (!fixedParent) window.scrollBy({ top: el.getBoundingClientRect().top - 84, behavior });
    } else {
      el?.scrollIntoView({ block: "center", behavior });
    }
    const timer = window.setTimeout(measure, reduce ? 0 : 380);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step, measure]);

  useLayoutEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    if (card) setCardSize({ width: card.offsetWidth, height: card.offsetHeight });
    card?.focus({ preventScroll: true });
  }, [open, index]);

  const next = useCallback(() => (index < steps.length - 1 ? setIndex(index + 1) : close()), [index, steps.length, close]);
  const back = useCallback(() => setIndex((value) => Math.max(0, value - 1)), []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
      // Enter on the card itself advances; on a focused button the button handles it.
      else if (event.key === "ArrowRight" || (event.key === "Enter" && event.target === cardRef.current)) next();
      else if (event.key === "ArrowLeft") back();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, next, back, close]);

  if (!open || !step) return null;

  // Desktop: the card sits below the target if it fits, otherwise above, clamped to the viewport.
  // Phones use a bottom sheet (CSS) so the card never covers the highlighted control.
  const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  let cardStyle: React.CSSProperties | undefined;
  if (rect && vw > 640) {
    const gap = 14;
    const below = rect.top + rect.height + gap;
    const top = below + cardSize.height < vh - 12 ? below : Math.max(12, rect.top - gap - cardSize.height);
    const left = Math.min(Math.max(12, rect.left), vw - cardSize.width - 12);
    cardStyle = { top, left };
  }

  const last = index === steps.length - 1;
  return (
    <div className="tour-layer">
      <div
        className={`tour-spotlight ${rect ? "" : "is-centered"}`}
        style={rect ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : undefined}
        aria-hidden="true"
      />
      <div
        ref={cardRef}
        className={`tour-card ${rect ? "" : "is-centered"}`}
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        key={index}
      >
        <div className="tour-head">
          <span className="tour-count">
            {index + 1} / {steps.length}
          </span>
          <button className="icon-button tour-close" onClick={close} aria-label="Tutup panduan">
            <X size={17} />
          </button>
        </div>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-body">{step.body}</p>
        <div className="tour-progress" aria-hidden="true">
          {steps.map((_, i) => (
            <i key={i} className={i <= index ? "on" : ""} />
          ))}
        </div>
        <div className="tour-actions">
          {index === 0 ? (
            <button className="button button-ghost" onClick={close}>
              Lewati
            </button>
          ) : (
            <button className="button button-ghost" onClick={back}>
              <ArrowLeft size={16} aria-hidden="true" /> Kembali
            </button>
          )}
          <button className="button button-primary" onClick={next}>
            {last ? "Selesai" : "Lanjut"} {!last && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
