# UI/UX Design Specification — ReWeave

**Tujuan Desain:** Memberikan pengalaman *B2B Industrial Symbiosis Workspace* yang bersih, meyakinkan untuk dewan juri, sangat cepat dioperasikan pada **video demo one-take < 3 menit**, dan selaras dengan aset **Poster Karya (`1080×1350`, 4:5)**.

---

## 1. Brand Identity & Design Tokens

- **Nama & Tagline:** **ReWeave** — *Weaving Industrial Surplus Back Into Value*
- **Arah Visual:** *Clean Industrial Eco-Tech* (terang, kontras tinggi, mudah dibaca pada rekaman layar 720p/1080p dan *screen share* Zoom).
- **Palet Warna Utama:**
  - **Primary (Industrial Emerald):** `#0F766E` / Tailwind `teal-700` (aksi utama, brand accent)
  - **Secondary / Background:** `#F8FAFC` (`slate-50`) dengan permukaan kartu `#FFFFFF` dan border halus `#E2E8F0` (`slate-200`)
  - **Producer Accent (Supply):** `#D97706` (`amber-600`)
  - **Buyer Accent (Demand):** `#2563EB` (`blue-600`)
  - **Semantic Status Colors (Wajib selalu ditemani Ikon + Teks, tidak pernah warna saja):**
    - `EXECUTED` / `AGREED` / `ACTIVE`: Emerald (`#059669`) + Check icon
    - `PENDING_APPROVAL` / `NEEDS_REVIEW`: Amber (`#D97706`) + Clock/Alert icon
    - `FAILED` / `REJECTED` / `NO_MATCH`: Rose (`#E11D48`) + X/ShieldAlert icon
    - `NEGOTIATING` / `PARSING`: Indigo (`#4F46E5`) + Sparkles/Spinner icon
- **Tipografi:** `Plus Jakarta Sans` atau `Inter` untuk UI + `JetBrains Mono` untuk ID transaksi, angka finansial Rupiah, berat (kg), dan **Tool Execution Log**.

---

## 2. Aturan Provenance & Transparansi Data (Wajib di Seluruh UI)

Sesuai PRD §13.3 dan Guidebook hal. 13 & 20, UI **wajib** menyematkan label kecil (*badge*) pada setiap angka/data penting:
- `[Input User]` — Data yang dimasukkan/dikonfirmasi manusia
- `[Ekstraksi AI]` — Data hasil parsing dokumen oleh Gemini/Groq
- `[Estimasi Sistem]` — Ongkir dari tabel tarif sintetis, *savings*, dan estimasi $\text{CO}_2$
- `[Belum Diverifikasi]` — Kualitas material yang belum menjalani uji fisik/sampel
- `[Mode Data Sintetis]` — Banner tipis persisten di header/footer agar juri dan user tahu seluruh profil adalah data fiktif demo.

---

## 3. Global Navigation Shell & Demo Company Switcher

- **Top Header Bar (Sticky):**
  - Kiri: Logo **ReWeave** + badge `B2B Circular Workspace (Demo Mode)`
  - Tengah/Navigasi 4 Menu Utama:
    1. **Dashboard** (`/`)
    2. **Material Requirements** (`/requirements`) *(Buyer)*
    3. **Upload Waste & Listings** (`/listings`) *(Producer)*
    4. **Deal Rooms** (`/deals`) *(All)*
  - Kanan: **Demo Account Switcher Dropdown** (1 klik pindah tanpa password/email verification!):
    - Group *Buyer Accounts (Primary)*: `CV Furnitur Nusantara (Bandung)`, `PT Sofa Nyaman Abadi (Jakarta)`, `UD Kreasi Tekstil (Semarang)`
    - Group *Producer Account*: `PT Tekstil Maju Jaya (Bandung)`
- **Perilaku Switcher:** Mengganti akun aktif langsung memperbarui konteks halaman dan menandai tombol aksi mana yang tersedia untuk peran tersebut (mis. saat aktif sebagai *Buyer*, tombol Approve di sisi *Producer* terkunci dengan keterangan *"Menunggu persetujuan pihak Producer — gunakan Demo Switcher untuk menguji sisi Producer"*).

---

## 4. Spesifikasi Layar per Halaman (4 Halaman Utama)

### Halaman 1: Dashboard & Analytics (`/`)
- **Hero Summary Strip:** Sapaan workspace aktif (nama perusahaan, kota, peran) + 1 tombol CTA cepat sesuai peran (*"Buat Kebutuhan Material"* untuk Buyer / *"Unggah Laporan Limbah"* untuk Producer).
- **4 Kartu KPI Utama:**
  1. **Material Diverted (kg):** Hanya menghitung deal berstatus `EXECUTED` + label `[Aktual Simulasi]`
  2. **Buyer Cost Savings (Rp):** Total penghematan dibanding supplier alternatif pada deal `EXECUTED` + label `[Estimasi Sistem]`
  3. **Producer New Revenue & Avoided Disposal (Rp):** Nilai penjualan deal `EXECUTED`
  4. **Active Deals / Conversion Rate:** Jumlah Deal Room berjalan vs `EXECUTED`
- **Panel Estimasi Dampak $\text{CO}_2$:** Menampilkan estimasi reduksi emisi **hanya** jika deal `EXECUTED` > 0, lengkap dengan tombol info *"Lihat Asumsi & Metodologi"* (menyatakan faktor emisi asumsi yang dipakai agar bebas *greenwashing*).
- **Tabel Aktivitas Deal Terbaru:** Status badge, pasangan perusahaan, volume, harga sepakat, dan tombol langsung `Buka Deal Room`.

### Halaman 2: Material Requirements (`/requirements`) — *Buyer Primary*
- **Daftar Requirement Profile:** Kartu per kebutuhan bahan baku dengan status `ACTIVE` / `PAUSED`, spesifikasi ringkas, dan biaya supplier pembanding (`comparable_alternative_unit_cost`).
- **Form Create / Edit Requirement (Modal/Drawer):**
  - Jenis kain target & alternatif diterima, rentang komposisi (%), kondisi minimal diterima, volume min–maks (kg), kota tujuan & radius (km), kemampuan sortir.
  - Field **Budget Maksimal Rahasia (Rp/kg)** diberi ikon gembok + label *"Privat: Tidak pernah dibagikan ke Producer atau Agent lawan"*.
  - Field **Biaya Supplier Konvensional Pembanding (Rp/kg)** untuk kalkulasi penghematan transparan.
- **Tombol `Find Supply Matches`:** Memicu pencarian listing `ACTIVE` yang cocok dan menampilkan hasil di drawer/panel kanan lengkap dengan skor 5 dimensi dan tombol `Buka Deal Room`.

### Halaman 3: Upload Waste / My Listings (`/listings`) — *Producer*
- **Area Input Cepat (Atas):**
  - Drag & drop area untuk `.pdf` / `.csv` (maks 5 MB)
  - **2 Tombol Preset Demo (Sangat Penting untuk Video One-Take):**
    - `Load Sample A (Katun-Poliester 500kg — Bandung)` *(Skenario Sukses)*
    - `Load Sample B (Kain Terkontaminasi — Grade C)` *(Skenario Gagal/Penolakan)*
  - Tab `Input Manual` sebagai fallback jika parsing gagal.
- **Panel Verifikasi Ekstraksi (Human Checkpoint #1):**
  - Muncul otomatis setelah upload/parse saat status `NEEDS_REVIEW`.
  - Setiap field hasil ekstraksi menampilkan **Confidence Pill** (mis. `96% Tinggi`, `72% Perlu Cek`).
  - Field wajib (jenis, kuantitas, kondisi, kota asal) wajib dikonfirmasi dengan tombol **`Confirm & Activate Listing`**. Tombol `Find Matching Buyers` terkunci selama status masih `NEEDS_REVIEW`.
- **Panel Kandidat Buyer (Setelah `ACTIVE`):**
  - Menampilkan 1–3 perusahaan Buyer lolos *hard filter* (dan catatan jika ada yang gugur filter).
  - Bar breakdown 5 dimensi skor (`Material 30%`, `Quality 25%`, `Quantity 15%`, `Economic 20%`, `Logistics 10%`) + daftar *Gaps / Unverified Factors*.
  - Tombol **`Open Deal Room`** untuk membuat Deal Room baru dan langsung navigasi ke `/deals/[id]`.

### Halaman 4: Deal Room & Approvals (`/deals/[id]`)
Menggunakan **layout 3 kolom responsif (desktop 1280px+)** agar saat direkam video dan di-screenshot untuk Poster, seluruh bukti agentic terlihat dalam 1 layar tanpa banyak scroll:
- **Header Deal Room:** Judul material + Pasangan Perusahaan (Producer ↔ Buyer) + **Status Stepper** (`CREATED → MATCHED → NEGOTIATING → AGREED → PENDING_APPROVAL → EXECUTED` atau badge merah jika `FAILED` / `REJECTED`).
- **Kolom Kiri/Tengah — Agent Negotiation Feed & Tool Log:**
  - Tombol utama **`Run Multi-Agent Negotiation`** (menjalankan 2–3 putaran secara progresif/streaming sehingga pesan Producer Agent dan Buyer Agent muncul berurutan dengan jelas).
  - Setiap gelembung negosiasi menampilkan: Peran Agent, nomor putaran, isi pesan, *structured offer pill* (`Rp/kg`, `kg`, `delivery`, `requested_action`), dan *rationale*.
  - **Collapsible/Inline `Tool Execution Log` Drawer/Tab:** Menampilkan bukti pemanggilan fungsi nyata (`tool_name`, `llm_provider`, `duration_ms`, ringkasan input/output yang aman tanpa secret) — **poin krusial untuk juri!**.
- **Kolom Kanan — Economic Breakdown & Dual HITL Approval:**
  1. **Kartu Economic Feasibility (`terms_version` aktif):**
     - Kuantitas × Harga Material
     - `+ Estimasi Ongkir Antar Kota` (menampilkan nama rute & `tariff_version`)
     - `+ Biaya Sortir / Proses Tambahan`
     - `= Total Landed Cost Buyer` vs `Biaya Supplier Alternatif` → **Sorotan Hijau: `Estimasi Penghematan Buyer (Rp)`**
     - Baris terpisah (*hanya terlihat saat switch ke Producer*): `Producer Net Benefit`.
  2. **Pratinjau & Unduh Draft MoU/PO (PDF):**
     - Aktif setelah status mencapai `AGREED` / `PENDING_APPROVAL`. Tombol `Preview / Download Draft PDF`.
  3. **Panel Dual Human-in-the-Loop Approval:**
     - Checklist kesadaran risiko (contoh: *"Saya memahami estimasi ongkir bersifat indikatif & kualitas fisik perlu konfirmasi sampel"*).
     - Dua status baris terpisah:
       - **Persetujuan Producer (`PT Tekstil Maju Jaya`):** `[Approve]` / `[Reject]` (aktif hanya jika Demo Switcher berada di pihak Producer).
       - **Persetujuan Buyer (`CV Furnitur Nusantara`):** `[Approve]` / `[Reject]` (aktif hanya jika Demo Switcher berada di pihak Buyer).
     - Peringatan otomatis: jika terms diubah setelah satu pihak menyetujui, persetujuan lama otomatis direset.
