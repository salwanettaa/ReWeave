"use client";

import Link from "next/link";
import { ArrowUpRight, Handshake, MapPin, Package, Sparkles } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import { companies, number } from "@/lib/demo";

export default function DealsPage() {
  const { state } = useDemo();
  return <div className="page-stack"><div className="page-title-row"><div><span className="eyebrow">COLLABORATION HUB</span><h1>Deal Room</h1><p>Negosiasi dua agen, kalkulasi ekonomi, dan approval kedua perusahaan.</p></div><span className="header-decoration"><Handshake size={23} /></span></div><div className="deal-summary"><span><Sparkles size={18} /> {state.deals.filter((deal) => deal.status === "PENDING_APPROVAL").length} menunggu persetujuan</span><span>{state.deals.filter((deal) => deal.status === "EXECUTED").length} deal disepakati</span><span>{state.deals.length} total room</span></div><section className="panel"><SectionHeading kicker="DEAL PIPELINE" title="Semua deal room" description="Pilih room untuk melihat riwayat negosiasi dan syarat terbaru." />{state.deals.length === 0 ? <EmptyState icon={<Handshake size={26} />} title="Belum ada deal room" description="Buat satu melalui kandidat pasokan di halaman kebutuhan atau kandidat Buyer di halaman material sisa." action={<Link href="/requirements" className="button button-primary">Cari pasokan <ArrowUpRight size={16} /></Link>} /> : <div className="deal-list">{state.deals.map((deal) => { const listing = state.listings.find((item) => item.id === deal.listingId); const requirement = state.requirements.find((item) => item.id === deal.requirementId); const buyer = companies.find((item) => item.id === requirement?.companyId); return <Link key={deal.id} href={`/deals/${deal.id}`} className="deal-list-row"><span className="deal-list-icon"><Package size={20} /></span><span className="deal-list-info"><strong>{listing?.title ?? "Material"}</strong><small>{buyer?.name} ↔ PT Tekstil Maju Jaya</small><em><MapPin size={13} /> {listing?.city} → {requirement?.city} · {number(listing?.quantity ?? 0)} kg</em></span><StatusBadge status={deal.status} /><ArrowUpRight size={18} /></Link>; })}</div>}</section></div>;
}
