# ReWeave — Synced Product Direction & Competition Blueprint

**Kompetisi:** Tech League 2026 (GDG on Campus IPB University) — Cabang *Software Development*  
**Tema:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*  
**Target Deadline Preliminary:** 6 Januari 2027, 23.59 WIB (Batas Registrasi Reguler: 4 Januari 2027)  
**Target Final (Jika Lolos Top 5):** Pitch Deck 16 Januari 2027 · Presentasi & Live Demo Zoom 17 Januari 2027

---

## 1. Identitas & Positioning Produk

- **Nama Aplikasi:** **ReWeave**
- **Konsep Inti:** Platform *B2B Circular Material Sourcing & Multi-Agent Negotiation* berbasis Simbiosis Industri (bukan *marketplace* katalog manual).
- **Filosofi Nama:** Merajut kembali sisa produksi industri (*industrial surplus/offcuts*) menjadi bahan baku bernilai bagi rantai pasok manufaktur lain.
- **Pelanggan Utama (Primary Target / Beachhead):** **Pabrik & UKM Manufaktur yang Membutuhkan Bahan Baku Alternatif dari Sisa Industri (Buyer)** — pada MVP difokuskan ke **Produsen Furnitur, Sofa, Bantal, & Upholstery**.
  - *Pain Point Utama Buyer:* Biaya bahan baku baru dari supplier konvensional mahal, informasi stok sisa pabrik tekstil tersebar & tidak standar, risiko kualitas/sortir, serta kekhawatiran ongkir membuat *total landed cost* tidak ekonomis.
  - *Value Proposition:* AI mencarikan pasokan kain sisa yang lolos syarat teknis & lokasi, memvalidasi kecocokan produksi, menegosiasikan harga secara otonom dalam batas *budget*, dan menyajikan *Total Landed Cost* vs biaya supplier konvensional secara transparan sebelum manusia menyetujui.
- **Mitra Pasokan (Supply Side / Waste Producer):** Pabrik tekstil menengah/besar yang ingin mengubah beban pembuangan perca (*avoided disposal cost*) menjadi pendapatan baru.

---

## 2. Arsitektur 4 Halaman Utama (Disinkronkan dari Blueprint & PRD)

Agar mudah didemonstrasikan dalam **video one-take maks 3 menit** (Preliminary) dan **live demo 10 menit** (Final), seluruh alur dikemas dalam **4 menu utama** + **Demo Account Switcher** di header:

| Halaman | Akses | Fungsi Utama & Penyesuaian Guidebook |
| :--- | :--- | :--- |
| **1. Dashboard & Analytics** | Semua Akun | Ringkasan metrik bisnis & keberlanjutan (*Active Requirements, Material Listed, Material Diverted, Est. Buyer Savings, Producer New Revenue, Deal Conversion*). Semua angka diberi label provenance (*Aktual / Estimasi / Simulasi*). Klaim $\text{CO}_2$ hanya ditampilkan dengan asumsi/metodologi eksplisit atau berlabel *simulasi berbasis asumsi*. |
| **2. Material Requirements** | Buyer *(Primary)* | Profil kebutuhan bahan baku pabrik: jenis kain, komposisi diterima, kondisi minimum, volume min/maks (kg), *budget* maks rahasia per kg, kota tujuan & radius, kemampuan sortir/proses, serta **biaya supplier alternatif pembanding**. Dilengkapi tombol **Find Supply Matches**. |
| **3. Upload Waste / My Listings** | Producer | Unggah PDF/CSV laporan sisa produksi, form manual *fallback*, serta tombol **1-Click Load Sample Report** untuk demo. Menampilkan hasil ekstraksi AI + *confidence score* per field. Wajib konfirmasi manusia (`NEEDS_REVIEW` → `ACTIVE`) sebelum matching berjalan, lalu menampilkan 1–3 kandidat Buyer + rincian skor kecocokan 5 dimensi. |
| **4. Deal Room & Approvals** | Kedua Pihak | Ruang negosiasi **Producer Agent ⇄ Buyer Agent** (maks 2–3 putaran untuk demo cepat, batas keras maks 3–5 putaran), panel **Tool Execution Log** transparan (input/output/timestamp tanpa membocorkan harga rahasia lawan), **Economic Breakdown** deterministik (*landed cost, logistics, processing, savings*), pratinjau/download **Draft MoU/PO (PDF)**, dan gerbang **Dual Human Approval** (`Approve / Reject`). |
| **Header Global** | Semua | **Demo Company Switcher** untuk berpindah cepat antara akun **Demo Buyer** (mis. *CV Furnitur Nusantara*, *PT Sofa Nyaman Abadi*, *UD Kreasi Tekstil*) dan **Demo Producer** (mis. *PT Tekstil Maju Jaya*) tanpa login email, sehingga juri dapat langsung menguji kedua sisi. |

---

## 3. Arsitektur Multi-Agent AI & Tool Calling

- **Engine AI:** **Gemini 2.5 Flash** (*Function Calling* + pembacaan dokumen PDF) dengan **Groq API (Llama 3.3 70B)** sebagai cadangan otomatis (*fallback*), plus penanganan error yang ramah saat batas kuota tercapai.
- **Prinsip Keamanan & Keandalan Agent:**
  1. **Pemisahan Konteks Privat:** `asking_price_private` milik Producer dan `max_price_private` milik Buyer tidak pernah masuk ke prompt atau UI pihak lawan.
  2. **Kalkulasi Deterministik:** Semua angka harga, ongkir antar kota, biaya sortir, *total landed cost*, dan *savings* dihitung fungsi backend (bukan dikarang LLM).
  3. **Batasan Putaran & Stop Condition:** Negosiasi dibatasi putaran agar tidak *infinite loop* dan menghasilkan status eksplisit (`AGREED`, `FAILED`, `NEEDS_INFORMATION`, atau `NEEDS_HUMAN`).
  4. **Dual Human-in-the-Loop (HITL):** Status hanya berubah ke `EXECUTED` apabila kedua perusahaan menyetujui `terms_version` yang sama. Perubahan terms membatalkan approval sebelumnya.

### Core Tool Set (Terlihat di Tool Execution Log UI)
- **Producer Agent:** `parse_waste_document`, `search_matching_buyers`, `calculate_producer_benefit`, `submit_offer`
- **Buyer Agent:** `check_production_needs`, `calculate_logistics_cost`, `calculate_buyer_total_cost`, `submit_counter_offer` (atau `request_sample_or_inspection` / `close_negotiation`)
- **Shared System (HITL-gated):** `generate_contract_draft` (PDF MoU/PO setelah `AGREED`), `finalize_deal_execution` (setelah dual approval → update metrik & catat *audit/webhook event*)

---

## 4. Checklist Deliverables & Aturan Ketat Guidebook

### A. Pembagian Peran Tim (4 Orang)
- **Netta (Team Leader):** Koordinasi jadwal menuju 6 Jan 2027, Surat Pernyataan Orisinalitas, *submission*, & peran teknis *(tentukan setelah pilih tech stack)*.
- **Kalya:** **Proposal Teknis** + peran teknis pendukung (seed data sintetis, QA/test scenarios, dokumentasi).
- **Alex:** **Poster Karya** + peran teknis pendukung (UI/UX & frontend komponen).
- **Erick:** **Video Demonstrasi** + peran teknis pendukung (modul upload/PDF & alur demo).
*(Catatan Guidebook hal. 22 & 24: Seluruh anggota wajib memahami kode sumber, arsitektur, dan logika agen AI untuk sesi tanya jawab Final.)*

### B. Proposal Teknis — Untuk Kalya (Guidebook Hal. 16)
- **Cover:** Wajib menggunakan template resmi (`ipb.link/cover-proposal-tech-league`).
- **Format:** Times New Roman (14 judul, 12 isi), spasi 1,5, rata kiri-kanan (*justified*), A4 portrait, margin kiri 4 cm / atas-kanan-bawah 3 cm.
- **Batas Halaman:** Maks **10 halaman isi** + Daftar Pustaka IEEE (maks 1 hal) + Lampiran (maks 5 hal; wajib 3–6 screenshot aplikasi berjalan + potongan kode maks 10 baris/blok *Courier New 10 pt*).
- **Penamaan File:** `SoftDev_Nama Tim_Nama Ketua Tim_Proposal.pdf` (maks 10 MB).
- **Wajib Konsisten:** Pastikan narasi Bab B & C berfokus pada **Pabrik Buyer (furnitur/upholstery) yang membutuhkan bahan baku alternatif**, serta jumlah halaman aplikasi (4 halaman utama) sesuai dengan aplikasi aktual.

### C. Poster Karya — Untuk Alex (Guidebook Hal. 18)
- **Format:** Potret **4:5**, resolusi **`1080 × 1350` px**, `.jpg`/`.png` maks 5 MB.
- **Konten Wajib:** Identitas tim, judul karya (**ReWeave**), arsitektur/fitur utama, visual UI aplikasi nyata, dan **QR Code** menuju preview karya (video/repo/live app) tanpa login yang aktif minimal hingga **19 Januari 2027**.
- **Penamaan File:** `SoftDev_Nama Tim_Nama Ketua Tim_Poster`.

### D. Video Demonstrasi — Untuk Erick (Guidebook Hal. 18)
- **Durasi:** **90 detik – 3 menit** (di luar rentang kena pengurangan 5 poin; **jangan** ikuti skrip 6 menit di PRD awal).
- **Teknik:** Resolusi minimal **720p**, rekaman layar **one-take berkelanjutan** (tanpa potongan yang menyembunyikan error), menggunakan **data sintetis/dummy**.
- **Urutan Wajib:** Alur end-to-end (Buyer requirement + Upload limbah → konfirmasi review → matching → negosiasi 2 agen dengan **tool calling & query DB terlihat** → economic breakdown → **Dual HITL approval** → dashboard terupdate) + idealnya tunjukkan 1 skenario *counter-offer* / *deal ditolak* secara singkat.
- **Akses:** YouTube (*Unlisted*) atau Google Drive (*Anyone with the link can view*), aktif min. hingga **19 Januari 2027, 23.59 WIB**.

### E. Repositori, Live App, & Orisinalitas (Guidebook Hal. 17, 19–21)
- **Repo Publik (GitHub/GitLab):** Wajib memuat `README.md` dengan 9 bagian (header, key features, tech stack, system prerequisites, environment variables, getting started, usage example, demo credentials, license & acknowledgments).
- **Live Deployment:** Aktif minimal hingga **19 Januari 2027** (disarankan sampai Awarding **30 Januari 2027**), dapat diakses **tanpa hambatan login** atau disertai akun demo jelas.
- **Kepatuhan AI & Data:** 100% data perusahaan/orang fiktif; seluruh *AI coding tools* & *LLM API* serta daftar *library + lisensi* **wajib dideklarasikan** di Surat Pernyataan Orisinalitas, Proposal, dan Pitch Deck (pelanggaran = diskualifikasi).
