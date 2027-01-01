"use client";

import Link from "next/link";
import { Check, LockKeyhole, Calculator, Users, Leaf, Scissors, Sofa } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { WeaveMotif } from "@/components/weave-motif";
import { useDemo } from "@/components/demo-provider";

const stages = [
  { title: "Matching", body: "Listing yang sudah diperiksa manusia dicocokkan dengan kebutuhan pabrik lewat lima aspek: material, kualitas, volume, ekonomi, dan logistik." },
  { title: "Negosiasi agen", body: "Agen Producer dan agen Buyer bertukar tawaran. Setiap tawaran dicek server terhadap batas harga privat sebelum dikirim." },
  { title: "Review biaya", body: "Material, ongkir antarkota, dan biaya sortir dijumlahkan jadi biaya sampai pabrik, lalu dibandingkan dengan supplier biasa." },
  { title: "Persetujuan dua pihak", body: "Deal berlaku hanya jika kedua perusahaan menyetujui versi syarat yang sama. Mengubah harga membatalkan persetujuan lama." },
];

const guards = [
  { icon: LockKeyhole, title: "Batas harga tetap rahasia", body: "Harga minimum Producer dan budget maksimum Buyer hanya dibaca server. Agen lawan tidak pernah melihatnya." },
  { icon: Calculator, title: "Angka dari server, bukan model", body: "Biaya material, ongkir, sortir, dan penghematan dihitung fungsi deterministik dari tabel tarif." },
  { icon: Users, title: "Manusia memutuskan dua kali", body: "Producer memeriksa hasil ekstraksi laporan, lalu kedua perusahaan menyetujui syarat akhir." },
  { icon: Leaf, title: "Tidak ada klaim emisi", body: "Dampak CO₂ baru ditampilkan setelah faktor emisi dan metodenya terverifikasi." },
];

export default function WelcomePage() {
  const { authenticated } = useDemo();
  const primary = authenticated ? { href: "/", label: "Buka workspace" } : { href: "/login", label: "Masuk ke demo" };

  return (
    <div className="landing">
      <header className="landing-nav">
        <Link href="/welcome" className="landing-logo" aria-label="ReWeave">
          <BrandMark size={34} />
          <span>
            re<span className="brand-accent-light">weave</span>
          </span>
        </Link>
        <nav aria-label="Bagian halaman">
          <a href="#cara-kerja">Cara kerja</a>
          <a href="#batasan">Batasan</a>
          <Link href={primary.href} className="button button-white landing-nav-cta">
            {authenticated ? "Workspace" : "Masuk"}
          </Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <h1>
            <span className="rise" style={{ animationDelay: "60ms" }}>Sisa produksi satu pabrik,</span>{" "}
            <span className="rise" style={{ animationDelay: "180ms" }}>
              <em>bahan baku</em> pabrik lain.
            </span>
          </h1>
          <p className="rise" style={{ animationDelay: "300ms" }}>
            ReWeave mempertemukan kain sisa pabrik tekstil dengan produsen furnitur dan upholstery yang membutuhkannya. Dua agen menegosiasikan harga, server menghitung biaya sampai pabrik, dan kedua perusahaan yang memutuskan.
          </p>
          <div className="landing-actions rise" style={{ animationDelay: "420ms" }}>
            <Link href={primary.href} className="button button-lime">
              {primary.label}
            </Link>
            <a href="#cara-kerja" className="button landing-ghost">
              Lihat cara kerjanya
            </a>
          </div>
        </div>

        {/* A still of the real deal room, so the first thing a visitor sees is the product, not a promise. */}
        <figure className="landing-deal rise" style={{ animationDelay: "380ms" }} aria-label="Contoh deal room">
          <figcaption>
            <span>Contoh deal room</span>
            <strong>Potongan kain katun-polyester · 500 kg</strong>
            <small>Cimahi ke Bandung</small>
          </figcaption>
          <ol className="landing-feed">
            <li className="from-producer" style={{ animationDelay: "700ms" }}>
              <b>Agen Producer</b>
              <span>Penawaran awal dengan syarat inspeksi kualitas.</span>
              <code>Rp5.800/kg</code>
            </li>
            <li className="from-buyer" style={{ animationDelay: "1000ms" }}>
              <b>Agen Buyer</b>
              <span>Harga balik setelah ongkir Rp125.000 dan sortir Rp175.000.</span>
              <code>Rp5.200/kg</code>
            </li>
            <li className="from-producer" style={{ animationDelay: "1300ms" }}>
              <b>Agen Producer</b>
              <span>Menerima. Draft syarat siap ditinjau.</span>
              <code>Rp5.200/kg</code>
            </li>
          </ol>
          <div className="landing-approvals" style={{ animationDelay: "1600ms" }}>
            <span><Check size={14} strokeWidth={3} aria-hidden="true" /> PT Tekstil Maju Jaya</span>
            <span><Check size={14} strokeWidth={3} aria-hidden="true" /> CV Furnitur Nusantara</span>
          </div>
        </figure>
        <WeaveMotif className="landing-weave" cols={10} rows={7} />
      </section>

      <section className="landing-problem" aria-labelledby="masalah">
        <h2 id="masalah">Dua pabrik yang jarang bertemu</h2>
        <div className="landing-sides">
          <article>
            <span className="landing-side-icon"><Scissors size={22} aria-hidden="true" /></span>
            <h3>Pabrik tekstil</h3>
            <p>Potongan kain sisa produksi menumpuk di gudang, lalu dibuang atau dilepas murah karena tidak tahu siapa yang butuh.</p>
          </article>
          <span className="landing-thread" aria-hidden="true" />
          <article>
            <span className="landing-side-icon green"><Sofa size={22} aria-hidden="true" /></span>
            <h3>Produsen furnitur</h3>
            <p>Membeli kain baru untuk pelapis, isian, dan lapisan, padahal spesifikasi kain sisa sering sudah cukup untuk kebutuhan itu.</p>
          </article>
        </div>
      </section>

      <section className="landing-stages" id="cara-kerja" aria-labelledby="cara-kerja-title">
        <h2 id="cara-kerja-title">Empat tahap sebuah deal</h2>
        <ol>
          {stages.map((stage, index) => (
            <li key={stage.title}>
              <span className="landing-stage-num">{String(index + 1).padStart(2, "0")}</span>
              <h3>{stage.title}</h3>
              <p>{stage.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-guards" id="batasan" aria-labelledby="batasan-title">
        <div className="landing-guards-head">
          <h2 id="batasan-title">Yang tidak kami serahkan ke AI</h2>
          <p>Agen membantu bernegosiasi. Angka, rahasia, dan keputusan akhir tetap dipegang server dan manusia.</p>
        </div>
        <div className="landing-guard-list">
          {guards.map(({ icon: Icon, title, body }) => (
            <article key={title}>
              <Icon size={20} aria-hidden="true" />
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <WeaveMotif className="landing-cta-weave" cols={6} rows={4} />
        <h2>Coba alur lengkapnya</h2>
        <p>Masuk sebagai Producer untuk mengunggah contoh laporan, lalu sebagai Buyer untuk menyetujui deal yang sama.</p>
        <Link href={primary.href} className="button button-lime">
          {primary.label}
        </Link>
      </section>

      <footer className="landing-footer">
        <span>© 2027 ReWeave · Tech League 2026, GDG on Campus IPB University</span>
        <span>Nama perusahaan dan transaksi dalam demo ini fiktif.</span>
      </footer>
    </div>
  );
}
