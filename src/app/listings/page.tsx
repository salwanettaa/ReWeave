"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Check, FileSpreadsheet, FileText, Package, Plus, Search, ShieldCheck, UploadCloud } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Badge, EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import { companies, matchListing, number, sampleListing, type Listing, type Requirement } from "@/lib/demo";
import { apiRequest, errorMessage, listingPayload } from "@/lib/client/workspace-api";

export default function ListingsPage() {
  const { state, company, addListing, updateListing, addDeal, dataMode, refresh } = useDemo();
  const apiMode = dataMode === "database";
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Listing | null>(null);
  const [discovery, setDiscovery] = useState<{ id: string; items: Array<{ requirement: Requirement; buyer: string; result: { score: number; dimensions: { material: number; quality: number; quantity: number; economic: number; logistics: number }; gaps: string[] } }>; error?: string } | null>(null);
  const selected = state.listings.find((item) => item.id === selectedId);
  const active = selected?.status === "ACTIVE";
  const selectedListingId = selected?.id;
  const selectedListingStatus = selected?.status;
  const selectedMaterial = selected?.material;
  const currentDiscovery = selected && discovery?.id === selected.id ? discovery : null;
  const matchingLoading = apiMode && active && !currentDiscovery;
  const matches = selected && active ? apiMode ? currentDiscovery?.items ?? [] : state.requirements.map((requirement) => ({ requirement, buyer: companies.find((companyItem) => companyItem.id === requirement.companyId)?.name ?? "Buyer", result: matchListing(selected, requirement) })).filter((item) => item.result.eligible).sort((a, b) => b.result.score - a.result.score) : [];

  useEffect(() => {
    if (!apiMode || !selectedListingId || selectedListingStatus !== "ACTIVE") return;
    let cancelled = false;
    void apiRequest<{ candidates: Array<{ requirementId: string; buyer: string; city: string; title: string; minQty: number; maxQty: number; score: number; breakdown: { material: number; quality: number; quantity: number; economic: number; logistics: number }; gaps: string[] }> }>(`/api/listings/${selectedListingId}/discover`, { method: "POST" })
      .then(({ candidates }) => {
        if (cancelled) return;
        setDiscovery({ id: selectedListingId, items: candidates.map((candidate) => ({
          requirement: { id: candidate.requirementId, companyId: companies.find((item) => item.name === candidate.buyer)?.id ?? "buyer-nusantara", title: candidate.title, material: selectedMaterial ?? "", composition: "Komposisi terdaftar", acceptedAlternatives: [], cottonMinPct: 0, cottonMaxPct: 100, minQty: candidate.minQty, maxQty: candidate.maxQty, condition: "Baik / minor sort", city: candidate.city, radius: 2000, maxPrice: 0, alternativePrice: 0, processing: 0, status: "ACTIVE" },
          buyer: candidate.buyer,
          result: { score: candidate.score, dimensions: candidate.breakdown, gaps: candidate.gaps },
        })) });
      })
      .catch((cause) => { if (!cancelled) setDiscovery({ id: selectedListingId, items: [], error: errorMessage(cause, "Matching gagal dijalankan.") }); });
    return () => { cancelled = true; };
  }, [apiMode, selectedListingId, selectedListingStatus, selectedMaterial]);

  async function loadSample(variant: "A" | "B") {
    const item = sampleListing(variant);
    if (apiMode) {
      try {
        const saved = await apiRequest<{ listing: { id: string } }>("/api/listings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(listingPayload(item, { fileName: `Sample-${variant}.csv`, fileType: "CSV" })) });
        if (!await refresh()) throw new Error("Listing tersimpan, tetapi workspace gagal dimuat ulang.");
        setSelectedId(saved.listing.id);
        setDraft({ ...item, id: saved.listing.id });
      } catch (cause) { setError(errorMessage(cause, "Sample gagal disimpan.")); }
      return;
    }
    addListing(item); setSelectedId(item.id); setDraft(item); setError("");
  }
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError("Ukuran file maksimal 5 MB.");
    if (!/\.(pdf|csv)$/i.test(file.name)) return setError("Gunakan file PDF atau CSV.");
    setLoading(true); setError("");
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch("/api/demo-parse", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Dokumen tidak dapat dibaca.");
      const item: Listing = { ...payload.listing, id: `LST-${state.listings.length + 1}`, source: `${file.name} · ekstraksi heuristik`, status: "NEEDS_REVIEW" };
      if (apiMode) {
        const saved = await apiRequest<{ listing: { id: string } }>("/api/listings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(listingPayload(item, { fileName: file.name, fileType: file.name.toLowerCase().endsWith(".pdf") ? "PDF" : "CSV" })) });
        if (!await refresh()) throw new Error("Listing tersimpan, tetapi workspace gagal dimuat ulang.");
        item.id = saved.listing.id;
      } else addListing(item);
      setSelectedId(item.id); setDraft(item);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Dokumen tidak dapat dibaca."); }
    finally { setLoading(false); if (fileRef.current) fileRef.current.value = ""; }
  }
  async function saveManual() {
    if (!draft?.title.trim() || !draft.material.trim() || !draft.city.trim() || draft.quantity <= 0) return setError("Lengkapi jenis, kuantitas, kondisi, dan kota asal.");
    if (apiMode) {
      try {
        if (selected) await apiRequest(`/api/listings/${selected.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(listingPayload(draft)) });
        else {
          const saved = await apiRequest<{ listing: { id: string } }>("/api/listings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(listingPayload(draft)) });
          setSelectedId(saved.listing.id);
          setDraft({ ...draft, id: saved.listing.id });
        }
        if (!await refresh()) throw new Error("Listing tersimpan, tetapi workspace gagal dimuat ulang.");
      } catch (cause) { setError(errorMessage(cause, "Listing gagal disimpan.")); return; }
    } else if (selected) { updateListing(draft); setSelectedId(draft.id); }
    else { addListing(draft); setSelectedId(draft.id); }
    setManual(false); setError("");
  }
  async function activate() {
    if (!draft || !draft.title.trim() || !draft.material.trim() || !draft.condition.trim() || !draft.city.trim() || draft.quantity <= 0) return setError("Isi semua field kritis sebelum aktivasi.");
    if (apiMode && selected) {
      try {
        await apiRequest(`/api/listings/${selected.id}/confirm`, { method: "POST" });
        await refresh();
        setDraft({ ...draft, status: "ACTIVE" }); setError("");
      } catch (cause) { setError(errorMessage(cause, "Listing gagal dikonfirmasi.")); }
      return;
    }
    const item: Listing = { ...draft, status: "ACTIVE" };
    updateListing(item); setDraft(item); setError("");
  }
  async function openDeal(requirementId: string) {
    if (apiMode && selected) {
      try {
        const result = await apiRequest<{ deal: { id: string } }>("/api/deals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ listingId: selected.id, requirementId }) });
        router.push(`/deals/${result.deal.id}`);
      } catch (cause) { setError(errorMessage(cause, "Deal room gagal dibuat.")); }
      return;
    }
    if (!selected) return;
    const existing = state.deals.find((item) => item.listingId === selected.id && item.requirementId === requirementId);
    if (existing) return router.push(`/deals/${existing.id}`);
    const id = `DEAL-${state.deals.length + 1}`;
    addDeal({ id, listingId: selected.id, requirementId, status: "MATCHED", termsVersion: 0, approvedProducer: false, approvedBuyer: false, entries: [] });
    router.push(`/deals/${id}`);
  }
  return <div className="page-stack"><div className="page-title-row"><div><span className="eyebrow">PRODUCER WORKSPACE</span><h1>Material sisa</h1><p>Ubah laporan surplus menjadi peluang pasokan yang tervalidasi.</p></div><Badge tone="green"><ShieldCheck size={13} /> Review manusia wajib</Badge></div>
    {company.role !== "producer" ? <EmptyState icon={<Package size={26} />} title="Ini adalah workspace Producer" description="Gunakan demo account switcher di kanan atas untuk memilih PT Tekstil Maju Jaya." /> : <><div className="upload-layout"><section className="panel upload-panel"><SectionHeading kicker="MATERIAL INTAKE" title="Tambahkan material" description="Unggah laporan atau mulai dari contoh data sintetis." /><input ref={fileRef} type="file" accept=".pdf,.csv,application/pdf,text/csv" hidden onChange={(event) => upload(event.target.files?.[0])} /><button className="dropzone" onClick={() => fileRef.current?.click()} disabled={loading}><span><UploadCloud size={29} /></span><strong>{loading ? "Membaca dokumen..." : "Klik untuk unggah laporan"}</strong><small>PDF atau CSV · maksimal 5 MB</small></button><div className="sample-heading"><span>COBA DENGAN DATA DEMO</span><i /></div><div className="sample-grid"><button onClick={() => loadSample("A")}><span className="sample-icon green"><FileSpreadsheet size={19} /></span><span><strong>Sample A · Potensi cocok</strong><small>Katun-polyester · 500 kg · Cimahi</small></span><ArrowUpRight size={16} /></button><button onClick={() => loadSample("B")}><span className="sample-icon purple"><FileText size={19} /></span><span><strong>Sample B · Kualitas rendah</strong><small>Grade C · perlu inspeksi</small></span><ArrowUpRight size={16} /></button></div><button className="manual-link" onClick={() => { setManual(!manual); setSelectedId(null); setDraft({ id: `LST-${state.listings.length + 1}`, title: "", material: "Katun-Polyester", composition: "Katun 60% / Polyester 40%", quantity: 500, condition: "Baik / minor sort", city: "Cimahi", askingPrice: 5800, status: "NEEDS_REVIEW", source: "Input manual · data sintetis", confidence: 100, contamination: "Belum diuji" }); }}><Plus size={16} /> Input manual sebagai alternatif</button></section><section className="panel review-panel"><SectionHeading kicker="HUMAN CHECKPOINT 01" title={selected ? selected.status === "ACTIVE" ? "Material telah aktif" : "Verifikasi ekstraksi" : manual ? "Input material manual" : "Menunggu material"} description={selected || manual ? "Periksa field kritis sebelum material dipakai untuk matching." : "Hasil ekstraksi akan muncul setelah Anda menambahkan material."} />{(selected || manual) && draft ? <><div className="review-confidence"><span><ShieldCheck size={16} /> {draft.source}</span><Badge tone={draft.confidence >= 90 ? "green" : "amber"}>{draft.confidence}% confidence</Badge></div>{draft.fieldConfidence && <div className="field-confidence-grid">{([['material','Jenis kain'],['composition','Komposisi'],['quantity','Kuantitas'],['condition','Kondisi'],['city','Kota asal'],['askingPrice','Harga awal']] as const).map(([key, label]) => <span key={key}><small>{label}</small><strong className={(draft.fieldConfidence?.[key] ?? 0) < 80 ? "low" : ""}>{draft.fieldConfidence?.[key] ?? 0}%</strong></span>)}</div>}<div className="review-fields"><label>Nama material <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} disabled={active} /></label><label>Jenis kain <input value={draft.material} onChange={(event) => setDraft({ ...draft, material: event.target.value })} disabled={active} /></label><label>Komposisi <input value={draft.composition} onChange={(event) => setDraft({ ...draft, composition: event.target.value })} disabled={active} /></label><label>Kuantitas (kg) <input type="number" min="1" value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: Number(event.target.value) })} disabled={active} /></label><label>Kondisi <select value={draft.condition} onChange={(event) => setDraft({ ...draft, condition: event.target.value })} disabled={active}><option>Baik / minor sort</option><option>Grade A</option><option>Grade C</option></select></label><label>Kota asal <input value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} disabled={active} /></label><label>Harga awal privat (Rp/kg) <input type="number" min="1" value={draft.askingPrice} onChange={(event) => setDraft({ ...draft, askingPrice: Number(event.target.value) })} disabled={active} /></label><label>Kontaminasi <input value={draft.contamination} onChange={(event) => setDraft({ ...draft, contamination: event.target.value })} disabled={active} /></label></div>{error && <p className="form-error">{error}</p>}{!active && <div className="review-actions">{manual && <button className="button button-ghost" onClick={saveManual}>Simpan draft</button>}<button className="button button-primary" onClick={() => { if (manual) { saveManual(); } else activate(); }}>{manual ? "Simpan untuk review" : "Konfirmasi & aktifkan"} <Check size={16} /></button></div>}{active && <div className="active-note"><Check size={16} /> Listing aktif. Matching dapat dijalankan.</div>}</> : <div className="review-placeholder"><FileText size={31} /><p>Pilih sample atau unggah laporan untuk meninjau detail material.</p></div>}{error && !draft && <p className="form-error">{error}</p>}</section></div>
    <div className="listing-match-layout"><section className="panel"><SectionHeading kicker="INVENTORY" title="Listing saya" description="Hanya listing aktif yang dapat dicocokkan." />{state.listings.length === 0 ? <EmptyState icon={<Package size={24} />} title="Belum ada listing" description="Tambahkan material dari laporan atau sample di atas." /> : <div className="listing-list">{state.listings.map((item) => <button className={`listing-row ${selectedId === item.id ? "selected" : ""}`} key={item.id} onClick={() => { setSelectedId(item.id); setDraft(item); setManual(false); }}><span className="listing-icon"><Package size={19} /></span><span><strong>{item.title}</strong><small>{number(item.quantity)} kg · {item.city}</small></span><StatusBadge status={item.status} /><ArrowRight size={16} /></button>)}</div>}</section><section className="panel"><SectionHeading kicker="OPPORTUNITY DISCOVERY" title="Kandidat Buyer" description={active ? "Skor dihitung dari requirement dan tarif yang tersimpan." : "Aktifkan listing untuk menampilkan kandidat."} />{!active ? <div className="match-placeholder"><Search size={27} /><p>Matching terkunci sampai data material dikonfirmasi manusia.</p></div> : matchingLoading ? <div className="match-placeholder"><Search size={25} /><p>Mencari kandidat lewat matching API…</p></div> : currentDiscovery?.error ? <p className="form-error" role="alert">{currentDiscovery.error}</p> : matches.length === 0 ? <EmptyState icon={<Search size={24} />} title="Tidak ada kandidat yang lolos" description="Periksa jenis material, volume, radius, atau kualitas. Listing Grade C mungkin memerlukan pembeli dengan toleransi berbeda." /> : <div className="buyer-match-list">{matches.map(({ requirement, result, buyer }) => <div className="buyer-match" key={requirement.id}><span className="match-score">{result.score}<small>/100</small></span><div><strong>{buyer}</strong><small>{requirement.title} · {requirement.city}</small><div className="mini-score"><i style={{ width: `${result.score}%` }} /></div><span className="match-reasons">Material {result.dimensions.material}/30 · Kualitas {result.dimensions.quality}/25 · Volume {result.dimensions.quantity}/15 · Ekonomi {result.dimensions.economic}/20 · Logistik {result.dimensions.logistics}/10</span></div><button className="button button-outline" onClick={() => openDeal(requirement.id)}>Buka <ArrowUpRight size={15} /></button></div>)}</div>}</section></div></>}
  </div>;
}
