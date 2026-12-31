import type { ReactNode } from "react";
import { Check, Clock3, X } from "lucide-react";

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "purple" | "amber" | "red" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const tone = status === "EXECUTED" || status === "ACTIVE" ? "green" : status === "FAILED" || status === "REJECTED" ? "red" : status === "PENDING_APPROVAL" || status === "NEEDS_REVIEW" ? "amber" : "purple";
  const label: Record<string, string> = { NEEDS_INFORMATION: "Perlu informasi", AGREED: "AGREED", EXECUTED: "Selesai", ACTIVE: "Aktif", FAILED: "Gagal", REJECTED: "Ditolak", PENDING_APPROVAL: "Menunggu approval", NEEDS_REVIEW: "Perlu review", NEEDS_HUMAN:"Perlu tinjauan manusia", MATCHED: "Siap negosiasi", PAUSED: "Dijeda" };
  const Icon = tone === "green" ? Check : tone === "red" ? X : Clock3;
  return <Badge tone={tone}><Icon size={12} /> {label[status] ?? status}</Badge>;
}
export function SectionHeading({ kicker, title, description, action }: { kicker?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="section-heading"><div>{kicker && <span className="step-label">{kicker}</span>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>;
}
export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><h3>{title}</h3><p>{description}</p>{action && <div>{action}</div>}</div>;
}
