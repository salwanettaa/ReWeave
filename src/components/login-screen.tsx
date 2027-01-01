"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { WeaveMotif } from "@/components/weave-motif";

const flow = [
  { step: "01", title: "Producer mengunggah sisa produksi", body: "Laporan PDF atau CSV dibaca, lalu diperiksa manusia." },
  { step: "02", title: "Dua agen saling menawar", body: "Harga dihitung server. Batas harga tiap pihak tetap rahasia." },
  { step: "03", title: "Kedua pabrik menyetujui", body: "Deal selesai hanya jika syarat yang sama disetujui dua pihak." },
];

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
      <section className="login-brand" aria-labelledby="login-headline">
        <Link href="/welcome" className="login-brand-mark" aria-label="ReWeave, tentang produk">
          <BrandMark size={38} className="login-logo" />
          <span>
            re<span className="brand-accent-light">weave</span>
          </span>
        </Link>
        <div className="login-brand-copy">
          <h1 id="login-headline">
            <span className="rise" style={{ animationDelay: "80ms" }}>Sisa produksi satu pabrik,</span>{" "}
            <span className="rise" style={{ animationDelay: "200ms" }}><em>bahan baku</em> pabrik lain.</span>
          </h1>
          <p className="rise" style={{ animationDelay: "320ms" }}>
            ReWeave mencocokkan kain sisa pabrik tekstil dengan kebutuhan produsen furnitur dan upholstery, lalu menghitung biaya sampai pabrik sebelum ada yang setuju.
          </p>
        </div>
        <ol className="login-flow">
          {flow.map((item, index) => (
            <li key={item.step} className="rise" style={{ animationDelay: `${450 + index * 110}ms` }}>
              <span className="login-flow-step">{item.step}</span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.body}</small>
              </span>
            </li>
          ))}
        </ol>
        <WeaveMotif className="login-weave" cols={9} rows={7} />
      </section>

      <main className="login-panel">
        <div className="login-card">
          <h2>Masuk ke workspace</h2>
          <p className="login-subtitle">Gunakan email perusahaan Buyer atau Producer Anda.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="login-identifier">
              Email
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
                  placeholder="Password akun"
                  disabled={submitting}
                  required
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="button button-primary full login-submit" disabled={submitting}>
              {submitting ? <span className="button-spinner" aria-hidden="true" /> : null}
              {submitting ? "Memeriksa akun..." : "Masuk"}
            </button>
          </form>

          <p className="login-access-note">
            Belum punya akun atau lupa password? Akun dibuat dan dipulihkan oleh admin ReWeave untuk tiap perusahaan.
          </p>

          <p className="login-security-note">
            <LockKeyhole size={15} aria-hidden="true" />
            Batas harga tiap perusahaan disimpan di server dan tidak pernah dikirim ke pihak lawan.
          </p>
        </div>
        <footer className="login-footer">© 2026 ReWeave</footer>
      </main>
    </div>
  );
}
