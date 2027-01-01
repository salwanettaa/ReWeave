"use client";

import Link from "next/link";
import { toast } from "@/components/toast";
import { RouteLoading } from "@/components/route-loading";
import { OfferChart } from "@/components/offer-chart";
import { useParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowLeft,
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
  X,
} from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Badge, EmptyState, SectionHeading, StatusBadge } from "@/components/demo-ui";
import { WeaveMotif } from "@/components/weave-motif";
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
import { dealEvidence, visibleCost, type Cost } from "@/lib/client/deal-review";
import { apiRequest, errorMessage } from "@/lib/client/workspace-api";

export default function DealDetailPage() {
  const params = useParams<{ id: string }>();
  const { state } = useDemo();
  const version = state.deals.find(item => item.id === params.id)?.termsVersion;
  return <DealRoom key={JSON.stringify([state.companyId, params.id, version])} />;
}

function DealRoom() {
  const params = useParams<{ id: string }>();
  const [review, setReview] = useState<Cost>();
  const { state, company, updateDeal, dataMode, refresh } = useDemo();
  const apiMode = dataMode === "database";
  const [acknowledgedKey, setAcknowledgedKey] = useState("");
  const [manualPrice, setManualPrice] = useState("");
  const [revising, setRevising] = useState(false);
  const [running, setRunning] = useState(false);
  const approvalRef = useRef<HTMLElement>(null);
  const [approvalVisible, setApprovalVisible] = useState(false);
  // The phone action bar steps aside once the real approval panel is on screen.
  useEffect(() => {
    const el = approvalRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setApprovalVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    return () => observer.disconnect();
  });
  const [downloading, setDownloading] = useState(false);
  const [actionError, setActionError] = useState("");
  const deal = state.deals.find((item) => item.id === params.id);
  const listing = state.listings.find((item) => item.id === deal?.listingId);
  const requirement = state.requirements.find((item) => item.id === deal?.requirementId);
  const buyer = companies.find((item) => item.id === requirement?.companyId);
  const poll = useEffectEvent(() => refresh(true));
  const watch = apiMode && !!deal && !["EXECUTED", "FAILED", "REJECTED"].includes(deal.status);
  useEffect(() => {
    if (!watch) return;
    let pending = false;
    async function check() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        await poll();
      } finally {
        pending = false;
      }
    }
    const timer = window.setInterval(check, 5000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [watch, params.id, company.id]);
  // A deal opened from a link or notification may be newer than the loaded workspace: reload once before saying it is missing.
  const [lookedUp, setLookedUp] = useState<string | null>(null);
  useEffect(() => {
    if (!apiMode || deal || lookedUp === params.id) return;
    let live = true;
    Promise.resolve(poll()).finally(() => {
      if (live) setLookedUp(params.id);
    });
    return () => {
      live = false;
    };
  }, [apiMode, deal, lookedUp, params.id]);

  if (!deal && apiMode && lookedUp !== params.id) return <RouteLoading label="Memuat deal room..." />;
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
  const needsHuman = deal.status === "NEEDS_HUMAN";
  const hasTerms = ["AGREED", "PENDING_APPROVAL", "EXECUTED", "REJECTED"].includes(deal.status) && deal.termsVersion > 0 && !!deal.agreedPrice;
  const approvedThis = company.role === "producer" ? deal.approvedProducer : deal.approvedBuyer;
  const evidence = dealEvidence(deal);
  const snapshot = visibleCost(deal.economic, deal.termsVersion, company.role);
  const manual = visibleCost(review, deal.termsVersion, company.role);
  const counterPrice = deal.entries.find(entry => entry.tool.includes("submit_counter_offer"))?.price;
  const demoPrice = deal.agreedPrice ?? counterPrice ?? listing.askingPrice;
  const demoCost = apiMode ? undefined : { ...economics(listing, requirement, demoPrice), unitPrice: demoPrice };
  const match = apiMode ? null : matchListing(listing, requirement);
  const otherParty = company.role === "producer" ? buyer.name : "PT Tekstil Maju Jaya";
  // Stepper: each step is done, current or still ahead, so the check mark only appears once a step is really finished.
  const reached = [
    true,
    deal.entries.length > 0,
    ["PENDING_APPROVAL", "EXECUTED"].includes(deal.status),
    deal.status === "EXECUTED",
  ];
  const currentStep = reached.indexOf(false);
  const steps = ["Matching", "Negosiasi agen", "Review biaya", "Persetujuan dua pihak"];
  async function runNegotiation() {
    if (apiMode) {
      try {
        setRunning(true);
        setActionError("");
        await apiRequest(
          `/api/deals/${params.id}/agent-run`,
          { method: "POST" },
        );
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
        setRunning(true);
        setActionError("");
        await apiRequest(`/api/deals/${deal.id}/approvals`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision: "APPROVED", termsVersion: deal.termsVersion, acknowledged: true }),
        });
        await refresh();
        toast("Persetujuan Anda tersimpan.");
      } catch (error) {
        setActionError(errorMessage(error, "Approval gagal disimpan."));
      } finally {
        setRunning(false);
      }
      return;
    }
    updateDeal(approveDeal(deal, company.role));
    toast("Persetujuan Anda tersimpan.");
  }
  async function reject() {
    if (!deal || !isParty || deal.status !== "PENDING_APPROVAL") return;
    if (apiMode) {
      try {
        setRunning(true);
        setActionError("");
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
        toast("Deal ditolak.");
      } catch (error) {
        setActionError(errorMessage(error, "Penolakan gagal disimpan."));
      } finally {
        setRunning(false);
      }
      return;
    }
    updateDeal({ ...deal, status: "REJECTED", reason: `Ditolak oleh ${company.name}.` });
    toast("Deal ditolak.");
  }
  async function revise() {
    if (!deal || !listing || !isParty || running) return;
    const nextPrice = Number(manualPrice);
    if (!Number.isSafeInteger(nextPrice) || nextPrice <= 0)
      return setActionError("Isi harga positif dalam rupiah.");
    setActionError("");
    setAcknowledgedKey("");
    if (apiMode) {
      try {
        setRunning(true);
        setReview(undefined);
        const response = await fetch(`/api/deals/${deal.id}/offers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            unitPrice: nextPrice,
            termsVersion: deal.termsVersion,
            rationale: "Revisi harga diminta dalam Deal Room.",
          }),
        });
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          if (response.status === 409 && body?.costReview?.unitPrice === nextPrice)
            setReview(body.costReview);
          throw new Error(body?.error || "Tawaran gagal dikirim.");
        }
        if (!(await refresh())) throw new Error("Workspace gagal dimuat ulang.");
        setManualPrice("");
        setRevising(false);
        toast(`Tawaran baru ${rupiah(nextPrice)}/kg terkirim.`);
      } catch (error) {
        setActionError(errorMessage(error, "Revisi terms gagal disimpan."));
      } finally {
        setRunning(false);
      }
      return;
    }
    updateDeal(reviseDeal(deal, nextPrice));
    setManualPrice("");
    setRevising(false);
    toast(`Tawaran baru ${rupiah(nextPrice)}/kg terkirim.`);
  }
  async function downloadDraft() {
    if (!deal?.agreedPrice || !listing || !requirement || !buyer) return;
    setDownloading(true);
    try {
      const response = !demoCost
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
              quantity: demoCost.quantity,
              unitPrice: deal.agreedPrice,
              materialValue: demoCost.material,
              logistics: demoCost.logistics,
              processing: demoCost.processing,
              landed: demoCost.landed,
              cityFrom: listing.city,
              cityTo: requirement.city,
            }),
          });
      if (!response.ok) throw new Error("Draft gagal dibuat.");
      const pdf = await response.blob();
      if (pdf.type.split(";")[0] !== "application/pdf" || await pdf.slice(0, 5).text() !== "%PDF-")
        throw new Error("Respons bukan dokumen PDF.");
      if (apiMode && evidence.hash) {
        const digest = await crypto.subtle.digest("SHA-256", await pdf.arrayBuffer());
        const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        if (hex !== evidence.hash) throw new Error("PDF tidak sesuai dengan sidik dokumen versi ini.");
      }
      const url = URL.createObjectURL(pdf);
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
          <span className="deal-id">
            {deal.id}
          </span>
          <h1>{listing.title}</h1>
          <p>
            PT Tekstil Maju Jaya dan {buyer.name} · {number(listing.quantity)} kg
          </p>
        </div>
        <StatusBadge status={needsHuman ? "NEEDS_HUMAN" : deal.status} />
      </div>
      <ol className="deal-steps" aria-label="Tahapan deal" data-tour="deal-steps">
        {steps.map((label, index) => {
          const state = reached[index] ? "complete" : index === currentStep ? "current" : "";
          return (
            <li key={label} className={state} aria-current={state === "current" ? "step" : undefined}>
              <span className="step-dot">{reached[index] ? <Check size={13} strokeWidth={3} /> : index + 1}</span>
              {label}
            </li>
          );
        })}
      </ol>
      <div className="deal-columns">
        <section className="panel negotiation-panel" data-tour="negotiation">
          <SectionHeading
            title="Riwayat negosiasi"
            description="Agen Producer dan agen Buyer bertukar tawaran. Harga privat masing-masing pihak tidak pernah dikirim ke agen lawan."
            action={<Badge tone="neutral">{apiMode ? "Dijalankan di server" : "Simulasi lokal"}</Badge>}
          />
          {deal.status === "NEEDS_INFORMATION" && (
            <p className="muted-note" role="status">{deal.reason || "Perlu informasi tambahan."}</p>
          )}
          {needsHuman && (
            <div className="review-fields">
              <p role="status">
                {deal.reason || "Negosiasi memerlukan tinjauan manusia."}
              </p>
              {isParty && apiMode && (
                <>
                  <label>
                    Tawaran manual (Rp/kg)
                    <input
                      type="number"
                      min="1"
                      value={manualPrice}
                      disabled={running}
                      onChange={(event) => {
                        setReview(undefined);
                        setActionError("");
                        setManualPrice(event.target.value);
                      }}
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
            running ? (
              <div className="negotiation-empty" role="status">
                <span className="negotiating-agents" aria-hidden="true">
                  <i className="agent-chip producer">P</i>
                  <span className="typing"><b /><b /><b /></span>
                  <i className="agent-chip buyer">B</i>
                </span>
                <h3>Agen sedang saling menawar...</h3>
                <p>Setiap tawaran dicek terhadap batas harga privat di server sebelum dikirim ke pihak lawan.</p>
              </div>
            ) : (
              <div className="negotiation-empty">
                <span>
                  <Handshake size={30} />
                </span>
                <h3>Dua agen siap bernegosiasi</h3>
                <p>Agen akan bertukar maksimal 3 putaran tawaran. Hasilnya tetap harus disetujui kedua perusahaan.</p>
                <button
                  className="button button-primary"
                  disabled={running || !isParty}
                  onClick={runNegotiation}
                >
                  Jalankan negosiasi
                </button>
              </div>
            )
          ) : (
            <>
            <OfferChart entries={deal.entries} agreed={deal.agreedPrice} />
            <div className="agent-feed">
              {deal.entries.map((entry, index) => (
                <div
                  className={`agent-entry ${entry.agent === "Buyer Agent" ? "buyer-entry" : ""}`}
                  style={{ animationDelay: `${index * 140}ms` }}
                  key={`${index}-${entry.tool}`}
                >
                  <span className="agent-avatar">
                    {entry.agent === "System" ? <ShieldCheck size={17} /> : <Bot size={17} />}
                  </span>
                  <div className="agent-message">
                    <div className="agent-meta">
                      <strong>{entry.agent}</strong>
                      <small>{apiMode ? `Pesan ${index + 1}` : `Putaran ${Math.min(index + 1, 3)}`}</small>
                    </div>
                    <p>{entry.text}</p>
                    {entry.price && <span className="offer-pill">Penawaran {rupiah(entry.price)}/kg</span>}
                  </div>
                </div>
              ))}
            </div>
            </>
          )}
          {apiMode && evidence.agreed && (
            <p className="active-note">
              <CheckCircle2 size={16} /> Agen menyepakati syarat versi {deal.termsVersion}.
              {deal.status === "PENDING_APPROVAL" && " Sekarang menunggu persetujuan kedua perusahaan."}
            </p>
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
          <div className="tool-log" data-tour="tool-log">
            <div className="tool-log-head">
              <span>
                <FileText size={16} /> Tool execution log
              </span>
              <Badge tone="neutral">{deal.entries.length} langkah</Badge>
            </div>
            {deal.entries.map((entry, index) => (
              <div className="tool-row" key={`tool-${index}`}>
                <span className="tool-index">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <strong>{entry.tool}</strong>
                  <small>{entry.agent}{!apiMode && " · kalkulasi lokal"}</small>
                </span>
                <CheckCircle2 size={15} />
              </div>
            ))}
          </div>
        </section>
        <aside className="deal-side">
          <section className="panel economics-panel" data-tour="economics">
            <SectionHeading
              title="Rincian ekonomi"
              description={apiMode ? "Dihitung oleh fungsi server, bukan oleh model AI." : "Dihitung dari tabel tarif, bukan oleh model AI."}
            />
            {manual && (
              <section role="status">
                <h3>Tawaran ditolak · belum tersimpan sebagai syarat</h3>
                <CostRows cost={manual} />
              </section>
            )}
            {snapshot && apiMode ? (
              <>
                <h3>{deal.termsVersion === 0 ? "Tinjauan biaya awal" : "Snapshot ekonomi"} · versi {deal.termsVersion}</h3>
                <CostRows cost={snapshot} />
              </>
            ) : demoCost && (hasTerms || (deal.status === "FAILED" && counterPrice != null)) ? (
              <CostRows cost={company.role === "buyer" ? demoCost : { ...demoCost, alternative: undefined, savings: undefined }} />
            ) : (
              <p className="muted-note">Rincian biaya muncul setelah agen mengajukan tawaran pertama.</p>
            )}
            {company.role === "producer" && (
              <p className="private-note">
                <LockKeyhole size={14} /> Harga awal privat Anda: {rupiah(listing.askingPrice)}/kg
              </p>
            )}
          </section>
          <section className="panel approval-panel" data-tour="approval" ref={approvalRef} id="approval">
            <SectionHeading
              kicker="Tinjauan manusia 2 dari 2"
              title="Persetujuan bersama"
              description={deal.termsVersion ? `Syarat versi ${deal.termsVersion}. Deal selesai hanya jika kedua perusahaan menyetujui versi yang sama.` : "Belum ada syarat untuk disetujui."}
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
                    {running ? <span className="button-spinner" aria-hidden="true" /> : <Check size={16} />}
                    {approvedThis ? "Sudah disetujui" : running ? "Menyimpan..." : "Setujui syarat"}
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
                    {approvedThis
                      ? `Persetujuan Anda tersimpan. Menunggu ${otherParty}.${apiMode ? " Halaman ini diperbarui otomatis begitu mereka menyetujui." : ""}`
                      : `${otherParty} sudah menyetujui. Tinggal persetujuan Anda.`}
                  </p>
                )}
                {deal.status === "EXECUTED" && (
                  <div className="deal-done" role="status">
                    <WeaveMotif className="deal-done-weave" cols={6} rows={3} />
                    <span className="deal-done-copy">
                      <strong>Deal selesai</strong>
                      Kedua perusahaan menyetujui syarat versi {deal.termsVersion}. Angka dashboard sudah diperbarui.
                    </span>
                  </div>
                )}
                {apiMode && (
                  <p className="draft-disclaimer" style={{ overflowWrap: "anywhere" }}>
                    {evidence.hash
                      ? `PDF tersimpan menurut server · versi ${deal.termsVersion} · SHA-256 ${evidence.hash}`
                      : "Penyimpanan PDF versi ini belum terkonfirmasi."}
                  </p>
                )}
                <div className="draft-actions">
                  <button className="text-link" disabled={downloading || evidence.voided} onClick={downloadDraft}>
                    <Download size={15} /> {downloading ? "Membuat PDF..." : "Unduh draft MoU/PO"}
                  </button>
                  {deal.status === "PENDING_APPROVAL" && isParty && !revising && (
                    <button
                      className="text-link subtle"
                      disabled={running}
                      onClick={() => {
                        setManualPrice(String(deal.agreedPrice ?? ""));
                        setRevising(true);
                      }}
                    >
                      <RefreshCw size={14} /> Ajukan harga lain
                    </button>
                  )}
                </div>
                {revising && deal.status === "PENDING_APPROVAL" && (() => {
                  const price = Number(manualPrice);
                  const qty = snapshot?.quantity ?? demoCost?.quantity;
                  const delta = qty && price > 0 && deal.agreedPrice ? qty * (price - deal.agreedPrice) : undefined;
                  return (
                    <div className="revise-box">
                      <label>
                        Harga baru (Rp/kg)
                        <input
                          type="number"
                          min="1"
                          inputMode="numeric"
                          autoFocus
                          value={manualPrice}
                          disabled={running}
                          onChange={(event) => {
                            setReview(undefined);
                            setActionError("");
                            setManualPrice(event.target.value);
                          }}
                        />
                      </label>
                      {delta !== undefined && delta !== 0 && (
                        <p className="revise-preview">
                          Total biaya {delta > 0 ? "naik" : "turun"} <strong>{rupiah(Math.abs(delta))}</strong> untuk {number(qty ?? 0)} kg.
                        </p>
                      )}
                      <p className="revise-warning">
                        Mengirim harga baru membuat syarat versi {deal.termsVersion + 1}. Persetujuan yang sudah ada dibatalkan dan kedua pihak perlu menyetujui ulang.
                      </p>
                      <div className="revise-actions">
                        <button
                          className="button button-primary"
                          disabled={running || !(price > 0) || price === deal.agreedPrice}
                          onClick={revise}
                        >
                          {running ? "Mengirim..." : "Kirim harga baru"}
                        </button>
                        <button className="button button-ghost" disabled={running} onClick={() => setRevising(false)}>
                          Batal
                        </button>
                      </div>
                    </div>
                  );
                })()}
                <p className="draft-disclaimer">
                  Draft ini belum merupakan kontrak hukum yang mengikat.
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
              {match && `Skor kecocokan ${match.score}/100 hanya alat bantu prioritas. `} Kualitas fisik belum diverifikasi.
            </span>
          </div>
        </aside>
      </div>
      {hasTerms && isParty && deal.status === "PENDING_APPROVAL" && !approvedThis && !approvalVisible && (
        <div className="approve-bar">
          <span>
            <small>Harga sepakat</small>
            <strong>{rupiah(deal.agreedPrice!)}/kg</strong>
          </span>
          <button
            className="button button-primary"
            onClick={() => {
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              approvalRef.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
              approvalRef.current?.querySelector<HTMLInputElement>(".ack-label input")?.focus({ preventScroll: true });
            }}
          >
            Tinjau dan setujui
          </button>
        </div>
      )}
    </div>
  );
}

function CostRows({ cost }: { cost: Cost }) {
  const { quantity, unitPrice, material, logistics, processing, landed, alternative, savings, producerNetBenefit } = cost;
  return (
    <>
      <div className="econ-row">
        <span>Material ({number(quantity)} kg × {rupiah(unitPrice)})</span>
        <strong>{rupiah(material)}</strong>
      </div>
      <div className="econ-row"><span>Logistik</span><strong>{rupiah(logistics)}</strong></div>
      <div className="econ-row"><span>Sortir / proses tambahan</span><strong>{rupiah(processing)}</strong></div>
      <div className="econ-total"><span>Total landed cost</span><strong>{rupiah(landed)}</strong></div>
      {alternative != null && (
        <div className="econ-compare"><span>Supplier pembanding</span><strong>{rupiah(alternative)}</strong></div>
      )}
      {alternative != null && savings != null && (
        <div className={`savings-box ${savings < 0 ? "negative" : ""}`}>
          <span><Leaf size={16} /> {savings < 0 ? "Lebih mahal dari alternatif" : "Estimasi penghematan"}</span>
          <strong>{rupiah(Math.abs(savings))}</strong>
        </div>
      )}
      {producerNetBenefit != null && (
        <div className="econ-compare"><span>Manfaat bersih Producer</span><strong>{rupiah(producerNetBenefit)}</strong></div>
      )}
    </>
  );
}
