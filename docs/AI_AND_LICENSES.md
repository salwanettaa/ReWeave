# AI Tools, Models & Open-Source Library Licenses — ReWeave

Dokumen ini disiapkan khusus untuk memenuhi syarat **Tech League 2026** (Proposal Teknis hal. 16, Surat Pernyataan Orisinalitas hal. 12 & 20, dan Pitch Deck hal. 21).  
Bagian dependensi **diperbarui otomatis** oleh `scripts/sync-licenses.mjs` (lewat Git `pre-commit` hook di `.githooks/pre-commit`) dan *workspace rule* AI setiap kali ada penambahan library atau tool baru.

---

## 1. AI Coding Assistants & Spec Tools (Development Time)

| Tool / Platform | Kegunaan Selama Pengembangan | Keterangan / Lisensi |
| :--- | :--- | :--- |
| **Google Antigravity** (Gemini models) | Brainstorming arsitektur, penyusunan spec, *vibe coding*, debugging, dokumentasi | IDE & AI coding assistant (dideklarasikan di Surat Orisinalitas) |
| **OpenSpec CLI (`@fission-ai/openspec` v2.4.2)** | *Spec-driven development* workflow (`explore → propose → apply → archive`) | Open-source (`MIT` License) |
| **OpenAI Codex** | Implementasi CI, pengujian, dan dokumentasi merge checks | AI coding assistant; deklarasikan pada Surat Orisinalitas dan Pitch Deck |
| **Claude Code** (Anthropic, model Claude Opus) | Polesan UI/UX, onboarding tour, notifikasi, revisi harga, landing page `/welcome`, perbaikan bug, verifikasi di production, README, naskah demo, serta kode video promo | AI coding assistant; deklarasikan pada Surat Orisinalitas, Proposal, dan Pitch Deck |
| **GitHub Actions / CodeQL / Dependabot** | CI, analisis keamanan, dan pembaruan dependensi | Layanan GitHub; bukan dependensi runtime |

*(Tambahkan baris baru jika anggota tim lain memakai Cursor, GitHub Copilot, atau ChatGPT.)*

### Aset video promo (di luar aplikasi)

Video promo animasi dibuat di folder terpisah (`ReWeave-video`, bukan bagian dari repo ini dan tidak ikut di-deploy). Video ini adalah ilustrasi, bukan video demonstrasi one-take; angka di dalamnya berasal dari data demo fiktif.

| Tool | Kegunaan | Lisensi |
| :--- | :--- | :--- |
| **Remotion** (`remotion`, `@remotion/cli` 4.0.553) | Menyusun dan merender animasi video dari kode React | Remotion License (Free License untuk perorangan dan organisasi kecil) |
| **`@remotion/google-fonts`** 4.0.553 | Memuat font Plus Jakarta Sans dan JetBrains Mono | `MIT` |
| **`edge-tts`** 7.4.3 dengan suara **Microsoft Edge `id-ID-ArdiNeural`** | *Voice-over* bahasa Indonesia yang dibuat oleh AI (text-to-speech) | `LGPL-3.0-only AND MIT`; suara sintetis, bukan suara anggota tim |

---

## 2. Runtime AI Models & External APIs (Di Dalam Aplikasi)

| Layanan / Model | Peran di ReWeave | Status |
| :--- | :--- | :--- |
| **Google Gemini API (`gemini-3.1-flash-lite`)** | Engine utama Multi-Agent (`function calling` pada `src/lib/server/agent-provider.ts`, dapat di-override via `GEMINI_MODEL`) | Aktif (Primary) |
| **Groq API (`openai/gpt-oss-120b`)** | Cadangan otomatis (*fallback*) apabila Gemini mengalami *rate limit*, error, atau timeout (`GROQ_MODEL`) | Aktif (Fallback) |

---

## 3. Open-Source Libraries & Dependencies (Auto-Synced)

> **Catatan Mekanisme Auto-Update:** Tabel di antara marker di bawah ini diperbarui otomatis setiap kali `git commit` berjalan (via `.githooks/pre-commit` → `node scripts/sync-licenses.mjs`) atau setelah menjalankan `node scripts/sync-licenses.mjs` ketika `package.json` berubah.

<!-- AUTO-SYNC:DEPS-START -->
| Package | Tipe | Versi | Lisensi | Sumber / Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `@fission-ai/openspec` | Global Dev CLI | `2.4.2` | `MIT` | https://github.com/Fission-AI/OpenSpec |
| `@base-ui/react` | Runtime | `1.10.0` | `MIT` | https://base-ui.com |
| `@google/genai` | Runtime | `3.12.0` | `Apache-2.0` | https://github.com/googleapis/js-genai#readme |
| `@prisma/adapter-pg` | Runtime | `7.10.1` | `Apache-2.0` | https://github.com/prisma/orm |
| `@prisma/client` | Runtime | `7.10.1` | `Apache-2.0` | https://www.prisma.io |
| `@supabase/ssr` | Runtime | `0.12.7` | `MIT` | https://github.com/supabase/ssr#readme |
| `@supabase/supabase-js` | Runtime | `2.121.0` | `MIT` | https://github.com/supabase/supabase-js/tree/master/packages/core/supabase-js |
| `class-variance-authority` | Runtime | `0.7.1` | `Apache-2.0` | https://github.com/joe-bell/cva#readme |
| `cn` | Runtime | `0.5.2` | `MIT` | https://github.com/shadcn-ui/cn |
| `csv-parse` | Runtime | `7.0.3` | `MIT` | https://csv.js.org/parse |
| `groq-sdk` | Runtime | `1.6.0` | `Apache-2.0` | github:groq/groq-typescript |
| `lucide-react` | Runtime | `1.96.0` | `ISC` | https://lucide.dev |
| `next` | Runtime | `16.5.3` | `MIT` | https://nextjs.org |
| `pdf-parse` | Runtime | `2.4.5` | `Apache-2.0` | https://mehmet-kozan.github.io/pdf-parse/ |
| `pdfkit` | Runtime | `0.21.0` | `MIT` | http://pdfkit.org/ |
| `pg` | Runtime | `8.23.1` | `MIT` | https://github.com/brianc/node-postgres |
| `react` | Runtime | `19.3.1` | `MIT` | https://react.dev/ |
| `react-dom` | Runtime | `19.3.1` | `MIT` | https://react.dev/ |
| `shadcn` | Runtime | `4.24.1` | `MIT` | https://ui.shadcn.com |
| `tw-animate-css` | Runtime | `1.5.0` | `MIT` | https://github.com/Wombosvideo/tw-animate-css#readme |
| `zod` | Runtime | `4.6.7` | `MIT` | https://zod.dev |
| `@tailwindcss/turbopack` | Dev | `4.3.5` | `MIT` | https://tailwindcss.com |
| `@types/node` | Dev | `24.19.5` | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node |
| `@types/pdfkit` | Dev | `0.17.7` | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/pdfkit |
| `@types/pg` | Dev | `8.23.1` | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/pg |
| `@types/react` | Dev | `19.3.4` | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react |
| `@types/react-dom` | Dev | `19.3.0` | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react-dom |
| `dotenv` | Dev | `18.0.10` | `BSD-2-Clause` | https://github.com/motdotla/dotenv#readme |
| `eslint` | Dev | `10.17.0` | `MIT` | https://eslint.org |
| `eslint-config-next` | Dev | `16.5.3` | `MIT` | https://nextjs.org/docs/app/api-reference/config/eslint |
| `prisma` | Dev | `7.10.1` | `Apache-2.0` | https://www.prisma.io |
| `tailwindcss` | Dev | `4.3.5` | `MIT` | https://tailwindcss.com |
| `tsx` | Dev | `4.23.16` | `MIT` | https://tsx.hirok.io |
| `typescript` | Dev | `5.9.3` | `Apache-2.0` | https://www.typescriptlang.org/ |
<!-- AUTO-SYNC:DEPS-END -->

---

## 4. Riwayat Perubahan Tools & Library

| Tanggal | Aksi / Perubahan | Oleh |
| :--- | :--- | :--- |
| 2026-12-26 | Inisialisasi repo Git, OpenSpec CLI (`2.4.2`), dan tracker otomatis `docs/AI_AND_LICENSES.md` | Netta / Antigravity |
| 2026-12-27 | Codex, GitHub Actions, CodeQL, Dependabot, dan Node.js test runner (tanpa dependensi npm baru) | Codex |
| 2026-12-27 | Inisialisasi kerangka Next.js (`16.5.3`), Tailwind CSS (`4.3.3`), shadcn/ui (`4.24.1`), Prisma (`6.19.3`), `@google/genai`, `groq-sdk`, `zod`, dan modul PDF/CSV | Netta / Antigravity |
| 2026-12-30 | Pembaruan model aktif `agent-provider.ts` ke `gemini-3.1-flash-lite` (primary) dan `openai/gpt-oss-120b` via Groq (fallback) setelah verifikasi endpoint live | Netta / Antigravity |
