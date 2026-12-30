# Panduan Setup Supabase PostgreSQL & Local/Vercel Runtime — ReWeave

## Login individu

1. Di Supabase, aktifkan Email dengan password. Salin Project URL ke `NEXT_PUBLIC_SUPABASE_URL` dan publishable key ke `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Untuk proyek lama, gunakan `NEXT_PUBLIC_SUPABASE_ANON_KEY` bila publishable key kosong. Jangan gunakan service role, secret key, atau URL Postgres dalam variabel publik.
2. Atur variabel tersebut di lingkungan lokal dan Vercel untuk cakupan yang dipakai. Gunakan proyek pengujian terpisah untuk Preview. Build ulang setelah konfigurasi berubah.
3. Di Authentication ? URL Configuration, isi Site URL dengan origin HTTPS utama Vercel atau domain resmi. Tambahkan URL lengkap dengan path `/auth/callback` untuk masing-masing origin tepercaya di Redirect URLs, termasuk origin lokal sesuai port dev dan domain Preview yang disetujui. Login password langsung membuat sesi. Callback hanya menukar kode PKCE dengan verifier di browser yang sama bila alur PKCE dimulai. UI ini belum memulai OAuth atau magic link.
4. Admin mengatur `app_metadata.reweave_workspace` melalui Supabase Admin API di lingkungan admin terpisah bagi tiap pengguna beremail terkonfirmasi. Pilih satu dari `buyer-nusantara`, `buyer-sofa`, `buyer-kreasi`, atau `producer-maju` sesuai keanggotaan. Cocokkan UUID perusahaan di `src/lib/server/demo-context.ts` dengan data bisnis sebelum memberi akses. Metadata pengguna yang dapat diedit sendiri diabaikan. Tanpa pemetaan valid, akses ditolak.
5. Uji dua akun terpisah, sesi setelah reload, dan logout. Akses anonim ke `/api/workspace` harus menghasilkan 401. Lihat [panduan SSR Supabase](https://supabase.com/docs/guides/auth/server-side/nextjs) dan [pengaturan redirect](https://supabase.com/docs/guides/auth/redirect-urls).

### Data bisnis yang sudah ada

Login tidak mengubah skema, UUID perusahaan, seed, atau migrasi Prisma. Pertahankan database lokal dan buat cadangan sebelum migrasi terpisah. Cache bersama lama `reweave-demo-v1` tetap tersimpan tanpa diimpor otomatis karena pemiliknya belum diketahui. Ekspor salinan dari browser asal dan verifikasi kepemilikan per perusahaan sebelum memindahkan data. Cache sintetis baru memakai `reweave-v2:<userId>:<workspace>`. Gunakan PostgreSQL untuk data bisnis dan pengujian lintas pengguna.


Panduan ini menjelaskan cara menyiapkan database **Supabase PostgreSQL** untuk **ReWeave** (Prisma `7.10.1` + `@prisma/adapter-pg` + Next.js App Router) agar berjalan penuh secara lokal maupun di **Vercel**.

---

## 1. Aturan Penting Sebelum Mulai

1. **Jangan pernah commit `.env` ke Git:** Simpan `DATABASE_URL`, `GEMINI_API_KEY`, dan `GROQ_API_KEY` hanya di `.env` lokal (sudah masuk `.gitignore`) atau di **Environment Variables** dashboard Vercel.
2. **Jangan pakai `prisma db push` ke Supabase bersama:** Selalu gunakan `npx prisma migrate deploy` agar riwayat migrasi di tabel `_prisma_migrations` tetap sinkron dengan folder `prisma/migrations/`.
3. **100% Data Sintetis:** Sesuai aturan kompetisi Tech League 2026 (`docs/rules.md`), isi database hanya dengan seed data sintetis dari `prisma/seed.ts`.

---

## 2. Pahami Perbedaan 2 Port Supabase (`:6543` vs `:5432`)

Di dashboard Supabase (menu **Connect**), tersedia dua jenis connection string yang fungsinya berbeda:

| Jenis Connection String | Port | Dipakai Untuk | Catatan |
| :--- | :--- | :--- | :--- |
| **Transaction Pooler** (`...pooler.supabase.com`) | **`:6543`** | **Runtime aplikasi Next.js** (`.env` lokal untuk `npm run dev`/`start` dan di **Vercel**) | Cocok untuk koneksi serverless & `PrismaPg`. **Jangan dipakai untuk `prisma migrate`**, karena PgBouncer transaction mode akan membuat `prisma migrate` hang saat mengambil *advisory lock*. |
| **Session Pooler** (`...pooler.supabase.com`) atau **Direct Connection** (`db.<project-ref>.supabase.co`) | **`:5432`** | **Migrasi & Seed di terminal** (`npx prisma migrate deploy` & `npx prisma db seed`) | Mendukung koneksi sesi penuh yang dibutuhkan Prisma Migrate. |

---

## 3. Langkah Setup Database Supabase (Pertama Kali)

### Langkah 1 — Salin Connection String dari Supabase
1. Buka project Supabase kamu → klik tombol **Connect** di bagian atas.
2. Salin **Transaction Pooler** (`:6543`) → simpan di `.env` lokal sebagai `DATABASE_URL` untuk runtime aplikasi.
3. Salin **Session Pooler** (`:5432`) atau **Direct Connection** (`:5432`) → akan dipakai sementara di terminal pada Langkah 2.

### Langkah 2 — Jalankan Migrasi & Seed via Port `:5432`
Buka PowerShell di root repo (`ReWeave`), lalu set `DATABASE_URL` sementara **hanya di sesi terminal** (agar file `.env` tetap memakai `:6543`):

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/postgres?sslmode=require"

npx prisma generate
npx prisma migrate status
npx prisma migrate deploy
npx prisma db seed

Remove-Item Env:DATABASE_URL
```

Penjelasan:
- `npx prisma migrate deploy` akan menerapkan 3 migrasi di `prisma/migrations/` secara berurutan:
  1. `20261228000000_initial_schema`
  2. `20261230100000_requirement_processing_cost`
  3. `20261230180000_deal_evidence`
- `npx prisma db seed` akan mengisi 4 perusahaan sintetis (`CV Furnitur Nusantara`, `PT Sofa Nyaman Abadi`, `UD Kreasi Tekstil`, `PT Tekstil Maju Jaya`), akun demo, 3 `MaterialRequirement`, dan tabel tarif logistik (`LogisticsTariff`).
- **Catatan:** Gunakan `npx prisma db seed` (bukan `npm run db:seed` secara langsung) karena `npx prisma db seed` membaca `prisma7.config.ts` yang otomatis memuat `.env`.

### Langkah 3 — Siapkan `.env` untuk Runtime Lokal
Pastikan `.env` di root proyek berisi variabel berikut:

```env
# Runtime menggunakan Transaction Pooler Supabase (:6543)
DATABASE_URL="postgresql://USER:PASSWORD@HOST:6543/postgres?sslmode=require"

# Primary AI Engine (default: gemini-3.1-flash-lite)
GEMINI_API_KEY="your_gemini_api_key"

# Fallback AI Engine (default: openai/gpt-oss-120b via Groq)
GROQ_API_KEY="your_groq_api_key"

# Opsional jika ingin mengganti model default di src/lib/server/agent-provider.ts
# GEMINI_MODEL="gemini-3.1-flash-lite"
# GROQ_MODEL="openai/gpt-oss-120b"
```

### Langkah 4 — Jalankan Aplikasi di Lokal
```powershell
npm run dev
```
Buka `http://localhost:3000`. Jika koneksi Supabase dan seed berhasil, chip status di pojok kanan atas topbar akan menampilkan **`Database API`** (bukan `Data sintetis` atau `API bermasalah`).

---

## 4. Setup Environment Variables di Vercel (Deployment)

Pada **Project Settings → Environment Variables** di Vercel, tambahkan:
- `DATABASE_URL` = URL **Transaction Pooler (`:6543`)** dari Supabase (dengan `?sslmode=require` bila diperlukan oleh project Supabase).
- `GEMINI_API_KEY` = API key Gemini aktif.
- `GROQ_API_KEY` = API key Groq aktif.
- *(Opsional)* `GEMINI_MODEL` dan `GROQ_MODEL` jika ingin override model default.

Build command Vercel memakai `npm run build` (`prisma generate && next build`). Setelah deploy selesai, uji alur demo end-to-end langsung di URL produksi:
1. Masuk dengan akun individu dan periksa perusahaan di Dashboard.
2. Di **Material Sisa** (`/listings`) sebagai Producer (`PT Tekstil Maju Jaya`), klik **Sample A · Potensi cocok** → **Confirm & Activate** → **Find Matching Buyers** → **Open Deal Room**.
3. Di **Deal Room** (`/deals/[id]`), klik **Run Multi-Agent Negotiation**, cek **Tool Execution Log** & **Economic Breakdown**, unduh **Draft MoU/PO (PDF)**, lalu lakukan **Approve** di kedua akun dengan sesi terpisah sampai status menjadi `EXECUTED`.

---

## 5. Troubleshooting Umum

| Gejala | Penyebab | Solusi |
| :--- | :--- | :--- |
| `npx prisma migrate status` / `deploy` hang >30 detik | Menggunakan port Transaction Pooler `:6543` untuk migrasi | Ganti `DATABASE_URL` sementara di terminal ke port **`:5432`** (Session Pooler / Direct) |
| `/api/workspace` atau `/api/analytics` mengembalikan HTTP `500` (`table public.MaterialRequirement does not exist`) | Tabel belum dibuat di Supabase | Jalankan `npx prisma migrate deploy` memakai URL `:5432` |
| Endpoint `/api/deals/[id]/approvals` mengembalikan `409` (`Akun demo belum di-seed`) | Seed data belum masuk ke Supabase | Jalankan `npx prisma db seed` memakai URL `:5432` |
| `agent-run` kembali ke provider `deterministic-demo` | `GEMINI_API_KEY` / `GROQ_API_KEY` kosong, rate limit, atau nama model tidak tersedia pada key tersebut | Cek isi key di `.env`/Vercel dan sesuaikan `GEMINI_MODEL` / `GROQ_MODEL` dengan model yang aktif di akun API kamu |
| Aplikasi hanya memakai `localStorage` (`Data sintetis`) padahal `.env` sudah ada | `DATABASE_URL` tidak terbaca di server (biasanya lupa restart `npm run dev` setelah ubah `.env`) | Restart `npm run dev` agar `.env` terbaru dimuat ulang |
