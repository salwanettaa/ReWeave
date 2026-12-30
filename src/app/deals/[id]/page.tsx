"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Handshake,
  Leaf,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Badge, EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import {
  approveDeal,
  companies,
  economics,
  matchListing,
  negotiate,
  number,
  reviseDeal,
  rupiah,
} from "@/lib/demo";
import { apiRequest, errorMessage } from "@/lib/client/workspace-api";

export default function DealDetailPage() {
  const params = useParams<{ id: string }>();
  const { state, company, updateDeal, dataMode, refresh } = useDemo();
  const apiMode = dataMode === "database";
  const [acknowledgedKey, setAcknowledgedKey] = useState("");
  const [manualPrice, setManualPrice] = useState("");
  const [running, setRunning] = useState(false);
  const [handoff, setHandoff] = useState<{ id: string; reason: string } | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [actionError, setActionError] = useState("");
  const deal = state.deals.find((item) => item.id === params.id);
  const listing = state.listings.find((item) => item.id === deal?.listingId);
  const requirement = state.requirements.find((item) => item.id === deal?.requirementId);
  const buyer = companies.find((item) => item.id === requirement?.companyId);
  if (!deal || !listing || !requirement || !buyer || (company.role === "buyer" && company.id !== buyer.id))
    return (
      <EmptyState
        icon={<Handshake size={26} />}
        title="Deal tidak ditemukan"
        description="Deal tidak tersedia untuk akun ini."
        action={
          <Link href="/deals" className="button button-primary">
            Kembali ke Deal Room
          </Link>
        }
      />
    );
  const isParty = company.id === buyer.id || company.role === "producer";
  const approvalKey = [deal.id, company.id, deal.termsVersion].join("/");
  const acknowledged = acknowledgedKey === approvalKey;
  const needsHuman = deal.status === "NEEDS_HUMAN" || handoff?.id === deal.id;
  const hasTerms = !needsHuman && deal.termsVersion > 0 && !!deal.agreedPrice;
  const approvedThis = company.role === "producer" ? deal.approvedProducer : deal.approvedBuyer;
  const localCost = economics(listing, requirement, deal.agreedPrice ?? listing.askingPrice);
  const cost = deal.economic
    ? {
        ...localCost,
        quantity: deal.economic.quantity,
        material: deal.economic.material,
        logistics: deal.economic.logistics,
        processing: deal.economic.processing,
        landed: deal.economic.landed,
        alternative: deal.economic.alternative ?? 0,
        savings: deal.economic.savings ?? 0,
      }
    : localCost;
  const match = matchListing(listing, requirement);
  async function runNegotiation() {
    if (apiMode) {
      try {
        setRunning(true);
        setActionError("");
        const result = await apiRequest<{ status: string; reason?: string }>(
          `/api/deals/${params.id}/agent-run`,
          { method: "POST" },
        );
        if (result.status === "NEEDS_HUMAN")
          setHandoff({ id: params.id, reason: result.reason || "Perlu penawaran manual." });
        if (!(await refresh())) throw new Error("Workspace gagal dimuat ulang.");
      } catch (error) {
        setActionError(errorMessage(error, "Negosiasi gagal dijalankan."));
      } finally {
        setRunning(false);
      }
      return;
    }
    updateDeal(negotiate(listing!, requirement!, deal!.id));
  }
  async function approve() {
    if (!deal) return;
    if (!hasTerms || !acknowledged || !isParty || deal.status !== "PENDING_APPROVAL") return;
    if (apiMode) {
      try {
        await apiRequest(`/api/deals/${deal.id}/approvals`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision: "APPROVED", termsVersion: deal.termsVersion, acknowledged: true }),
        });
        await refresh();
      } catch (error) {
        setActionError(errorMessage(error, "Approval gagal disimpan."));
      }
      return;
    }
    updateDeal(approveDeal(deal, company.role));
  }
  async function reject() {
    if (!deal || !isParty || deal.status !== "PENDING_APPROVAL") return;
    if (apiMode) {
      try {
        await apiRequest(`/api/deals/${deal.id}/approvals`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision: "REJECTED",
            termsVersion: deal.termsVersion,
            acknowledged: false,
          }),
        });
        await refresh();
      } catch (error) {
        setActionError(errorMessage(error, "Penolakan gagal disimpan."));
      }
      return;
    }
    updateDeal({ ...deal, status: "REJECTED", reason: `Ditolak oleh ${company.name}.` });
  }
  async function revise() {
    if (!deal || !listing || !isParty || running) return;
    const nextPrice = needsHuman ? Number(manualPrice) : (deal.agreedPrice ?? listing.askingPrice) - 100;
    if (!Number.isSafeInteger(nextPrice) || nextPrice <= 0)
      return setActionError("Isi harga positif dalam rupiah.");
    setActionError("");
    setAcknowledgedKey("");
    if (apiMode) {
      try {
        setRunning(true);
        await apiRequest(`/api/deals/${deal.id}/offers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            unitPrice: nextPrice,
            termsVersion: deal.termsVersion,
            rationale: "Revisi harga diminta dalam Deal Room.",
          }),
        });
        if (!(await refresh())) throw new Error("Workspace gagal dimuat ulang.");
        setHandoff(null);
        setManualPrice("");
      } catch (error) {
        setActionError(errorMessage(error, "Revisi terms gagal disimpan."));
      } finally {
        setRunning(false);
      }
      return;
    }
    updateDeal(reviseDeal(deal, nextPrice));
  }
  async function downloadDraft() {
    if (!deal?.agreedPrice || !listing || !requirement || !buyer) return;
    setDownloading(true);
    try {
      const response = apiMode
        ? await fetch(`/api/deals/${deal.id}/contract?version=${deal.termsVersion}`, { cache: "no-store" })
        : await fetch("/api/demo-draft", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              dealId: deal.id,
              termsVersion: deal.termsVersion,
              producer: "PT Tekstil Maju Jaya",
              buyer: buyer.name,
              material: listing.title,
              quantity: cost.quantity,
              unitPrice: deal.agreedPrice,
              materialValue: cost.material,
              logistics: cost.logistics,
              processing: cost.processing,
              landed: cost.landed,
              cityFrom: listing.city,
              cityTo: requirement.city,
            }),
          });
      if (!response.ok) throw new Error("Draft gagal dibuat.");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${deal.id}-draft-v${deal.termsVersion}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setActionError(errorMessage(error, "Draft gagal dibuat."));
    } finally {
      setDownloading(false);
    }
  }
  return (
    <div className="page-stack">
      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}
      <Link href="/deals" className="back-link">
        <ArrowLeft size={16} /> Kembali ke semua deal
      </Link>
      <div className="deal-title-row">
        <div>
          <span className="eyebrow">
            {deal.id} · {apiMode ? "DATABASE" : "DATA SINTETIS"}
          </span>
          <h1>{listing.title}</h1>
          <p>
            PT Tekstil Maju Jaya <span>↔</span> {buyer.name} · {number(listing.quantity)} kg
          </p>
        </div>
        <StatusBadge status={needsHuman ? "NEEDS_HUMAN" : deal.status} />
      </div>
      <div className="deal-steps">
        <span className="complete">
          <Check size={14} /> Matching
        </span>
        <i />
        <span className={deal.entries.length ? "complete" : ""}>
          <Check size={14} /> Negosiasi
        </span>
        <i />
        <span className={deal.status === "PENDING_APPROVAL" || deal.status === "EXECUTED" ? "complete" : ""}>
          <Check size={14} /> Review ekonomi
        </span>
        <i />
        <span className={deal.status === "EXECUTED" ? "complete" : ""}>
          <Check size={14} /> Dual approval
        </span>
      </div>
      <div className="deal-columns">
        <section className="panel negotiation-panel">
          <SectionHeading
            kicker="MULTI-AGENT WORKFLOW"
            title="Riwayat negosiasi"
            description="Tinjau penawaran dan keputusan agen."
            action={
              <Badge tone="purple">
                <Sparkles size={13} /> {apiMode ? "API" : "Demo simulation"}
              </Badge>
            }
          />
          {needsHuman && (
            <div className="review-fields">
              <p role="status">
                {handoff?.reason || deal.reason || "Negosiasi memerlukan tinjauan manusia."}
              </p>
              {isParty && apiMode && (
                <>
                  <label>
                    Tawaran manual (Rp/kg)
                    <input
                      type="number"
                      min="1"
                      value={manualPrice}
                      onChange={(event) => setManualPrice(event.target.value)}
                    />
                  </label>
                  <button
                    className="button button-primary"
                    disabled={running || !manualPrice}
                    onClick={revise}
                  >
                    Kirim tawaran manual
                  </button>
                </>
              )}
            </div>
          )}
          {!needsHuman && deal.status === "MATCHED" ? (
            <div className="negotiation-empty">
              <span>
                <Bot size={32} />
              </span>
              <h3>Dua agen siap bernegosiasi</h3>
              <p>Jalankan simulasi untuk meninjau penawaran, biaya, dan keputusan akhir.</p>
              <button
                className="button button-primary"
                disabled={running || !isParty}
                onClick={runNegotiation}
              >
                Jalankan negosiasi <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div className="agent-feed">
              {deal.entries.map((entry, index) => (
                <div
                  className={`agent-entry ${entry.agent === "Buyer Agent" ? "buyer-entry" : ""}`}
                  key={`${index}-${entry.tool}`}
                >
                  <span className="agent-avatar">
                    {entry.agent === "System" ? <ShieldCheck size={17} /> : <Bot size={17} />}
                  </span>
                  <div className="agent-message">
                    <div className="agent-meta">
                      <strong>{entry.agent}</strong>
                      <small>Putaran {Math.min(index + 1, 3)}</small>
                    </div>
                    <p>{entry.text}</p>
                    {entry.price && <span className="offer-pill">Penawaran {rupiah(entry.price)}/kg</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
          {deal.status === "FAILED" && (
            <div className="failure-note">
              <X size={17} />
              <span>
                <strong>Negosiasi berhenti</strong>
                {deal.reason}
              </span>
            </div>
          )}
          <div className="tool-log">
            <div className="tool-log-head">
              <span>
                <FileText size={16} /> Tool execution log
              </span>
              <Badge tone="neutral">Simulasi · {deal.entries.length} langkah</Badge>
            </div>
            {deal.entries.map((entry, index) => (
              <div className="tool-row" key={`tool-${index}`}>
                <span className="tool-index">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <strong>{entry.tool}</strong>
                  <small>{entry.agent} · kalkulasi lokal</small>
                </span>
                <CheckCircle2 size={15} />
              </div>
            ))}
          </div>
        </section>
        <aside className="deal-side">
          <section className="panel economics-panel">
            <SectionHeading
              kicker="DETERMINISTIC ENGINE"
              title="Rincian ekonomi"
              description="Tarif sintetis v1 · angka dihitung dari input demo."
            />
            {hasTerms ? (
              <>
                <div className="econ-row">
                  <span>
                    Material ({number(cost.quantity)} kg × {rupiah(deal.agreedPrice ?? listing.askingPrice)})
                  </span>
                  <strong>{rupiah(cost.material)}</strong>
                </div>
                <div className="econ-row">
                  <span>Logistik · {cost.route.label}</span>
                  <strong>{rupiah(cost.logistics)}</strong>
                </div>
                <div className="econ-row">
                  <span>Sortir / proses tambahan</span>
                  <strong>{rupiah(cost.processing)}</strong>
                </div>
                <div className="econ-total">
                  <span>Total landed cost</span>
                  <strong>{rupiah(cost.landed)}</strong>
                </div>
                {company.role === "buyer" ? (
                  <>
                    <div className="econ-compare">
                      <span>Supplier pembanding</span>
                      <strong>{rupiah(cost.alternative)}</strong>
                    </div>
                    <div className={`savings-box ${cost.savings < 0 ? "negative" : ""}`}>
                      <span>
                        <Leaf size={16} /> Estimasi penghematan
                      </span>
                      <strong>{rupiah(cost.savings)}</strong>
                      <small>
                        {cost.savings >= 0
                          ? "Lebih hemat dari alternatif"
                          : "Tidak ekonomis terhadap alternatif"}
                      </small>
                    </div>
                  </>
                ) : (
                  deal.economic?.producerNetBenefit !== undefined && (
                    <div className="econ-compare">
                      <span>Manfaat bersih Producer</span>
                      <strong>{rupiah(deal.economic.producerNetBenefit)}</strong>
                    </div>
                  )
                )}
              </>
            ) : (
              <p>Menunggu kesepakatan harga.</p>
            )}
            {company.role === "producer" && (
              <p className="private-note">
                <LockKeyhole size={14} /> Harga awal privat Anda: {rupiah(listing.askingPrice)}/kg
              </p>
            )}
          </section>
          <section className="panel approval-panel">
            <SectionHeading
              kicker="HUMAN CHECKPOINT 02"
              title="Persetujuan bersama"
              description={`Syarat versi ${deal.termsVersion || "—"} · hanya kedua perusahaan dapat menyetujui.`}
            />
            {hasTerms ? (
              <>
                <div className="approval-party">
                  <span className="avatar producer">TM</span>
                  <span>
                    <strong>PT Tekstil Maju Jaya</strong>
                    <small>Producer approval</small>
                  </span>
                  {deal.approvedProducer ? (
                    <Badge tone="green">
                      <Check size={12} /> Disetujui
                    </Badge>
                  ) : (
                    <Badge tone="amber">
                      <Clock3 size={12} /> Menunggu
                    </Badge>
                  )}
                </div>
                <div className="approval-party">
                  <span className="avatar buyer">{buyer.initials}</span>
                  <span>
                    <strong>{buyer.name}</strong>
                    <small>Buyer approval</small>
                  </span>
                  {deal.approvedBuyer ? (
                    <Badge tone="green">
                      <Check size={12} /> Disetujui
                    </Badge>
                  ) : (
                    <Badge tone="amber">
                      <Clock3 size={12} /> Menunggu
                    </Badge>
                  )}
                </div>
                <label className="ack-label">
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(event) => setAcknowledgedKey(event.target.checked ? approvalKey : "")}
                  />{" "}
                  Saya memahami ongkir bersifat estimasi dan kualitas fisik perlu inspeksi.
                </label>
                <div className="approval-actions">
                  <button
                    className="button button-primary"
                    disabled={
                      running ||
                      !acknowledged ||
                      !isParty ||
                      approvedThis ||
                      deal.status !== "PENDING_APPROVAL"
                    }
                    onClick={approve}
                  >
                    {approvedThis ? "Sudah disetujui" : "Setujui syarat"} <Check size={16} />
                  </button>
                  <button
                    className="button button-outline"
                    disabled={running || !isParty || deal.status !== "PENDING_APPROVAL"}
                    onClick={reject}
                  >
                    Tolak
                  </button>
                </div>
                {deal.status === "PENDING_APPROVAL" && (deal.approvedProducer || deal.approvedBuyer) && (
                  <p className="approval-hint">
                    Satu pihak sudah menyetujui. Gunakan account switcher untuk persetujuan pihak lain.
                  </p>
                )}
                {deal.status === "EXECUTED" && (
                  <div className="active-note">
                    <CheckCircle2 size={16} /> Kedua pihak menyetujui versi {deal.termsVersion}. Dashboard
                    telah diperbarui.
                  </div>
                )}
                <div className="draft-actions">
                  <button className="text-link" disabled={downloading} onClick={downloadDraft}>
                    <Download size={15} /> {downloading ? "Membuat PDF..." : "Unduh draft MoU/PO"}
                  </button>
                  {deal.status === "PENDING_APPROVAL" && (
                    <button className="text-link subtle" onClick={revise}>
                      <RefreshCw size={14} /> Revisi harga −Rp100
                    </button>
                  )}
                </div>
                <p className="draft-disclaimer">
                  Draft demo ini belum merupakan kontrak hukum yang mengikat.
                </p>
              </>
            ) : (
              <div className="approval-locked">
                <LockKeyhole size={22} />
                <p>Persetujuan tersedia setelah negosiasi mencapai kesepakatan.</p>
              </div>
            )}
          </section>
          <div className="quality-note">
            <ShieldCheck size={17} />
            <span>
              Skor kecocokan {match.score}/100 hanya alat bantu prioritas. Kualitas fisik belum diverifikasi.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
