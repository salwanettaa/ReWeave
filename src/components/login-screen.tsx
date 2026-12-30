"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Leaf, LogIn, Recycle, ShieldCheck } from "lucide-react";
import { DEMO_ACCOUNT_PASSWORD, demoAccountProfiles, type DemoAccountProfile } from "@/lib/demo-accounts";

export function LoginScreen({
  onLogin,
}: {
  onLogin: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [identifier, setIdentifier] = useState("nusantara@reweave.demo");
  const [password, setPassword] = useState(DEMO_ACCOUNT_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setActiveDemoId(null);
    setSubmitting(true);
    const result = await onLogin(identifier, password);
    setSubmitting(false);
    if (!result.ok) setError(result.error || "Gagal masuk ke akun.");
  }

  async function handleQuickLogin(account: DemoAccountProfile) {
    setError("");
    setIdentifier(account.email);
    setPassword(account.demoPassword);
    setActiveDemoId(account.id);
    setSubmitting(true);
    const result = await onLogin(account.email, account.demoPassword);
    setSubmitting(false);
    setActiveDemoId(null);
    if (!result.ok) setError(result.error || "Gagal masuk ke akun demo.");
  }

  function handlePrefill(account: DemoAccountProfile) {
    setError("");
    setIdentifier(account.email);
    setPassword(account.demoPassword);
  }

  return (
    <div className="login-shell">
      <div className="login-container">
        <header className="login-topbar">
          <div className="brand">
            <span className="brand-mark">
              <Recycle size={23} strokeWidth={2.4} />
            </span>
            <span>
              re<span className="brand-accent">weave</span>
              <small>circular exchange</small>
            </span>
          </div>
          <span className="synthetic-chip">
            <span className="live-dot" /> Tech League 2026 · Akun Demo Sintetis
          </span>
        </header>

        <div className="login-grid">
          <section className="panel login-form-panel">
            <span className="eyebrow">AUTHENTICATED WORKSPACE</span>
            <h1>Masuk ke ReWeave</h1>
            <p className="login-subtitle">
              Masuk sebagai pabrik <strong>Buyer</strong> atau <strong>Producer</strong> untuk mengelola kebutuhan material, negosiasi multi-agent AI, dan persetujuan kontrak ganda.
            </p>

            <form className="login-form" onSubmit={handleSubmit}>
              <label htmlFor="login-identifier">
                Email Perusahaan atau Demo ID
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="contoh: nusantara@reweave.demo"
                  disabled={submitting}
                  required
                />
              </label>

              <label htmlFor="login-password">
                Password
                <div className="password-field">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password akun demo"
                    disabled={submitting}
                    required
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="button button-primary full login-submit" disabled={submitting}>
                <LogIn size={16} />
                {submitting && !activeDemoId ? "Memverifikasi sesi..." : "Masuk ke Workspace"}
              </button>
            </form>

            <div className="login-security-note">
              <ShieldCheck size={16} />
              <span>
                Harga rahasia masing-masing perusahaan terisolasi di server. Seluruh data &amp; kredensial di halaman ini bersifat sintetis untuk pengujian juri dan demo.
              </span>
            </div>
          </section>

          <section className="panel login-demo-panel">
            <div className="login-demo-head">
              <div>
                <span className="eyebrow">DEMO CREDENTIALS</span>
                <h2>Akun Demo Siap Pakai</h2>
                <p>Klik <strong>Masuk Langsung</strong> untuk mencoba peran Buyer atau Producer tanpa registrasi.</p>
              </div>
              <span className="badge badge-purple">
                <KeyRound size={11} /> Pass: {DEMO_ACCOUNT_PASSWORD}
              </span>
            </div>

            <div className="demo-account-list">
              {demoAccountProfiles.map((account) => {
                const isBusy = submitting && activeDemoId === account.id;
                return (
                  <article key={account.id} className="demo-account-card">
                    <div className="demo-account-top">
                      <span className={`avatar ${account.role}`}>{account.initials}</span>
                      <div className="demo-account-meta">
                        <div className="demo-account-title">
                          <strong>{account.name}</strong>
                          <span className={`badge ${account.role === "buyer" ? "badge-purple" : "badge-green"}`}>
                            {account.role === "buyer" ? "Buyer" : "Producer"}
                          </span>
                        </div>
                        <small>{account.city} · {account.scenario}</small>
                      </div>
                    </div>

                    <div className="demo-account-creds">
                      <code>{account.email}</code>
                      <code>{account.demoId}</code>
                    </div>

                    <div className="demo-account-actions">
                      <button
                        type="button"
                        className="button button-outline"
                        disabled={submitting}
                        onClick={() => handlePrefill(account)}
                      >
                        Isi Form
                      </button>
                      <button
                        type="button"
                        className="button button-primary"
                        disabled={submitting}
                        onClick={() => void handleQuickLogin(account)}
                      >
                        {isBusy ? "Masuk..." : "Masuk Langsung"}
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="login-demo-tip">
              <CheckCircle2 size={15} />
              <span>
                Tip uji <strong>Dual Approval</strong>: masuk sebagai <em>PT Tekstil Maju Jaya</em> (Producer) lalu gunakan pengalih akun di pojok kanan atas atau logout untuk menyetujui dari sisi <em>CV Furnitur Nusantara</em> (Buyer).
              </span>
            </div>
          </section>
        </div>

        <footer className="login-footer">
          <span>© 2026 ReWeave · Tech League 2026</span>
          <span>
            <Leaf size={14} /> 100% Data Sintetis
          </span>
        </footer>
      </div>
    </div>
  );
}
