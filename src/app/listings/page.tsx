"use client";

import { toast } from "@/components/toast";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Package,
  Plus,
  Search,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Badge, EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import { companies, matchListing, number, sampleListing, type Listing, type Requirement } from "@/lib/demo";
import { apiRequest, errorMessage, listingPayload } from "@/lib/client/workspace-api";

export default function ListingsPage() {
  const { state, company, addListing, updateListing, addDeal, dataMode, ready, refresh } = useDemo();
  const apiMode = dataMode === "database";
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [documentInfo, setDocumentInfo] = useState<{ fileName: string; fileType: string }>();
  const [reviewed, setReviewed] = useState(false);
  const blocked = !ready || dataMode === "error";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Listing | null>(null);
  const [discovery, setDiscovery] = useState<{
    id: string;
    items: Array<{
      requirement: Requirement;
      buyer: string;
      result: {
        score: number;
        dimensions: {
          material: number;
          quality: number;
          quantity: number;
          economic: number;
          logistics: number;
        };
        gaps: string[];
      };
    }>;
    reasons?: string[];
    error?: string;
  } | null>(null);
  const selected = state.listings.find((item) => item.id === selectedId);
  const active = selected?.status === "ACTIVE";
  const selectedListingId = selected?.id;
  const selectedListingStatus = selected?.status;
  const selectedMaterial = selected?.material;
  const currentDiscovery = selected && discovery?.id === selected.id ? discovery : null;
  const matchingLoading = apiMode && active && !currentDiscovery;
  const matches =
    selected && active
      ? apiMode
        ? (currentDiscovery?.items ?? [])
        : state.requirements
            .map((requirement) => ({
              requirement,
              buyer:
                companies.find((companyItem) => companyItem.id === requirement.companyId)?.name ?? "Buyer",
              result: matchListing(selected, requirement),
            }))
            .filter((item) => item.result.eligible)
            .sort((a, b) => b.result.score - a.result.score)
      : [];

  useEffect(() => {
    if (!apiMode || !selectedListingId || selectedListingStatus !== "ACTIVE") return;
    let cancelled = false;
    void apiRequest<{
      excluded?: { reasons: string[] }[];
      candidates: Array<{
        requirementId: string;
        buyer: string;
        city: string;
        title: string;
        minQty: number;
        maxQty: number;
        score: number;
        breakdown: {
          material: number;
          quality: number;
          quantity: number;
          economic: number;
          logistics: number;
        };
        gaps: string[];
      }>;
    }>(`/api/listings/${selectedListingId}/discover`, { method: "POST" })
      .then(({ candidates, excluded }) => {
        if (cancelled) return;
        setDiscovery({
          id: selectedListingId,
          reasons: excluded?.flatMap((item) => item.reasons),
          items: candidates.map((candidate) => ({
            requirement: {
              id: candidate.requirementId,
              companyId: companies.find((item) => item.name === candidate.buyer)?.id ?? "buyer-nusantara",
              title: candidate.title,
              material: selectedMaterial ?? "",
              composition: "Komposisi terdaftar",
              acceptedAlternatives: [],
              cottonMinPct: 0,
              cottonMaxPct: 100,
              minQty: candidate.minQty,
              maxQty: candidate.maxQty,
              condition: "Baik / minor sort",
              city: candidate.city,
              radius: 2000,
              maxPrice: 0,
              alternativePrice: 0,
              processing: 0,
              status: "ACTIVE",
            },
            buyer: candidate.buyer,
            result: { score: candidate.score, dimensions: candidate.breakdown, gaps: candidate.gaps },
          })),
        });
      })
      .catch((cause) => {
        if (!cancelled)
          setDiscovery({
            id: selectedListingId,
            items: [],
            error: errorMessage(cause, "Matching gagal dijalankan."),
          });
      });
    return () => {
      cancelled = true;
    };
  }, [apiMode, selectedListingId, selectedListingStatus, selectedMaterial]);

  const reasons = apiMode
    ? currentDiscovery?.reasons
    : selected && active
      ? state.requirements.flatMap((r) => matchListing(selected, r).reasons)
      : [];
  const conditions = ["Grade A", "Baik / minor sort", "Grade C"];
  function problem(item: Listing) {
    if (
      item.title.trim().length < 3 ||
      item.material.trim().length < 2 ||
      item.composition.trim().length < 3 ||
      item.composition.trim().toLowerCase() === "belum diketahui"
    )
      return "Lengkapi nama material, jenis kain dan komposisi.";
    if (
      !conditions.includes(item.condition) ||
      item.city.trim().length < 2 ||
      item.contamination.trim().length < 2
    )
      return "Periksa kondisi, kota asal dan kontaminasi.";
    if (
      !(item.quantity > 0 && item.quantity <= 100000) ||
      !Number.isSafeInteger(item.askingPrice) ||
      item.askingPrice <= 0
    )
      return "Isi kuantitas hingga 100.000 kg dan harga positif dalam rupiah.";
    return "";
  }
  function begin(item: Listing, info?: typeof documentInfo) {
    setSelectedId(null);
    setReviewed(false);
    setDirty(true);
    setDraft(item);
    setDocumentInfo(info);
    setError("");
  }
  function blank(source: string): Listing {
    return {
      id: "",
      title: "",
      material: "",
      composition: "",
      quantity: 0,
      condition: "",
      city: "",
      askingPrice: 0,
      status: "NEEDS_REVIEW",
      source,
      confidence: 0,
      contamination: "Belum diuji",
    };
  }
  async function save(item: Listing, info?: typeof documentInfo) {
    const issue = problem(item);
    if (issue || blocked) return setError(issue || "Workspace belum siap.");
    setLoading(true);
    setError("");
    try {
      let id = item.id;
      if (apiMode) {
        const result = await apiRequest<{ listing: { id: string; status: string } }>(
          id ? "/api/listings/" + encodeURIComponent(id) : "/api/listings",
          {
            method: id ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(listingPayload(item, info)),
          },
        );
        if (
          !result.listing?.id ||
          (id && result.listing.id !== id) ||
          result.listing.status !== "NEEDS_REVIEW"
        )
          throw new Error("Respons penyimpanan draft tidak valid.");
        id = result.listing.id;
      } else id ||= crypto.randomUUID();
      const saved = { ...item, id };
      if (state.listings.some((row) => row.id === id)) updateListing(saved);
      else addListing(saved);
      setSelectedId(id);
      setDraft(saved);
      setDirty(false);
      setReviewed(false);
    } catch (cause) {
      setError(errorMessage(cause, "Draft gagal disimpan."));
    } finally {
      setLoading(false);
    }
  }
  function loadSample(variant: "A" | "B") {
    const item = { ...sampleListing(variant), id: "" };
    const info = { fileName: "Sample-" + variant + ".csv", fileType: "CSV" };
    begin(item, info);
    void save(item, info);
  }
  async function upload(file?: File) {
    if (!file) return;
    const info = { fileName: file.name, fileType: file.name.toLowerCase().endsWith(".pdf") ? "PDF" : "CSV" };
    const empty = blank(file.name);
    begin(empty, info);
    setLoading(true);
    try {
      if (file.size > 5 * 1024 * 1024 || !/\.(pdf|csv)$/i.test(file.name))
        throw new Error("Gunakan PDF atau CSV maksimal 5 MB. Lengkapi secara manual.");
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/demo-parse", { method: "POST", body });
      const data = (await response.json()) as {
        listing?: Partial<Listing>;
        listingId?: string;
        status?: string;
        error?: string;
      };
      const id =
        response.status === 422 && data.status === "NEEDS_REVIEW" && typeof data.listingId === "string"
          ? data.listingId
          : "";
      const fields = data?.listing ?? {};
      const item: Listing = {
        ...empty,
        ...Object.fromEntries(
          Object.entries(fields).filter(([key, value]) =>
            Object.hasOwn(empty, key) && typeof value === typeof empty[key as keyof Listing]
          ),
        ),
        fieldConfidence: fields.fieldConfidence,
        id,
        status: "NEEDS_REVIEW",
        source: file.name,
      };
      if (item.composition === "Belum diketahui") item.composition = "";
      setDraft(item);
      if (!response.ok) throw new Error(data?.error || "Dokumen tidak terbaca. Lengkapi data secara manual.");
      await save(item, info);
    } catch (cause) {
      setError(errorMessage(cause, "Dokumen tidak terbaca. Lengkapi data secara manual."));
    } finally {
      setLoading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  async function activate() {
    if (
      !draft ||
      !selected ||
      !reviewed ||
      dirty ||
      blocked ||
      problem(draft) ||
      selected.status !== "NEEDS_REVIEW"
    )
      return;
    setLoading(true);
    setError("");
    try {
      if (apiMode) {
        const { listing } = await apiRequest<{ listing: { id: string; status: string } }>(
          "/api/listings/" + encodeURIComponent(selected.id) + "/confirm",
          { method: "POST" },
        );
        if (listing?.id !== selected.id || listing.status !== "ACTIVE")
          throw new Error("Aktivasi belum dikonfirmasi server.");
      }
      const item: Listing = { ...draft, status: "ACTIVE" };
      updateListing(item);
      setDraft(item);
      toast("Listing aktif. Kandidat Buyer sedang dicocokkan.");
    } catch (cause) {
      setError(errorMessage(cause, "Konfirmasi gagal."));
      setReviewed(false);
      setDirty(true);
    } finally {
      setLoading(false);
    }
  }
  async function openDeal(requirementId: string) {
    if (apiMode && selected) {
      try {
        const result = await apiRequest<{ deal: { id: string } }>("/api/deals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingId: selected.id, requirementId }),
        });
        // Load the new deal into the workspace first, or the deal room opens on "Deal tidak ditemukan".
        await refresh();
        router.push(`/deals/${result.deal.id}`);
      } catch (cause) {
        setError(errorMessage(cause, "Deal room gagal dibuat."));
      }
      return;
    }
    if (!selected) return;
    const existing = state.deals.find(
      (item) => item.listingId === selected.id && item.requirementId === requirementId,
    );
    if (existing) return router.push(`/deals/${existing.id}`);
    const id = `DEAL-${crypto.randomUUID()}`;
    addDeal({
      id,
      listingId: selected.id,
      requirementId,
      status: "MATCHED",
      termsVersion: 0,
      approvedProducer: false,
      approvedBuyer: false,
      entries: [],
    });
    router.push(`/deals/${id}`);
  }
  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <h1>Material sisa</h1>
          <p>Unggah laporan sisa produksi, periksa hasil ekstraksi, lalu cocokkan dengan kebutuhan Buyer.</p>
        </div>
        <Badge tone="green">
          <ShieldCheck size={13} /> Review manusia wajib
        </Badge>
      </div>
      {company.role !== "producer" ? (
        <EmptyState
          icon={<Package size={26} />}
          title="Ini adalah workspace Producer"
          description="Halaman ini untuk Producer. Keluar lewat menu akun di kanan atas, lalu masuk dengan akun Producer (PT Tekstil Maju Jaya)."
        />
      ) : (
        <>
          <div className="upload-layout">
            <section className="panel upload-panel">
              <SectionHeading
                title="Tambahkan material"
                description="Unggah laporan sisa produksi, atau coba salah satu contoh laporan."
              />
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.csv,application/pdf,text/csv"
                hidden
                onChange={(event) => upload(event.target.files?.[0])}
              />
              <button
                className="dropzone"
                data-tour="upload"
                onClick={() => fileRef.current?.click()}
                disabled={loading || dirty || blocked}
              >
                <span>
                  <UploadCloud size={29} />
                </span>
                <strong>{loading ? "Membaca dokumen..." : "Klik untuk unggah laporan"}</strong>
                <small>PDF atau CSV · maksimal 5 MB</small>
              </button>
              <div className="sample-heading">
                <span>Atau pakai contoh laporan</span>
                <i />
              </div>
              <div className="sample-grid" data-tour="samples">
                <button disabled={loading || dirty || blocked} onClick={() => loadSample("A")}>
                  <span className="sample-icon green">
                    <FileSpreadsheet size={19} />
                  </span>
                  <span>
                    <strong>Sample A · Potensi cocok</strong>
                    <small>Katun-polyester · 500 kg · Cimahi</small>
                  </span>
                </button>
                <button disabled={loading || dirty || blocked} onClick={() => loadSample("B")}>
                  <span className="sample-icon purple">
                    <FileText size={19} />
                  </span>
                  <span>
                    <strong>Sample B · Kualitas rendah</strong>
                    <small>Grade C · perlu inspeksi</small>
                  </span>
                </button>
              </div>
              <button
                className="manual-link"
                disabled={loading || dirty || blocked}
                onClick={() => begin(blank("Input manual"))}
              >
                <Plus size={16} /> Input manual sebagai alternatif
              </button>
            </section>
            <section className="panel review-panel" data-tour="review">
              <SectionHeading
                kicker="Tinjauan manusia 1 dari 2"
                title={
                  selected
                    ? selected.status === "ACTIVE"
                      ? "Material telah aktif"
                      : "Verifikasi ekstraksi"
                    : draft
                      ? "Lengkapi material"
                      : "Menunggu material"
                }
                description={
                  draft
                    ? "Periksa field kritis sebelum material dipakai untuk matching."
                    : "Hasil ekstraksi akan muncul setelah Anda menambahkan material."
                }
              />
              {draft ? (
                <>
                  <StatusBadge status={draft.status} />
                  {dirty && (
                    <p role="status">{draft.id ? "Koreksi belum disimpan" : "Draft lokal belum disimpan"}</p>
                  )}
                  <div className="review-confidence">
                    <span>
                      <ShieldCheck size={16} /> {draft.source}
                    </span>
                    <Badge tone={draft.confidence >= 90 ? "green" : "amber"}>
                      Keyakinan {draft.confidence}%
                    </Badge>
                  </div>
                  {draft.fieldConfidence && (
                    <div className="field-confidence-grid">
                      {(
                        [
                          ["material", "Jenis kain"],
                          ["composition", "Komposisi"],
                          ["quantity", "Kuantitas"],
                          ["condition", "Kondisi"],
                          ["city", "Kota asal"],
                          ["askingPrice", "Harga awal"],
                        ] as const
                      ).map(([key, label]) => (
                        <span key={key}>
                          <small>{label}</small>
                          <strong className={(draft.fieldConfidence?.[key] ?? 0) < 80 ? "low" : ""}>
                            {draft.fieldConfidence?.[key] ?? 0}%
                          </strong>
                        </span>
                      ))}
                    </div>
                  )}
                  <div
                    className="review-fields"
                    onChange={() => {
                      setDirty(true);
                      setReviewed(false);
                      setError("");
                    }}
                  >
                    <label>
                      Nama material{" "}
                      <input
                        value={draft.title}
                        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                        disabled={active || loading}
                      />
                    </label>
                    <label>
                      Jenis kain{" "}
                      <input
                        value={draft.material}
                        onChange={(event) => setDraft({ ...draft, material: event.target.value })}
                        disabled={active || loading}
                      />
                    </label>
                    <label>
                      Komposisi{" "}
                      <input
                        value={draft.composition}
                        onChange={(event) => setDraft({ ...draft, composition: event.target.value })}
                        disabled={active || loading}
                      />
                    </label>
                    <label>
                      Kuantitas (kg){" "}
                      <input
                        type="number"
                        min="1"
                        value={draft.quantity || ""}
                        onChange={(event) => setDraft({ ...draft, quantity: Number(event.target.value) })}
                        disabled={active || loading}
                      />
                    </label>
                    <label>
                      Kondisi{" "}
                      <select
                        value={draft.condition}
                        onChange={(event) => setDraft({ ...draft, condition: event.target.value })}
                        disabled={active || loading}
                      >
                        <option value="">Pilih kondisi</option>
                        {draft.condition && !conditions.includes(draft.condition) && (
                          <option disabled>{draft.condition}</option>
                        )}
                        {conditions.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Kota asal{" "}
                      <input
                        value={draft.city}
                        onChange={(event) => setDraft({ ...draft, city: event.target.value })}
                        disabled={active || loading}
                      />
                    </label>
                    <label>
                      Harga awal privat (Rp/kg){" "}
                      <input
                        type="number"
                        min="1"
                        value={draft.askingPrice || ""}
                        onChange={(event) => setDraft({ ...draft, askingPrice: Number(event.target.value) })}
                        disabled={active || loading}
                      />
                    </label>
                    <label>
                      Kontaminasi{" "}
                      <input
                        value={draft.contamination}
                        onChange={(event) => setDraft({ ...draft, contamination: event.target.value })}
                        disabled={active || loading}
                      />
                    </label>
                  </div>
                  {error && (
                    <p className="form-error" role="alert">
                      {error}
                    </p>
                  )}
                  {!active && (
                    <>
                      {dirty ? (
                        <div className="review-actions">
                          <button
                            disabled={loading || blocked}
                            className="button button-primary"
                            onClick={() => save(draft, documentInfo)}
                          >
                            Simpan untuk review
                          </button>
                          <button
                            className="button button-ghost"
                            disabled={loading}
                            onClick={() => {
                              setDraft(selected ?? null);
                              setDirty(false);
                              setError("");
                            }}
                          >
                            Batalkan perubahan
                          </button>
                        </div>
                      ) : (
                        <>
                          <label className="ack-label">
                            <input
                              type="checkbox"
                              checked={reviewed}
                              disabled={loading || !!problem(draft)}
                              onChange={(e) => setReviewed(e.target.checked)}
                            />
                            Saya telah memeriksa data material dan harga privat.
                          </label>
                          <button
                            className="button button-primary"
                            disabled={!reviewed || loading || blocked || !selected}
                            onClick={activate}
                          >
                            Konfirmasi & aktifkan <Check size={16} />
                          </button>
                        </>
                      )}
                    </>
                  )}
                  {active && (
                    <div className="active-note">
                      <Check size={16} /> Listing aktif. Matching dapat dijalankan.
                    </div>
                  )}
                </>
              ) : (
                <div className="review-placeholder">
                  <FileText size={31} />
                  <p>Pilih sample atau unggah laporan untuk meninjau detail material.</p>
                </div>
              )}
              {error && !draft && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
            </section>
          </div>
          <div className="listing-match-layout">
            <section className="panel">
              <SectionHeading
                title="Listing saya"
                description="Hanya listing aktif yang dapat dicocokkan."
              />
              {state.listings.length === 0 ? (
                <EmptyState
                  icon={<Package size={24} />}
                  title="Belum ada listing"
                  description="Tambahkan material dari laporan atau sample di atas."
                />
              ) : (
                <div className="listing-list">
                  {state.listings.map((item) => (
                    <button
                      className={`listing-row ${selectedId === item.id ? "selected" : ""}`}
                      key={item.id}
                      disabled={dirty || loading}
                      onClick={() => {
                        setSelectedId(item.id);
                        setDraft(item);
                        setDocumentInfo(undefined);
                        setReviewed(false);
                        setError("");
                        setDirty(!!problem(item) && item.status === "NEEDS_REVIEW");
                      }}
                    >
                      <span className="listing-icon">
                        <Package size={19} />
                      </span>
                      <span>
                        <strong>{item.title}</strong>
                        <small>
                          {number(item.quantity)} kg · {item.city}
                        </small>
                      </span>
                      <StatusBadge status={item.status} />
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </section>
            <section className="panel" data-tour="candidates">
              <SectionHeading
                title="Kandidat Buyer"
                description={
                  active
                    ? "Skor dihitung dari requirement dan tarif yang tersimpan."
                    : "Aktifkan listing untuk menampilkan kandidat."
                }
              />
              {!active ? (
                <div className="match-placeholder">
                  <Search size={27} />
                  <p>Matching terkunci sampai data material dikonfirmasi manusia.</p>
                </div>
              ) : matchingLoading ? (
                <div className="match-placeholder">
                  <Search size={25} />
                  <p>Mencari kandidat lewat matching API…</p>
                </div>
              ) : currentDiscovery?.error ? (
                <p className="form-error" role="alert">
                  {currentDiscovery.error}
                </p>
              ) : matches.length === 0 ? (
                <EmptyState
                  icon={<Search size={24} />}
                  title="Tidak ada kandidat Buyer yang lolos"
                  description={[
                    ...new Set(reasons),
                    "Periksa jenis material, volume, radius, atau kualitas. Listing Grade C mungkin memerlukan pembeli dengan toleransi berbeda.",
                  ].join(" ")}
                />
              ) : (
                <div className="buyer-match-list">
                  {matches.map(({ requirement, result, buyer }) => (
                    <div className="buyer-match" key={requirement.id}>
                      <span className="match-score">
                        {result.score}
                        <small>/100</small>
                      </span>
                      <div>
                        <strong>{buyer}</strong>
                        <small>
                          {requirement.title} · {requirement.city}
                        </small>
                        <div className="mini-score">
                          <i style={{ width: `${result.score}%` }} />
                        </div>
                        <span className="match-reasons">
                          Material {result.dimensions.material}/30 · Kualitas {result.dimensions.quality}/25 ·
                          Volume {result.dimensions.quantity}/15 · Ekonomi {result.dimensions.economic}/20 ·
                          Logistik {result.dimensions.logistics}/10
                        </span>
                        {result.gaps.length > 0 && <small>{result.gaps.join(" / ")}</small>}
                      </div>
                      <button className="button button-outline" onClick={() => openDeal(requirement.id)}>
                        Buka deal room
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
