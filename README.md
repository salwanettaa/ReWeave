# ReWeave — AI-Powered B2B Circular Material Sourcing & Multi-Agent Negotiation

**ReWeave** adalah platform *B2B Industrial Symbiosis* berbasis **Multi-Agent AI** yang mempertemukan pabrik manufaktur yang membutuhkan bahan baku alternatif (**Buyer** — fokus MVP: produsen furnitur, sofa, bantal, & *upholstery*) dengan pabrik penghasil material sisa (**Waste Producer** — fokus MVP: pabrik tekstil) melalui pencocokan otomatis, negosiasi antar-agen AI, kalkulasi ekonomi deterministik, dan persetujuan **Dual Human-in-the-Loop (HITL)**.

> **Kompetisi:** Tech League 2026 (GDG on Campus IPB University) — Cabang *Software Development*  
> **Tema:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*  
> **Demo:** https://re-weave-pied.vercel.app (akun demo dibagikan terpisah kepada juri)  
> **Status:** Empat halaman terhubung ke PostgreSQL lewat API server, dengan login individu Supabase per perusahaan. Agen negosiasi memilih tool lewat Gemini dengan fallback Groq bila API key dikonfigurasi; harga, batas privat, dan biaya selalu diputuskan fungsi server. Tanpa `DATABASE_URL`, aplikasi berjalan sebagai demo lokal di browser.

---

## Key Features

1. **Dashboard & Provenance Analytics (`/`):** Ringkasan metrik bisnis dan keberlanjutan (*Material Diverted*, *Estimated Buyer Cost Savings*, *Producer New Revenue*, dan rasio konversi deal) hanya dari transaksi berstatus `EXECUTED`, lengkap dengan label *data provenance* (`Input User`, `Ekstraksi AI`, `Estimasi Sistem`, `Belum Diverifikasi`) serta asumsi eksplisit dampak $\text{CO}_2$.
2. **Material Requirements — Buyer Workspace (`/requirements`):** Halaman utama bagi pabrik Buyer untuk mendefinisikan kebutuhan bahan baku (*jenis kain, komposisi, kondisi, volume min/max, kota & radius, biaya supplier konvensional pembanding, serta budget maksimum rahasia*) dan memicu pencarian pasokan (**Find Supply Matches**).
3. **Waste Upload, AI Extraction & Review Gate (`/listings`):** Sisi Producer mengunggah laporan sisa material (`PDF`/`CSV`) atau memuat contoh data (**1-Click Load Sample**), diperiksa ekstraksinya beserta *confidence score*, dan wajib melewati konfirmasi manusia (`NEEDS_REVIEW` → `ACTIVE`) sebelum *two-stage matching* (hard filter + 5-dimension compatibility scoring) berjalan.
4. **Deal Room, Tool Execution Log & Dual HITL Approval (`/deals/[id]`):**
   - **Negosiasi A2A Terisolasi:** Producer Agent dan Buyer Agent bernegosiasi 2–3 putaran (maks keras 5) tanpa pernah membocorkan `asking_price_private` maupun `max_price_private` ke pihak lawan.
   - **Kalkulasi Ekonomi Deterministik:** Seluruh nilai material, estimasi ongkir antar kota, biaya sortir, *total landed cost*, dan penghematan dihitung oleh fungsi backend deterministik (bukan dikarang LLM).
   - **Transparansi Tool Calling:** Panel *Tool Execution Log* menampilkan nama tool, penyedia LLM, durasi, dan ringkasan input/output yang telah disanitasi.
   - **Draft MoU/PO (PDF) & Dual Approval:** Transaksi baru berstatus `EXECUTED` setelah **kedua perusahaan** menekan *Approve* pada `terms_version` yang sama.
5. **Login individu** dengan [Supabase Auth](docs/SUPABASE_SETUP.md#login-individu).

---

## Tech Stack (Target Implementasi MVP)

- **Frontend & Backend Fullstack:** Next.js (App Router, TypeScript), Tailwind CSS, shadcn/ui
- **Database & ORM:** PostgreSQL (Supabase / Neon) + Prisma ORM
- **AI Engine & Failover:** Google Gemini 2.5 Flash (`@google/genai` — *function calling* & ekstraksi dokumen) dengan failover otomatis ke Groq API (`llama-3.3-70b-versatile`)
- **Validasi & Dokumen:** Zod (validasi skema & output tool), PDF/CSV parser, dan generator Draft MoU/PO PDF
- **Workflow & Spec Management:** OpenSpec CLI (`@fission-ai/openspec` v2.4.2) + Git hooks

Rincian spesifikasi tersimpan di folder [`docs/`](./docs):
- [`docs/IMPLEMENTATION_STATUS.md`](./docs/IMPLEMENTATION_STATUS.md) — current implementation, remaining PRD work, and verification
- [`docs/prd.md`](./docs/prd.md) — Product Requirements Document & skenario uji (`AT-01`–`AT-14`)
- [`docs/architecture.md`](./docs/architecture.md) — Arsitektur sistem, kepemilikan modul 4 anggota, & kontrak API
- [`docs/schema.md`](./docs/schema.md) — 14 entitas DB, state machines, & paket seed data sintetis
- [`docs/design.md`](./docs/design.md) — Sistem desain UI/UX, token warna, & layout 4 halaman
- [`docs/rules.md`](./docs/rules.md) — Guardrails agentic, keamanan privasi, & kepatuhan Guidebook
- [`docs/AI_AND_LICENSES.md`](./docs/AI_AND_LICENSES.md) — Tracker otomatis AI tools & lisensi library

---

## System Prerequisites

- **Node.js:** `v24` LTS untuk pengembangan dan CI
- **npm:** `v10+`
- **Git:** `v2.40+`
- **Database:** PostgreSQL instance (lokal, Supabase, atau Neon) *(untuk fase aplikasi)*
- **API Keys:**
  - Google AI Studio API Key (Gemini 2.5 Flash)
  - Groq API Key (Llama 3.3 70B fallback)
- **OpenSpec CLI (Opsional untuk kontributor spec):** `npm install -g @fission-ai/openspec@latest`

---

## Environment Variables

Setelah proyek aplikasi Next.js diinisialisasi, buat file `.env` di root berdasarkan `.env.example` (jangan pernah commit `.env` ke Git):

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/reweave?schema=public"
GEMINI_API_KEY="your_gemini_api_key"
GROQ_API_KEY="your_groq_api_key"
```

---

## Getting Started

### 1. Setup Repository & Auto-License Hook (Berlaku Sekarang)

```bash
git clone https://github.com/salwanettaa/ReWeave.git
cd ReWeave

# Aktifkan Git pre-commit hook agar docs/AI_AND_LICENSES.md otomatis sinkron saat commit
git config core.hooksPath .githooks

# Cek root OpenSpec & sinkronisasi lisensi manual
openspec list
node scripts/sync-licenses.mjs
```

### 2. Setup Aplikasi (Setelah Fase Scaffold Next.js + Prisma Selesai)

> **Catatan:** Kerangka `src/` dan `prisma/` telah tersedia. Fitur baru mengikuti OpenSpec dan kepemilikan modul di `docs/architecture.md`.

```bash
npm ci
npx prisma generate
npm run dev
```

Aplikasi akan berjalan di `http://localhost:3000`.

---

## Akun dan data

Setiap akun individu terikat ke satu workspace perusahaan lewat metadata Supabase, jadi pendaftaran mandiri dan reset password sengaja tidak disediakan: akun dibuat dan dipulihkan oleh admin. Dual approval membutuhkan dua akun (Buyer dan Producer) pada database yang sama. Tanpa database, data demo disimpan di browser, terpisah per pengguna dan perusahaan.

## Testing and CI

The application includes a synthetic browser demo plus a 14-model PostgreSQL schema and initial migration. Use Node.js 24 and install exactly the locked dependencies. `db:validate` needs a PostgreSQL-shaped `DATABASE_URL`; a placeholder is sufficient for schema validation, while migration and integration checks need a real PostgreSQL instance:

```bash
npm ci
npm run lint
npm run typecheck
npm run db:validate
npm run db:generate
npm run test:unit:coverage
npm run build
npm run test:smoke
```

GitHub Actions runs these checks on pull requests targeting `main` and pushes to `main`, together with npm audit, CodeQL, and PostgreSQL 16 migration/integration checks. A local integration run requires a dedicated PostgreSQL database named `reweave_ci`, user `reweave_ci`, on localhost port 5432 and a matching `DATABASE_URL`; run `npm run db:migrate:ci` then `npm run test:integration`. The guard refuses other databases. The Prisma schema and initial migration are checked in. Before applying the migration to a team database, confirm its existing schema and migration history with its owner, set `DATABASE_URL` in `.env`, then run `npm run db:migrate:deploy`.

See [CI and merge checks](./docs/CI_AND_PRODUCTION.md) for required branch protection settings. Vercel deployment is managed separately.

## Alur Demo End-to-End

Panduan naratif untuk video dan juri ada di [`docs/demo-script.md`](./docs/demo-script.md).

1. Masuk sebagai **Producer** (PT Tekstil Maju Jaya, Cimahi). Tur singkat muncul sekali di tiap halaman; tombol **?** di topbar membukanya lagi.
2. Di **Material Sisa** (`/listings`), unggah laporan PDF/CSV atau pilih **Sample A**. Periksa tiap field beserta tingkat keyakinannya, lalu konfirmasi (tinjauan manusia 1 dari 2).
3. Pilih kandidat Buyer (mis. CV Furnitur Nusantara, skor 98/100), lalu **Buka deal room**.
4. Di **Deal Room** (`/deals/[id]`), klik **Jalankan negosiasi**. Grafik *Pergerakan harga*, feed percakapan agen, *Tool execution log*, dan rincian biaya dari server tampil di satu halaman. Harga bisa direvisi lewat **Ajukan harga lain**; revisi membuat versi syarat baru dan membatalkan persetujuan lama.
5. Centang pernyataan inspeksi, klik **Setujui syarat**, lalu keluar.
6. Masuk sebagai **Buyer** (CV Furnitur Nusantara). Lonceng notifikasi memberi tahu bahwa Producer sudah menyetujui. Setujui versi syarat yang sama; status menjadi `EXECUTED` dan dashboard serta checklist *Langkah berikutnya* diperbarui.

---

## Login individu

Ikuti [konfigurasi Supabase Auth](docs/SUPABASE_SETUP.md#login-individu) sebelum masuk dengan email terverifikasi dan password.

## License & Acknowledgments

### Tim Pengembang (Tech League 2026)
- **Salwanetta Jauza Yumna (Netta)** — Team Leader · Multi-Agent Core, Deterministic Engine, & Integrasi
- **Kalya** — Proposal Teknis · Modul Buyer Requirements, Seed Data Sintetis, & QA
- **Alex** — Poster Karya · UI/UX Shell, Demo Switcher, & Dashboard Analytics
- **Erick** — Video Demonstrasi · Modul Waste Upload/Extraction, PDF Draft, & Dual Approval

### Lisensi & Deklarasi AI
- Daftar lengkap library *open-source*, versi, lisensi, serta deklarasi alat bantu AI selama pengembangan (*Google Antigravity*, *OpenSpec CLI*, *OpenAI Codex*, *Claude Code*) dan model AI runtime (*Gemini 2.5 Flash*, *Groq Llama 3.3 70B*) dicatat dan diperbarui otomatis di [`docs/AI_AND_LICENSES.md`](./docs/AI_AND_LICENSES.md).
- Seluruh data perusahaan, pengguna, dokumen laporan limbah, dan tarif logistik dalam repositori ini adalah **data sintetis/fiktif** untuk keperluan kompetisi **Tech League 2026 — GDG on Campus IPB University**.
