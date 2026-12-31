"use client";

import Link from "next/link";
import { ChevronRight, Handshake, MapPin, Package } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import { companies, number } from "@/lib/demo";

export default function DealsPage() {
  const { state, company } = useDemo();
  const pending = state.deals.filter((deal) => deal.status === "PENDING_APPROVAL").length;
  const executed = state.deals.filter((deal) => deal.status === "EXECUTED").length;
  return <div className="page-stack">
    <div className="page-title-row"><div><h1>Deal Room</h1><p>Negosiasi dua agen, perhitungan biaya, dan persetujuan kedua perusahaan.</p></div></div>
    <div className="deal-summary"><span><strong>{pending}</strong> menunggu persetujuan</span><span><strong>{executed}</strong> disepakati</span><span><strong>{state.deals.length}</strong> total room</span></div>
    <section className="panel">
      <SectionHeading title="Semua deal room" description="Pilih room untuk melihat riwayat negosiasi dan syarat terbaru." />
      {state.deals.length === 0
        ? <EmptyState icon={<Handshake size={26} />} title="Belum ada deal room" description={company.role === "buyer" ? "Deal room dibuat dari kandidat pasokan di halaman Kebutuhan Material." : "Deal room dibuat dari kandidat Buyer di halaman Material Sisa."} action={<Link href={company.role === "buyer" ? "/requirements" : "/listings"} className="button button-primary">{company.role === "buyer" ? "Cari pasokan" : "Lihat material sisa"}</Link>} />
        : <div className="deal-list">{state.deals.map((deal) => {
          const listing = state.listings.find((item) => item.id === deal.listingId);
          const requirement = state.requirements.find((item) => item.id === deal.requirementId);
          const buyer = companies.find((item) => item.id === requirement?.companyId);
          return <Link key={deal.id} href={`/deals/${deal.id}`} className="deal-list-row"><span className="deal-list-icon"><Package size={20} /></span><span className="deal-list-info"><strong>{listing?.title ?? "Material"}</strong><small>{buyer?.name} dan PT Tekstil Maju Jaya</small><em><MapPin size={13} aria-hidden="true" /> {listing?.city} ke {requirement?.city} · {number(listing?.quantity ?? 0)} kg</em></span><StatusBadge status={deal.status} /><ChevronRight size={18} aria-hidden="true" /></Link>;
        })}</div>}
    </section>
  </div>;
}
