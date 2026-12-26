# Product Requirements Document (PRD) — ReWeave

**Nama Produk:** ReWeave  
**Versi:** 1.1 (Synced with Tech League 2026 Guidebook & Buyer-Centric Pivot)  
**Tanggal:** 26 Desember 2026  
**Kompetisi:** Tech League 2026 — Cabang *Software Development* (GDG on Campus IPB University)  
**Target Deadline Preliminary:** 6 Januari 2027, 23.59 WIB  

---

## 1. Product Vision & Positioning

### 1.1 Visi Produk
Membantu pabrik manufaktur mendapatkan bahan baku alternatif yang lebih hemat dan tervalidasi dari sisa produksi industri lain (*industrial symbiosis*) melalui kolaborasi **Multi-Agent AI** dengan **kendali penuh manusia (*Human-in-the-Loop*)**.

### 1.2 Problem Statement
1. **Mahalnya bahan baku konvensional:** Pabrik/UKM manufaktur (fokus MVP: **produsen furnitur, sofa, bantal, dan *upholstery***) menghadapi tekanan biaya bahan baku kain baru.
2. **Informasi stok sisa tersebar & tidak terstruktur:** Pabrik tekstil memiliki perca/kain sisa layak pakai yang sering berakhir dibuang atau dijual murah secara acak karena laporannya berupa PDF/CSV internal yang tidak standar.
3. **Risiko kelayakan teknis & ekonomi tersembunyi:** Biaya sortir ulang dan ongkos kirim antar kota sering kali membuat bahan sisa terlihat murah di awal tetapi tidak ekonomis secara *total landed cost*.
4. **Friksi negosiasi B2B:** Pencocokan spesifikasi dan tawar-menawar lintas perusahaan masih manual dan memakan waktu.

### 1.3 Positioning (Bukan Marketplace Biasa)
ReWeave **bukan** *feed* publik atau katalog *e-commerce* tempat pengguna menggulir daftar produk satu per satu. ReWeave adalah **AI-Powered B2B Circular Material Sourcing & Negotiation Workspace**:
- **Buyer (Pelanggan Utama)** cukup mendefinisikan **Material Requirement Profile** (spesifikasi teknis, volume, *budget* rahasia, dan biaya supplier alternatif).
- **Producer (Supply Partner)** mengunggah laporan sisa material (`PDF/CSV`).
- **Dua AI Business Agents** (Producer Agent ⇄ Buyer Agent) dengan konteks privat terpisah otomatis mencocokkan, mengevaluasi kelayakan produksi & logistik, serta bernegosiasi hingga siap ditinjau manusia.

---

## 2. Pelanggan Utama, Persona & Jobs to Be Done

### 2.1 Primary Target Customer (Beachhead)
- **Pelanggan Utama:** **Pabrik/UKM Manufaktur yang Membutuhkan Bahan Baku Sisa (Buyer)** — pada MVP difokuskan ke **Produsen Furnitur, Sofa, Bantal, & Upholstery**.
- **Mitra Pasokan (Supply Side):** **Pabrik Tekstil (Waste Producer)** yang memiliki sisa potongan kain produksi (*cotton, polyester, cotton-poly blend*) dan ingin mengubah biaya pembuangan (*avoided disposal cost*) menjadi pendapatan baru.

### 2.2 Persona & Jobs to Be Done (JTBD)
| Persona | Peran di MVP | Kebutuhan Utama | Jobs to Be Done |
| :--- | :--- | :--- | :--- |
| **Buyer / Procurement & Production Manager** *(Primary)* | Pembuat *Requirement* & peninjau peluang pasokan | Memperoleh bahan baku alternatif berkualitas sesuai standar produksi dengan *total landed cost* lebih rendah dari supplier reguler | "Saat pabrik saya butuh pasokan kain pelapis sofa, saya ingin sistem otomatis mencarikan stok sisa yang cocok, memvalidasi ongkir + biaya sortir, dan menawar harga agar saya hemat biaya tanpa riset manual." |
| **Waste Producer / Factory Ops** | Pemasok laporan sisa material | Mengurangi biaya pembuangan ke TPA dan memonetisasi stok sisa tanpa membocorkan harga minimum ke pasar terbuka | "Saat pabrik saya punya sisa kain 500 kg, saya cukup unggah laporan PDF/CSV dan sistem otomatis menemukan pembeli serius lalu menegosiasikan harga terbaik secara aman." |
| **Approver (Kedua Perusahaan)** | Pengambil keputusan transaksi final | Melihat rincian ekonomi, ketidakpastian kualitas, riwayat negosiasi, dan draf MoU/PO sebelum mengikat komitmen | "Sebelum menyetujui transaksi, saya ingin memastikan angka *landed cost*, syarat kualitas/sampel, dan draf perjanjian sudah transparan dan disetujui kedua pihak." |

---

## 3. Ruang Lingkup MVP & Non-Goals

### 3.1 Prioritas MVP (Target Selesai: 5 Januari 2027)
| Prioritas | Fitur | Deskripsi Singkat |
| :--- | :--- | :--- |
| **P0** | Company Workspace & Demo Switcher | Pemisahan data antar perusahaan + tombol pindah cepat **Demo Buyer ↔ Demo Producer** tanpa hambatan login |
| **P0** | Material Requirement Profile (Buyer) | CRUD kebutuhan bahan baku Buyer (jenis kain, komposisi, kondisi, volume, *budget* maks rahasia, kota/radius, biaya supplier pembanding) + pemicu **Find Supply Matches** |
| **P0** | Waste Document Intake & Review Gate | Upload PDF/CSV + manual fallback + **1-Click Load Sample**, ekstraksi AI terstruktur dengan *confidence score*, dan gerbang wajib konfirmasi manusia (`NEEDS_REVIEW` → `ACTIVE`) |
| **P0** | Two-Stage Matching Service | *Hard filters* deterministik + *weighted compatibility scoring* 5 dimensi beserta alasan & gap spesifikasi |
| **P0** | Multi-Agent Negotiation Room | Negosiasi A2A (Producer Agent ⇄ Buyer Agent) dengan konteks privat terisolasi, *structured offers*, batas 2–3 putaran (hard cap 5), dan **Tool Execution Log** |
| **P0** | Deterministic Economic Engine | Kalkulasi *material value, logistics cost, processing cost, total landed cost, buyer savings,* dan *producer net benefit* di backend (bukan dikarang LLM) |
| **P0** | Draft Agreement PDF & Dual HITL Approval | Generate **Draft MoU/PO (PDF)** dapat diunduh + gerbang persetujuan terpisah dari kedua perusahaan untuk `terms_version` yang sama (`PENDING_APPROVAL` → `EXECUTED`) |
| **P1** | Impact & Provenance Analytics | Dashboard KPI aktual/estimasi/simulasi dengan label sumber data + disclaimer metodologi $\text{CO}_2$ |
| **P1** | Material Repurposing Suggestions | Saran alternatif pemanfaatan material berlabel **Hipotesis / Potential Use Case** |
| **P2** | Multi-Industry & External ERP | Ekspansi ke plastik, kayu, agro, serta integrasi ERP/pembayaran/logistik nyata (pasca-kompetisi) |

### 3.2 Non-Goals MVP
- Tidak memproses pembayaran, *escrow*, atau *checkout* finansial.
- Tidak mengatur armada pengiriman nyata, *live tracking*, atau asuransi.
- Tidak melakukan verifikasi legal KYB perusahaan secara resmi.
- Tidak mengklaim kepastian kualitas material hanya dari PDF (wajib memberi opsi permintaan sampel/inspeksi).
- Tidak menerbitkan kontrak hukum mengikat secara otomatis tanpa persetujuan manusia.
- Tidak menggunakan data perusahaan/orang asli (100% data sintetis/fiktif sesuai Guidebook hal. 13 & 20).

---

## 4. Struktur 4 Halaman Utama (Disinkronkan untuk Demo < 3 Menit)

| Menu / Route | Akses | Komponen Utama |
| :--- | :--- | :--- |
| **1. Dashboard & Analytics** (`/`) | Semua Akun | KPI Buyer (*Active Requirements, Matched Supply, Est. Savings Rp, Material Diverted kg*) & KPI Producer (*Active Listings, New Revenue, Avoided Disposal Cost*), daftar transaksi terbaru, badge **Provenance** (`Aktual` / `Estimasi` / `Simulasi`), dan catatan asumsi faktor emisi $\text{CO}_2$. |
| **2. Material Requirements** (`/requirements`) | Buyer *(Primary)* | Daftar kebutuhan aktif/nonaktif, form tambah/ubah requirement (*material, komposisi, kondisi, volume min/max, budget maks rahasia, kota & radius, biaya alternatif pembanding*), serta tombol **Find Supply Matches** yang menampilkan kandidat listing cocok beserta skor & estimasi penghematan. |
| **3. Upload Waste / My Listings** (`/listings`) | Producer | Unggah PDF/CSV, form manual, serta tombol **1-Click Load Sample** (Skenario A Sukses & Skenario B Gagal/Mismatch). Panel verifikasi ekstraksi AI (*confidence per field*, status `NEEDS_REVIEW` → tombol **Confirm & Activate Listing**), lalu daftar 1–3 kandidat Buyer cocok + tombol **Open Deal Room**. |
| **4. Deal Room & Approvals** (`/deals` & `/deals/[id]`) | Kedua Pihak | Timeline negosiasi real-time Producer Agent ⇄ Buyer Agent, panel **Tool Execution Log** (nama tool, ringkasan input/output, durasi, timestamp, tanpa membocorkan harga rahasia), kartu **Economic Breakdown** deterministik, pratinjau/download **Draft MoU/PO (PDF)**, serta tombol **Approve / Reject** terpisah per perusahaan (*Dual HITL Gate*). |
| **Header Global** | Semua | **Demo Account Switcher** (pindah instan antar **Demo Buyer** & **Demo Producer**), penanda peran aktif, dan banner status **Synthetic Demo Mode**. |

---

## 5. End-to-End User & Agent Flow

### 5.1 Alur Utama (Buyer Sourcing & Producer Intake)
1. **Setup Kebutuhan Buyer:** Buyer (*mis. CV Furnitur Nusantara — Bandung*) memiliki *Requirement Profile* aktif (kain katun/katun-poliester, 300–800 kg, kondisi baik/minor sort, biaya supplier alternatif Rp8.000/kg).
2. **Input Limbah Producer:** Producer (*PT Tekstil Maju Jaya — Bandung/Cimahi*) mengunggah laporan PDF/CSV (atau klik **Load Sample**). `parse_waste_document` mengekstrak material, berat (500 kg), kondisi, dan harga minimum rahasia. Status awal: `NEEDS_REVIEW`.
3. **Human Checkpoint 1 (Data Verification):** Producer memverifikasi field kritis (jenis, kuantitas, kondisi, lokasi) dan klik konfirmasi → status menjadi `ACTIVE`.
4. **Smart Matching (Two-Stage):** Sistem menjalankan *hard filters* + *5-dimension scoring* (`search_matching_buyers`) dan menghasilkan 1–3 kandidat Buyer teratas beserta alasan skor dan gap.
5. **Deal Room & Negosiasi A2A:** Pengguna (dari sisi Producer atau Buyer) membuka Deal Room dan menjalankan siklus agen (`POST /api/deals/[id]/agent-run`):
   - **Putaran 1:** Producer Agent menghitung keuntungan (`calculate_producer_benefit`) dan mengirim penawaran awal (`submit_offer`, mis. Rp5.800/kg).
   - **Putaran 2:** Buyer Agent memanggil `check_production_needs`, menghitung ongkir (`calculate_logistics_cost`) + biaya sortir & total landed cost (`calculate_buyer_total_cost`). Karena harga awal melebihi target optimal, Buyer Agent mengirim `submit_counter_offer` (mis. Rp5.200/kg dengan syarat inspeksi/sortir).
   - **Putaran 3 (Kesepakatan atau Penolakan):** Producer Agent mengevaluasi terhadap batas minimum rahasia dan menyepakati Rp5.200/kg → status `AGREED` (atau menolak/berhenti dengan status `FAILED` / `NEEDS_HUMAN` jika margin negatif atau ongkir terlalu mahal).
6. **Draft & Human Checkpoint 2 (Dual HITL Approval):** Sistem memanggil `generate_contract_draft` untuk membuat PDF MoU/PO pada `terms_version` tertentu dan mengunci status di `PENDING_APPROVAL`.
   - Jika baru 1 pihak klik **Approve**, status tetap `PENDING_APPROVAL`.
   - Jika syarat diubah setelah satu pihak menyetujui, approval sebelumnya otomatis batal (*invalidated*).
   - Hanya setelah **Buyer dan Producer** menekan **Approve** pada `terms_version` yang sama, status berubah menjadi `EXECUTED` dan metrik Dashboard diperbarui.

---

## 6. Acceptance Criteria & Test Scenarios (`AT-01` – `AT-14`)

| ID | Skenario Uji | Ekspektasi Hasil |
| :--- | :--- | :--- |
| `AT-01` | Upload PDF/CSV limbah tekstil lengkap | Field terstruktur + *confidence* tampil; status `NEEDS_REVIEW` hingga Producer konfirmasi |
| `AT-02` | Dokumen rusak/tidak terbaca atau field wajib kosong | Status tetap `NEEDS_REVIEW`; matching diblokir sampai dilengkapi manual |
| `AT-03` | Requirement Buyer cocok material, volume, dan radius | Kandidat muncul dengan total skor + rincian 5 dimensi + alasan |
| `AT-04` | Kondisi/kualitas material di bawah syarat Buyer | Buyer Agent menolak atau meminta sampel/informasi tambahan (`NEEDS_INFORMATION`) |
| `AT-05` | Harga penawaran awal Producer di atas *budget* Buyer | Buyer Agent menghitung landed cost dan mengirim `counter-offer` dalam batas *policy* |
| `AT-06` | Ongkir antar kota membuat *total landed cost* melebihi alternatif | Agent menolak atau meminta penyesuaian syarat dengan rincian angka deterministik |
| `AT-07` | Kedua agent mencapai kesepakatan dalam batas putaran | Status `AGREED`, `EconomicSnapshot` & `AgreementDraft` PDF tersimpan |
| `AT-08` | Baru satu pihak menekan **Approve** | Status tetap `PENDING_APPROVAL`, metrik dashboard **tidak** bertambah |
| `AT-09` | Kedua pihak menekan **Approve** pada `terms_version` sama | Status berubah ke `EXECUTED`; metrik *Material Diverted* & *Savings* bertambah |
| `AT-10` | Syarat penawaran diubah setelah satu pihak Approve | Approval lama otomatis invalidated; kedua pihak wajib menyetujui versi baru |
| `AT-11` | Tidak ada Buyer yang lolos *hard filters* | Status `NO_MATCH` tampil dengan alasan spesifik & saran perbaikan listing |
| `AT-12` | Batas putaran negosiasi tercapai tanpa sepakat | Loop berhenti otomatis; status `FAILED` atau `NEEDS_HUMAN` beserta alasan |
| `AT-13` | Buyer mencoba melihat `asking_price_private` Producer (atau sebaliknya) | Diblokir di API/prompt/UI; harga rahasia tidak pernah bocor |
| `AT-14` | Cek Dashboard saat deal masih `NEGOTIATING` / `PENDING_APPROVAL` | Metrik transaksi selesai hanya menghitung deal berstatus `EXECUTED` |

---

## 7. Skrip Video Demo One-Take (Target 2 Menit 15 Detik — Guidebook Hal. 18)

> **Aturan Wajib Guidebook:** Durasi **90 detik – 3 menit**, minimal **720p**, **one-take berkelanjutan** (tanpa cut tersembunyi), wajib menampilkan alur end-to-end, **tool calling & query DB nyata**, serta **Human-in-the-Loop**.

| Waktu | Aksi di Layar | Poin Penilaian yang Dibuktikan |
| :--- | :--- | :--- |
| **0:00–0:20** | Buka **Dashboard ReWeave** + tunjukkan **Demo Switcher** & **Material Requirements** milik Buyer (*CV Furnitur Nusantara*) | Pelanggan utama jelas (pabrik butuh bahan sisa), bukan katalog manual, tanpa hambatan login |
| **0:20–0:45** | Switch ke Demo Producer → masuk `Upload Waste` → klik **Load Sample (Skenario A)** → lihat hasil ekstraksi AI + klik **Confirm & Activate** → muncul 2–3 kandidat Buyer & skor | Parsing dokumen terstruktur, Human Checkpoint #1 (`NEEDS_REVIEW` → `ACTIVE`), *Two-stage matching* |
| **0:45–1:05** | Buka kandidat dengan jarak jauh/kualitas tidak cocok (**Skenario B Gagal**) → jalankan agen → Buyer Agent menolak karena biaya ongkir/sortir melebihi alternatif | Bukti otonomi rasional: agent tidak memaksakan deal jika tidak ekonomis |
| **1:05–1:40** | Buka kandidat terbaik (**Skenario A Sukses**) di **Deal Room** → jalankan negosiasi A2A (2–3 putaran) → buka **Tool Execution Log** & **Economic Breakdown** | Bukti nyata *tool calling* (Gemini 2.5 Flash + query DB + kalkulasi deterministik) tanpa bocor harga rahasia |
| **1:40–2:10** | Preview/download **Draft MoU/PO (PDF)** → klik **Approve** sebagai Producer (status tetap `PENDING_APPROVAL`) → switch ke Demo Buyer → klik **Approve** → status menjadi `EXECUTED` | **Dual Human-in-the-Loop** berjalan ketat sesuai *terms_version* |
| **2:10–2:25** | Kembali ke **Dashboard** → tunjukkan metrik *Material Diverted* & *Est. Buyer Savings* bertambah lengkap dengan label provenance | Dampak terukur & integritas data |

---

## 8. Roadmap Pengembangan Pasca-Kompetisi
- **Phase 0 (Hackathon MVP — s.d. 6 Jan 2027):** Alur tekstil → furnitur/upholstery end-to-end dengan data sintetis, 2 AI agents, PDF intake & MoU draft, Dual HITL.
- **Phase 1 (Pilot Industri):** Validasi dengan 2–3 UKM furnitur & pabrik tekstil di Jawa Barat, kalibrasi faktor emisi $\text{CO}_2$ terverifikasi, alur pengiriman sampel fisik.
- **Phase 2 (Multi-Industry Expansion):** Ekspansi kategori material (plastik industri, serbuk/potongan kayu, kertas/karton, *agro-byproduct*).
- **Phase 3 (Enterprise Integration):** Integrasi ERP/procurement, quotation logistik real-time, verifikasi KYB, *e-signature*, dan *escrow*.
