"use client";

import { useState } from "react";
import { Eye, EyeOff, Leaf, LogIn, Recycle, ShieldCheck } from "lucide-react";

export function LoginScreen({
  onLogin,
}: {
  onLogin: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const result = await onLogin(identifier, password);
    setSubmitting(false);
    if (!result.ok) setError(result.error || "Gagal masuk ke akun.");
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
            <span className="live-dot" /> Workspace B2B · Data Sintetis
          </span>
        </header>

        <div style={{ maxWidth: 520, margin: "32px auto" }}>
          <section className="panel login-form-panel">
            <span className="eyebrow">PORTAL PERUSAHAAN</span>
            <h1>Masuk ke ReWeave</h1>
            <p className="login-subtitle">
              Masuk sebagai pabrik <strong>Buyer</strong> atau <strong>Producer</strong> untuk mengelola kebutuhan material, negosiasi multi-agent AI, dan persetujuan kontrak ganda.
            </p>

            <form className="login-form" onSubmit={handleSubmit}>
              <label htmlFor="login-identifier">
                Email individu
                <input
                  id="login-identifier"
                  type="email"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nama@perusahaan.com"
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
                    placeholder="Masukkan password akun"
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
                {submitting ? "Memverifikasi sesi..." : "Masuk ke Workspace"}
              </button>
            </form>

            <div className="login-security-note">
              <ShieldCheck size={16} />
              <span>
                Harga minimum dan anggaran maksimal tiap perusahaan terisolasi di server. Seluruh profil perusahaan, dokumen, dan transaksi pada lingkungan ini menggunakan data sintetis.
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
