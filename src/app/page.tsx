"use client";

import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined, Check, ChevronRight, CircleDollarSign, FileText, Handshake, Leaf, PackageCheck } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Badge, EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import { WeaveMotif } from "@/components/weave-motif";
import { companies, economics, number, rupiah } from "@/lib/demo";

export default function HomePage() {
  const { state, company, dataMode } = useDemo();
  const buyer = company.role === "buyer";
  const completed = state.deals.filter((deal) => deal.status === "EXECUTED").map((deal) => {
    if (deal.economic) return { quantity: deal.economic.quantity, material: deal.economic.material, savings: deal.economic.savings ?? 0, producerNetBenefit: deal.economic.producerNetBenefit ?? 0 };
    const listing = state.listings.find((item) => item.id === deal.listingId);
    const requirement = state.requirements.find((item) => item.id === deal.requirementId);
    if (!listing || !requirement || !deal.agreedPrice) return null;
    const result = economics(listing, requirement, deal.agreedPrice);
    return { quantity: result.quantity, material: result.material, savings: result.savings, producerNetBenefit: result.material };
  }).filter((item) => item !== null);
  const diverted = completed.reduce((sum, item) => sum + item.quantity, 0);
  const economicMetric = completed.reduce((sum, item) => sum + (buyer ? item.savings : item.producerNetBenefit), 0);
  const revenue = completed.reduce((sum, item) => sum + item.material, 0);
  const activeRequirements = state.requirements.filter((item) => item.status === "ACTIVE").length;
  const activeListings = state.listings.filter((item) => item.status === "ACTIVE").length;
  const pendingApproval = state.deals.filter((deal) => deal.status === "PENDING_APPROVAL").length;
  const running = state.deals.filter((deal) => !["EXECUTED", "FAILED", "REJECTED"].includes(deal.status)).length;
  // Onboarding checklist: every tick is derived from real workspace data, never from clicks on the list itself.
  const mineReqs = state.requirements.filter((item) => item.companyId === company.id);
  const firstDeal = state.deals[0];
  const negotiated = state.deals.find((deal) => deal.entries.length > 0);
  const approvedMine = state.deals.some((deal) => (buyer ? deal.approvedBuyer : deal.approvedProducer) || deal.status === "EXECUTED");
  const dealHref = (deal?: { id: string }) => (deal ? `/deals/${deal.id}` : "/deals");
  const steps = [
    ...(buyer
      ? [{ label: "Tulis kebutuhan material", hint: "Spesifikasi, volume, kota, dan budget privat.", cta: "Buat", href: "/requirements", done: mineReqs.length > 0 }]
      : [
          { label: "Unggah laporan sisa produksi", hint: "PDF atau CSV, atau pakai contoh laporan.", cta: "Unggah", href: "/listings", done: state.listings.length > 0 },
          { label: "Konfirmasi hasil ekstraksi", hint: "Periksa tiap field sebelum material ditawarkan.", cta: "Periksa", href: "/listings", done: activeListings > 0 },
        ]),
    { label: "Buka deal room dari kandidat", hint: buyer ? "Pilih pasokan dengan skor tertinggi." : "Pilih Buyer dengan skor tertinggi.", cta: "Cari", href: buyer ? "/requirements" : "/listings", done: state.deals.length > 0 },
    { label: "Jalankan negosiasi agen", hint: "Dua agen bertukar maksimal 3 putaran tawaran.", cta: "Jalankan", href: dealHref(firstDeal), done: !!negotiated },
    { label: "Setujui syarat", hint: "Tinjau biaya, centang pernyataan, lalu setujui.", cta: "Tinjau", href: dealHref(negotiated ?? firstDeal), done: approvedMine },
    { label: "Deal selesai", hint: "Menunggu pihak lain menyetujui versi syarat yang sama.", cta: "Lihat", href: dealHref(negotiated ?? firstDeal), done: state.deals.some((deal) => deal.status === "EXECUTED") },
  ];
  const done = steps.filter((step) => step.done).length;
  const nextIndex = steps.findIndex((step) => !step.done);

  return <div className="page-stack">
    <section className="dashboard-hero">
      <div className="hero-copy">
        <p className="hero-role">{buyer ? "Buyer" : "Producer"} · {company.city}</p>
        <h1>{company.name}</h1>
        <p>{buyer
          ? "Cari material sisa yang lolos spesifikasi produksi, lalu bandingkan biaya sampai pabrik dengan supplier biasa sebelum Anda menyetujui."
          : "Unggah laporan sisa produksi, periksa hasil ekstraksi, lalu tawarkan material ke Buyer yang cocok."}</p>
        <Link href={buyer ? "/requirements" : "/listings"} className="button button-white" data-tour="primary-cta">
          {buyer ? "Cari pasokan material" : "Unggah laporan material sisa"}
        </Link>
      </div>
      <WeaveMotif className="hero-weave" cols={8} rows={6} />
      <Link href="/deals" className="hero-next" data-tour="next-action">
        {pendingApproval > 0
          ? <><strong>{pendingApproval}</strong><span>deal menunggu persetujuan</span></>
          : <><strong>{running}</strong><span>deal room berjalan</span></>}
        <em>Buka deal room <ChevronRight size={15} aria-hidden="true" /></em>
      </Link>
    </section>

    <div className="welcome-row">
      <div><h2>Ringkasan workspace</h2><p>{dataMode === "database" ? "Angka terbaru dari deal yang tercatat di workspace Anda." : "Angka dari data yang tersimpan di browser ini."}</p></div>
    </div>
    <div className="stats-grid" data-tour="stats">
      <div className="stat-card"><span className="stat-icon stat-purple"><FileText size={20} /></span><span className="stat-label">Kebutuhan aktif</span><strong>{number(activeRequirements)} <small>profil</small></strong><div className="stat-bottom"><Badge tone="purple">Input perusahaan</Badge></div></div>
      <div className="stat-card"><span className="stat-icon stat-green"><PackageCheck size={20} /></span><span className="stat-label">Material terdaftar</span><strong>{number(activeListings)} <small>listing</small></strong><div className="stat-bottom"><Badge tone="green">Dikonfirmasi manusia</Badge></div></div>
      <div className="stat-card"><span className="stat-icon stat-green"><Leaf size={20} /></span><span className="stat-label">Material dialihkan</span><strong>{number(diverted)} <small>kg</small></strong><div className="stat-bottom"><Badge tone="green">Deal disetujui</Badge></div></div>
      <div className="stat-card"><span className="stat-icon stat-purple"><CircleDollarSign size={20} /></span><span className="stat-label">{buyer ? "Estimasi hemat Buyer" : "Manfaat material Producer"}</span><strong className="money-stat">{rupiah(economicMetric)}</strong><div className="stat-bottom"><Badge tone="purple">Estimasi sistem</Badge></div></div>
    </div>

    <div className="dashboard-grid">
      <section className="panel activity-panel">
        <SectionHeading title="Aktivitas terbaru" description="Deal room muncul di sini begitu kandidat dibuka." action={<Link href="/deals" className="text-link">Semua deal</Link>} />
        {state.deals.length === 0
          ? <EmptyState icon={<Handshake size={26} />} title="Belum ada deal room" description={buyer ? "Buat kebutuhan material, lalu buka deal room dari kandidat pasokan yang cocok." : "Unggah laporan material sisa, lalu buka deal room dari kandidat Buyer yang cocok."} action={<Link href={buyer ? "/requirements" : "/listings"} className="button button-primary">{buyer ? "Buat kebutuhan" : "Unggah laporan"} <ArrowRight size={16} /></Link>} />
          : <div className="activity-list">{state.deals.slice(0, 4).map((deal) => {
            const req = state.requirements.find((item) => item.id === deal.requirementId);
            const listing = state.listings.find((item) => item.id === deal.listingId);
            return <Link href={`/deals/${deal.id}`} className="activity-row" key={deal.id}><span className="activity-avatar"><Handshake size={18} /></span><span className="activity-name"><strong>{listing?.title ?? "Material"}</strong><small>{companies.find((item) => item.id === req?.companyId)?.name} · {number(listing?.quantity ?? 0)} kg</small></span><StatusBadge status={deal.status} /><ChevronRight size={17} aria-hidden="true" /></Link>;
          })}</div>}
      </section>
      <section className="panel quick-panel" data-tour="checklist">
        <SectionHeading title="Langkah berikutnya" description={`${done} dari ${steps.length} langkah selesai`} />
        <div className="checklist-bar" aria-hidden="true"><i style={{ width: `${(done / steps.length) * 100}%` }} /></div>
        <ol className="checklist">
          {steps.map((step, index) => {
            const status = step.done ? "done" : index === nextIndex ? "next" : "todo";
            return <li key={step.label} className={status}>
              <span className="checklist-mark" aria-hidden="true">{step.done ? <Check size={14} strokeWidth={3} /> : index + 1}</span>
              <span className="checklist-copy"><strong>{step.label}</strong>{status === "next" && <small>{step.hint}</small>}</span>
              {status === "next" && <Link href={step.href} className="button button-primary checklist-go">{step.cta}</Link>}
              <span className="sr-only">{step.done ? "selesai" : "belum"}</span>
            </li>;
          })}
        </ol>
        {nextIndex === -1 && <p className="checklist-done">Semua langkah selesai. Ulangi dengan material atau kebutuhan baru kapan saja.</p>}
      </section>
    </div>

    <div className="bottom-grid">
      <div className="insight-card"><span className="insight-icon"><ChartNoAxesCombined size={20} /></span><div><h3>{rupiah(revenue)} <small>nilai material disepakati</small></h3><p>Hanya dari deal yang disetujui kedua pihak. Ini nilai kesepakatan, bukan bukti pembayaran.</p></div></div>
      <div className="impact-card"><span className="insight-icon"><Leaf size={20} /></span><div><h3>Emisi CO₂ belum dihitung</h3><p>Faktor emisi dan metode yang terverifikasi belum tersedia, jadi angka emisi tidak ditampilkan.</p></div></div>
    </div>
  </div>;
}
