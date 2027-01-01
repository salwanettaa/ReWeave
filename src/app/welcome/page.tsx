"use client";

import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { useDemo } from "@/components/demo-provider";
import { LoomCanvas } from "@/components/landing/loom-canvas";
import { DealStory } from "@/components/landing/deal-story";
import { PriceTrack } from "@/components/landing/price-track";

export default function WelcomePage() {
  const { authenticated } = useDemo();
  const primary = authenticated ? { href: "/", label: "Buka workspace" } : { href: "/login", label: "Masuk ke demo" };

  return (
    <div className="lp">
      <header className="lp-nav">
        <Link href="/welcome" className="lp-logo" aria-label="ReWeave">
          <BrandMark size={32} />
          <span>
            re<span className="brand-accent-light">weave</span>
          </span>
        </Link>
        <Link href={primary.href} className="lp-nav-cta">
          {authenticated ? "Workspace" : "Masuk"}
        </Link>
      </header>

      <section className="lp-hero">
        <LoomCanvas className="lp-loom" />
        <div className="lp-hero-shade" aria-hidden="true" />
        <div className="lp-hero-copy">
          <h1>
            <span className="rise" style={{ animationDelay: "80ms" }}>Sisa produksi</span>
            <span className="rise" style={{ animationDelay: "200ms" }}>satu pabrik,</span>
            <span className="rise lime" style={{ animationDelay: "320ms" }}>bahan baku</span>
            <span className="rise" style={{ animationDelay: "440ms" }}>pabrik lain.</span>
          </h1>
          <p className="rise" style={{ animationDelay: "560ms" }}>
            ReWeave menenun ulang rantai pasok tekstil: kain sisa dari satu pabrik ditawarkan ke pabrik furnitur yang butuh, dua agen menegosiasikan harganya, dan kedua perusahaan yang memutuskan.
          </p>
          <div className="lp-actions rise" style={{ animationDelay: "680ms" }}>
            <Link href={primary.href} className="lp-btn lime">
              {primary.label}
            </Link>
            <a href="#deal" className="lp-btn line">
              Ikuti satu deal
            </a>
          </div>
        </div>
        <p className="lp-loom-hint" aria-hidden="true">Gerakkan kursor di atas kain</p>
      </section>

      <div id="deal">
        <DealStory />
      </div>

      <section className="lp-secret" aria-labelledby="secret-title">
        <div className="lp-secret-head">
          <h2 id="secret-title">
            Harga yang tidak pernah <em>menyeberang</em>.
          </h2>
          <p>
            Setiap pihak punya batas yang tidak boleh diketahui lawan. Agen hanya melihat tawaran publik. Server yang memegang batasnya, dan menolak tawaran yang melewatinya.
          </p>
        </div>
        <PriceTrack />
        <ul className="lp-rules">
          <li>
            <b>Angka dari server.</b> Material, ongkir, sortir, dan penghematan dihitung fungsi deterministik, bukan ditebak model AI.
          </li>
          <li>
            <b>Manusia memutuskan dua kali.</b> Producer memeriksa hasil baca laporan, lalu kedua perusahaan menyetujui syarat akhir.
          </li>
          <li>
            <b>Tanpa klaim emisi.</b> Dampak CO₂ baru ditampilkan setelah faktor emisinya terverifikasi.
          </li>
        </ul>
      </section>

      <section className="lp-finale">
        <p className="lp-wordmark" aria-hidden="true">reweave</p>
        <h2>Coba alurnya dari dua sisi.</h2>
        <p>Masuk sebagai Producer untuk mengunggah contoh laporan, lalu sebagai Buyer untuk menyetujui deal yang sama.</p>
        <Link href={primary.href} className="lp-btn lime">
          {primary.label}
        </Link>
        <footer>
          <span>© 2027 ReWeave · Tech League 2026, GDG on Campus IPB University</span>
          <span>Nama perusahaan dan transaksi dalam demo ini fiktif.</span>
        </footer>
      </section>
    </div>
  );
}
