# AI Tools, Models & Open-Source Library Licenses — ReWeave

Dokumen ini disiapkan khusus untuk memenuhi syarat **Tech League 2026** (Proposal Teknis hal. 16, Surat Pernyataan Orisinalitas hal. 12 & 20, dan Pitch Deck hal. 21).  
Bagian dependensi **diperbarui otomatis** oleh `scripts/sync-licenses.mjs` (lewat Git `pre-commit` hook di `.githooks/pre-commit`) dan *workspace rule* AI setiap kali ada penambahan library atau tool baru.

---

## 1. AI Coding Assistants & Spec Tools (Development Time)

| Tool / Platform | Kegunaan Selama Pengembangan | Keterangan / Lisensi |
| :--- | :--- | :--- |
| **Google Antigravity** (Gemini models) | Brainstorming arsitektur, penyusunan spec, *vibe coding*, debugging, dokumentasi | IDE & AI coding assistant (dideklarasikan di Surat Orisinalitas) |
| **OpenSpec CLI (`@fission-ai/openspec` v2.4.2)** | *Spec-driven development* workflow (`explore → propose → apply → archive`) | Open-source (`MIT` License) |

*(Tambahkan baris baru jika anggota tim lain memakai Cursor, GitHub Copilot, Claude Code, atau ChatGPT.)*

---

## 2. Runtime AI Models & External APIs (Di Dalam Aplikasi)

| Layanan / Model | Peran di ReWeave | Status |
| :--- | :--- | :--- |
| **Google Gemini API (`gemini-2.5-flash`)** | Engine utama Multi-Agent (Producer Agent & Buyer Agent *function calling* + ekstraksi dokumen PDF/CSV) | Direncanakan (Primary) |
| **Groq API (`llama-3.3-70b-versatile`)** | Cadangan otomatis (*fallback*) apabila Gemini mengalami *rate limit* atau timeout | Direncanakan (Fallback) |

---

## 3. Open-Source Libraries & Dependencies (Auto-Synced)

> **Catatan Mekanisme Auto-Update:** Tabel di antara marker di bawah ini diperbarui otomatis setiap kali `git commit` berjalan (via `.githooks/pre-commit` → `node scripts/sync-licenses.mjs`) atau setelah menjalankan `node scripts/sync-licenses.mjs` ketika `package.json` berubah.

<!-- AUTO-SYNC:DEPS-START -->
| Package | Tipe | Versi | Lisensi | Sumber / Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `@fission-ai/openspec` | Global Dev CLI | `2.4.2` | `MIT` | https://github.com/Fission-AI/OpenSpec |
| *(Menunggu inisialisasi `package.json` aplikasi)* | — | — | — | Akan terisi otomatis saat dependensi proyek dipasang |
<!-- AUTO-SYNC:DEPS-END -->

---

## 4. Riwayat Perubahan Tools & Library

| Tanggal | Aksi / Perubahan | Oleh |
| :--- | :--- | :--- |
| 2026-12-26 | Inisialisasi repo Git, OpenSpec CLI (`2.4.2`), dan tracker otomatis `docs/AI_AND_LICENSES.md` | Netta / Antigravity |
