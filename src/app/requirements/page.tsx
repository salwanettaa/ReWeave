"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, LockKeyhole, MapPin, Package, PauseCircle, Pencil, PlayCircle, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Badge, EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import { matchListing, number, rupiah, type Requirement } from "@/lib/demo";

type RequirementForm = Pick<Requirement, "title" | "material" | "composition" | "acceptedAlternatives" | "cottonMinPct" | "cottonMaxPct" | "minQty" | "maxQty" | "condition" | "city" | "radius" | "maxPrice" | "alternativePrice" | "processing">;

function emptyForm(city: string): RequirementForm {
  return { title: "", material: "Katun-Polyester", composition: "Katun 60% / Polyester 40%", acceptedAlternatives: [], cottonMinPct: 50, cottonMaxPct: 70, minQty: 300, maxQty: 800, condition: "Baik / minor sort", city, radius: 120, maxPrice: 6500, alternativePrice: 8000, processing: 350 };
}

export default function RequirementsPage() {
  const { state, company, addRequirement, updateRequirement, addDeal } = useDemo();
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<RequirementForm>(() => emptyForm(company.city));
  const [formError, setFormError] = useState("");
  const mine = state.requirements.filter((item) => item.companyId === company.id);
  const selected = mine.find((item) => item.id === selectedId);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm(company.city));
    setFormError("");
    setShowForm(true);
  }

  function openEdit(item: Requirement) {
    setEditingId(item.id);
    setForm({ title: item.title, material: item.material, composition: item.composition, acceptedAlternatives: item.acceptedAlternatives ?? [], cottonMinPct: item.cottonMinPct ?? 0, cottonMaxPct: item.cottonMaxPct ?? 100, minQty: item.minQty, maxQty: item.maxQty, condition: item.condition, city: item.city, radius: item.radius, maxPrice: item.maxPrice, alternativePrice: item.alternativePrice, processing: item.processing });
    setFormError("");
    setShowForm(true);
  }

  function save() {
    if (!form.title.trim() || !form.material.trim() || !form.composition.trim() || !form.condition.trim() || !form.city.trim()) {
      setFormError("Lengkapi semua spesifikasi dan lokasi.");
      return;
    }
    if (form.minQty <= 0 || form.maxQty < form.minQty || form.radius <= 0 || form.maxPrice <= 0 || form.alternativePrice <= 0 || form.processing < 0) {
      setFormError("Periksa volume, radius, budget, dan biaya yang dimasukkan.");
      return;
    }
    if (form.cottonMinPct === undefined || form.cottonMaxPct === undefined || form.cottonMinPct < 0 || form.cottonMaxPct > 100 || form.cottonMinPct > form.cottonMaxPct) {
      setFormError("Rentang persentase katun harus berada di antara 0–100%.");
      return;
    }
    if (editingId) {
      const original = mine.find((item) => item.id === editingId);
      if (!original) return;
      updateRequirement({ ...original, ...form });
      setSelectedId(original.id);
    } else {
      const item: Requirement = { ...form, id: `REQ-${state.requirements.length + 1}`, companyId: company.id, status: "ACTIVE" };
      addRequirement(item);
      setSelectedId(item.id);
    }
    setShowForm(false);
  }

  function toggleStatus(item: Requirement) {
    updateRequirement({ ...item, status: item.status === "ACTIVE" ? "PAUSED" : "ACTIVE" });
  }

  function openDeal(listingId: string, requirementId: string) {
    const requirement = mine.find((item) => item.id === requirementId);
    const listing = state.listings.find((item) => item.id === listingId);
    if (!requirement || !listing || !matchListing(listing, requirement).eligible) return;
    const existing = state.deals.find((item) => item.listingId === listingId && item.requirementId === requirementId);
    if (existing) return router.push(`/deals/${existing.id}`);
    const id = `DEAL-${state.deals.length + 1}`;
    addDeal({ id, listingId, requirementId, status: "MATCHED", termsVersion: 0, approvedProducer: false, approvedBuyer: false, entries: [] });
    router.push(`/deals/${id}`);
  }

  const candidates = selected?.status === "ACTIVE" ? state.listings.filter((listing) => matchListing(listing, selected).eligible) : [];

  return <div className="page-stack">
    <div className="page-title-row">
      <div><span className="eyebrow">BUYER WORKSPACE</span><h1>Kebutuhan material</h1><p>Definisikan spesifikasi produksi. Sistem akan menemukan material sisa yang sesuai.</p></div>
      {company.role === "buyer" && <button className="button button-primary" onClick={openCreate}><Plus size={17} /> Tambah kebutuhan</button>}
    </div>
    <div className="notice-strip"><span className="notice-icon"><LockKeyhole size={17} /></span><div><strong>Budget Anda tetap privat</strong><p>Batas harga maksimum hanya digunakan untuk evaluasi di demo ini dan tidak ditampilkan pada workspace Producer.</p></div></div>
    {company.role !== "buyer" ? <EmptyState icon={<Search size={26} />} title="Ini adalah workspace Buyer" description="Gunakan demo account switcher di kanan atas untuk memilih perusahaan Buyer." /> :
      <div className="requirements-layout">
        <section>
          <SectionHeading kicker="PROFIL KEBUTUHAN" title={`${mine.length} kebutuhan material`} description="Ubah spesifikasi atau jeda kebutuhan tanpa menghapusnya." />
          {mine.length === 0 ? <EmptyState icon={<Package size={25} />} title="Belum ada kebutuhan" description="Tambahkan kebutuhan pertama untuk mencari pasokan." /> :
            <div className="requirement-list">{mine.map((item) => <article className={`requirement-card ${selectedId === item.id ? "chosen" : ""}`} key={item.id}>
              <div className="requirement-top"><span className="requirement-symbol"><Package size={21} /></span><StatusBadge status={item.status} /></div>
              <h3>{item.title}</h3><p>{item.material} · {item.composition}</p>
              <div className="spec-grid">
                <span><small>VOLUME</small><strong>{number(item.minQty)}–{number(item.maxQty)} kg</strong></span>
                <span><small>LOKASI</small><strong><MapPin size={13} /> {item.city}</strong></span>
                <span><small>KONDISI</small><strong>{item.condition}</strong></span>
                <span><small>SUPPLIER PEMBANDING</small><strong>{rupiah(item.alternativePrice)}/kg</strong></span>
              </div>
              <div className="requirement-footer">
                <span><LockKeyhole size={14} /> Budget privat: {rupiah(item.maxPrice)}/kg</span>
                <div className="requirement-actions">
                  <button className="text-link subtle" onClick={() => openEdit(item)} disabled={state.deals.some((deal) => deal.requirementId === item.id)} title={state.deals.some((deal) => deal.requirementId === item.id) ? "Sudah terkait deal; buat kebutuhan baru untuk spesifikasi baru." : undefined} aria-label={`Ubah ${item.title}`}><Pencil size={14} /> Ubah</button>
                  <button className="text-link subtle" onClick={() => toggleStatus(item)} aria-label={`${item.status === "ACTIVE" ? "Jeda" : "Aktifkan"} ${item.title}`}>{item.status === "ACTIVE" ? <PauseCircle size={15} /> : <PlayCircle size={15} />}{item.status === "ACTIVE" ? "Jeda" : "Aktifkan"}</button>
                  <button className="text-link" onClick={() => setSelectedId(selectedId === item.id ? null : item.id)}>{item.status === "ACTIVE" ? "Cari pasokan" : "Lihat status"} <ArrowRight size={16} /></button>
                </div>
              </div>
            </article>)}</div>}
        </section>
        <aside className="panel match-panel">
          <SectionHeading kicker="MATCHING ENGINE" title={selected ? "Kandidat pasokan" : "Temukan pasokan"} description={selected ? `Untuk ${selected.title}` : "Pilih satu kebutuhan untuk mencari listing yang sudah dikonfirmasi."} />
          {!selected ? <div className="match-placeholder"><span><Search size={28} /></span><p>Hasil matching akan muncul di sini lengkap dengan skor dan alasan.</p></div> : selected.status === "PAUSED" ?
            <EmptyState icon={<PauseCircle size={24} />} title="Kebutuhan sedang dijeda" description="Aktifkan kembali kebutuhan ini agar listing baru dapat dicocokkan. Deal yang sudah dibuat tetap tersedia." action={<button className="button button-primary" onClick={() => toggleStatus(selected)}><PlayCircle size={16} /> Aktifkan kebutuhan</button>} /> :
            <div className="candidate-list">{candidates.length === 0 ? <EmptyState icon={<SlidersHorizontal size={24} />} title="Belum ada pasokan cocok" description="Listing harus aktif dan lolos jenis material, volume, serta radius. Coba unggah Sample A dari akun Producer." action={<Link href="/listings" className="text-link">Lihat material sisa <ArrowUpRight size={15} /></Link>} /> : candidates.map((listing) => { const match = matchListing(listing, selected); return <div className="candidate-card" key={listing.id}>
              <div className="candidate-header"><span className="candidate-score">{match.score}<small>/100</small></span><Badge tone="green">Lolos hard filter</Badge></div>
              <h3>{listing.title}</h3><p>{number(listing.quantity)} kg · {listing.city} · {listing.condition}</p>
              <div className="score-rail"><i style={{ width: `${match.score}%` }} /></div>
              <div className="score-labels"><span>Material {match.dimensions.material}/30</span><span>Kualitas {match.dimensions.quality}/25</span><span>Volume {match.dimensions.quantity}/15</span><span>Ekonomi {match.dimensions.economic}/20</span><span>Logistik {match.dimensions.logistics}/10</span></div>
              <small className="candidate-note">{match.gaps.length ? `${match.gaps.join(" · ")}. ` : ""}Kualitas fisik belum diverifikasi. Tarif rute sintetis.</small>
              <button className="button button-primary full" onClick={() => openDeal(listing.id, selected.id)}>Buka Deal Room <ArrowUpRight size={16} /></button>
            </div>; })}</div>}
        </aside>
      </div>}
    {showForm && <div className="modal-backdrop" onMouseDown={() => setShowForm(false)}><div className="modal" onMouseDown={(event) => event.stopPropagation()}>
      <div className="modal-head"><div><span className="eyebrow">{editingId ? "UBAH PROFIL BUYER" : "PROFIL BUYER BARU"}</span><h2>{editingId ? "Ubah kebutuhan material" : "Tambah kebutuhan material"}</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Tutup"><X size={20} /></button></div>
      <div className="form-grid">
        <label className="wide">Nama kebutuhan<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Contoh: Kain pelapis sofa" /></label>
        <label>Jenis material<input value={form.material} onChange={(event) => setForm({ ...form, material: event.target.value })} /></label>
        <label>Komposisi diterima<input value={form.composition} onChange={(event) => setForm({ ...form, composition: event.target.value })} /></label>
        <label className="wide">Alternatif material (pisahkan dengan koma)<input value={(form.acceptedAlternatives ?? []).join(", ")} onChange={(event) => setForm({ ...form, acceptedAlternatives: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) })} placeholder="Contoh: Katun, Canvas" /></label>
        <label>Minimum katun (%)<input type="number" min="0" max="100" value={form.cottonMinPct ?? 0} onChange={(event) => setForm({ ...form, cottonMinPct: Number(event.target.value) })} /></label>
        <label>Maksimum katun (%)<input type="number" min="0" max="100" value={form.cottonMaxPct ?? 100} onChange={(event) => setForm({ ...form, cottonMaxPct: Number(event.target.value) })} /></label>
        <label>Minimum (kg)<input type="number" min="1" value={form.minQty} onChange={(event) => setForm({ ...form, minQty: Number(event.target.value) })} /></label>
        <label>Maksimum (kg)<input type="number" min="1" value={form.maxQty} onChange={(event) => setForm({ ...form, maxQty: Number(event.target.value) })} /></label>
        <label>Kondisi minimum<select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })}><option>Baik / minor sort</option><option>Grade A</option><option>Grade C</option></select></label>
        <label>Kota tujuan<input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label>
        <label>Radius (km)<input type="number" min="1" value={form.radius} onChange={(event) => setForm({ ...form, radius: Number(event.target.value) })} /></label>
        <label>Biaya proses (Rp/kg)<input type="number" min="0" value={form.processing} onChange={(event) => setForm({ ...form, processing: Number(event.target.value) })} /></label>
        <label>Budget maksimum privat (Rp/kg)<input type="number" min="1" value={form.maxPrice} onChange={(event) => setForm({ ...form, maxPrice: Number(event.target.value) })} /></label>
        <label>Harga supplier pembanding (Rp/kg)<input type="number" min="1" value={form.alternativePrice} onChange={(event) => setForm({ ...form, alternativePrice: Number(event.target.value) })} /></label>
      </div>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="modal-actions"><button className="button button-ghost" onClick={() => setShowForm(false)}>Batal</button><button className="button button-primary" onClick={save}>{editingId ? "Simpan perubahan" : "Simpan kebutuhan"} <ArrowRight size={16} /></button></div>
    </div></div>}
  </div>;
}
