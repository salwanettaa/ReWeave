# System & Multi-Agent Architecture — ReWeave

**Tech Stack Target (Vibe-Coding Optimized — 1 Repo, 1 Deployment):**
- **Framework:** Next.js 15+ (App Router, TypeScript) + Tailwind CSS + shadcn/ui
- **Database & ORM:** PostgreSQL (Supabase / Neon) + Prisma ORM
- **AI Engine:** Google Gemini 2.5 Flash (`@google/genai` — native function calling & PDF/structured extraction) dengan failover otomatis ke **Groq API (`llama-3.3-70b-versatile` via `groq-sdk`)**
- **Document Processing & PDF:** `pdf-parse` / Gemini multimodal PDF intake + `csv-parse` untuk input CSV + `@react-pdf/renderer` atau `pdfkit` untuk generate **Draft MoU/PO (PDF)**
- **Validation:** `zod` untuk seluruh request API, output ekstraksi AI, dan argumen *tool calling*
- **Deployment:** Vercel (wajib aktif tanpa hambatan login minimal hingga **19–30 Januari 2027** sesuai Guidebook hal. 17 & 21)

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    UI["Next.js App Router UI (4 Halaman + Demo Switcher)"]
    API["Next.js Route Handlers (/api/*) + Zod Validation"]
    
    subgraph Core["Backend Core (Deterministic & Isolated)"]
        MATCH["Matching Engine (Hard Filter + 5-Dim Scoring)"]
        ECON["Economic & Logistics Engine (Pure Functions)"]
        STATE["Deal State Machine & Dual HITL Gate"]
        PDF["PDF Intake & MoU/PO Draft Generator"]
    end

    subgraph Agents["Multi-Agent Orchestrator (A2A Loop)"]
        PA["Producer Agent (Prompt + Private Context + 4 Tools)"]
        BA["Buyer Agent (Prompt + Private Context + 4 Tools)"]
        LLM["LLM Gateway: Gemini 2.5 Flash -> Groq Llama 3.3 70B Fallback"]
    end

    DB[("PostgreSQL (Prisma ORM)")]

    UI --> API
    API --> Core
    API --> Agents
    PA <-->|"Structured Offer / Counter-Offer"| BA
    PA --> LLM
    BA --> LLM
    PA --> Core
    BA --> Core
    Core --> DB
    Agents -->|"ToolExecutionLog & AgentMessage"| DB
```

### Prinsip Pemisahan Tanggung Jawab (*Separation of Concerns*)
1. **LLM tidak pernah menghitung uang atau ongkir sendiri:** Semua nilai rupiah, ongkir, *landed cost*, *savings*, dan skor kecocokan dihitung fungsi deterministik TypeScript (`src/lib/engine/`).
2. **Backend mengontrol isolasi konteks:** Producer Agent hanya diberi `asking_price_private` dan data publik Buyer; Buyer Agent hanya diberi `max_price_private` dan data listing yang boleh dibagikan.
3. **Backend menegakkan state machine:** Agent tidak dapat menulis langsung status `EXECUTED` ke DB—hanya endpoint `/api/deals/[id]/approvals` yang boleh memicu transisi ke `EXECUTED` setelah dua entri `Approval` valid ditemukan.

---

## 2. Pembagian Struktur Folder (4-Person Vibe Coding Map)

Pembagian folder disusun secara vertikal agar 4 anggota tim dapat bekerja paralel dengan konflik Git minimal:

```text
ReWeave/
├── docs/
│   ├── prd.md / architecture.md / schema.md / design.md / rules.md
│   ├── PROJECT_DIRECTION.md
│   └── AI_AND_LICENSES.md          # Log otomatis AI tools & lisensi library (auto-sync)
├── scripts/
│   └── sync-licenses.mjs           # Auto-sync package.json -> docs/AI_AND_LICENSES.md
├── prisma/
│   ├── schema.prisma               # [Netta] Database schema sesuai docs/schema.md
│   └── seed.ts                     # [Kalya] 3-5 Buyer, 1-2 Producer, tarif ongkir, sample scenarios
├── public/
│   └── samples/                    # [Kalya] 2 file PDF/CSV limbah sintetis (Sukses & Gagal)
└── src/
    ├── types/
    │   └── contracts.ts            # [Netta] Shared DTOs, Zod schemas, enums (Contract-First)
    ├── lib/
    │   ├── db.ts                   # [Netta] Prisma client singleton
    │   ├── ai/
    │   │   ├── gateway.ts          # [Netta] Gemini 2.5 Flash + Groq fallback wrapper
    │   │   ├── producer-agent.ts   # [Netta] Producer Agent prompt, tools, turn handler
    │   │   └── buyer-agent.ts      # [Netta] Buyer Agent prompt, tools, turn handler
    │   ├── engine/
    │   │   ├── matching.ts         # [Netta] Hard filters & 5-dimension compatibility scoring
    │   │   ├── economics.ts        # [Netta] Landed cost, logistics tariff, buyer savings, net benefit
    │   │   └── state-machine.ts    # [Netta] Listing & DealRoom state transition guards
    │   └── documents/
    │       ├── parser.ts           # [Erick] PDF/CSV extraction + confidence scoring
    │       └── contract-pdf.ts     # [Erick] Generator Draft MoU/PO (PDF)
    ├── components/
    │   ├── layout/                 # [Alex] AppShell, Sidebar/Navbar, DemoSwitcher, SyntheticBanner
    │   ├── dashboard/              # [Alex] KPI cards, Provenance badges, CO2 disclaimer modal
    │   ├── requirements/           # [Kalya] Requirement form, Match candidates drawer
    │   ├── listings/               # [Erick] Waste upload dropzone, Sample loader, Extraction review
    │   └── deals/                  # [Alex + Erick] Negotiation timeline, Tool log, Economic card, Approval box
    └── app/
        ├── page.tsx                # [Alex] 1. Dashboard & Analytics
        ├── requirements/page.tsx   # [Kalya] 2. Material Requirements (Buyer Primary)
        ├── listings/page.tsx       # [Erick] 3. Upload Waste / My Listings (Producer)
        ├── deals/
        │   ├── page.tsx            # [Erick/Alex] Daftar Deal Rooms
        │   └── [id]/page.tsx       # [Erick/Alex] 4. Deal Room & Dual HITL Approvals
        └── api/
            ├── demo-context/       # [Alex/Netta] Switch active demo company cookie/session
            ├── analytics/          # [Alex] GET dashboard metrics
            ├── requirements/       # [Kalya] CRUD requirement + trigger Buyer matching
            ├── listings/           # [Erick] Create, upload, parse, confirm, discover
            └── deals/              # [Netta + Erick] Create deal, agent-run loop, approvals, contract PDF
```

---

## 3. Arsitektur Multi-Agent & Siklus Kerja

### 3.1 Pembagian Dua AI Business Agents
| Komponen | Producer Agent (Penjual Sisa Material) | Buyer Agent (Perwakilan Pabrik Pembeli) |
| :--- | :--- | :--- |
| **Primary Objective** | Memaksimalkan nilai ekonomi material sisa & menghindari biaya pembuangan TPA | Memenuhi kebutuhan bahan baku produksi dengan *total landed cost* di bawah biaya supplier konvensional |
| **Private Context (Terisolasi)** | `asking_price_private`, `preparation_cost`, `disposal_cost_saved`, jadwal ketersediaan | `max_price_private`, standar kualitas internal, `comparable_alternative_cost`, kapasitas proses/sortir |
| **Allowed Tools** | `parse_waste_document`, `search_matching_buyers`, `calculate_producer_benefit`, `submit_offer` | `check_production_needs`, `calculate_logistics_cost`, `calculate_buyer_total_cost`, `submit_counter_offer`, `request_sample_or_inspection`, `close_negotiation` |
| **Forbidden Actions** | Membocorkan harga minimum; mengunci kesepakatan final; mengklaim kualitas tak terverifikasi | Membocorkan budget maksimum; menerbitkan PO resmi atau memicu pembayaran |

### 3.2 Siklus Eksekusi Backend Loop (`POST /api/deals/[id]/agent-run`)
Untuk menjaga kecepatan saat *live demo* dan video *one-take* (< 3 menit), loop berjalan terstruktur sebanyak **maksimal 3 putaran standar** (batas keras sistem: `max_rounds = 5`, timeout per panggilan LLM: `15 detik`):
1. **Observe:** Backend memuat state terbaru (`DealRoom`, `OfferVersion` terakhir, `WasteListing` & `MaterialRequirement` yang telah difilter privasi).
2. **Reason & Act (Tool Calling):** Agent memilih tools yang diizinkan melalui native Function Calling Gemini 2.5 Flash (atau Groq JSON tool-calling fallback).
3. **Evaluate & Log:** Backend memvalidasi argumen tool dengan Zod, menjalankan fungsi deterministik di `src/lib/engine/`, dan mencatat ringkasan input/output (setelah *redaction* field rahasia) ke tabel `ToolExecutionLog`.
4. **Adapt / Handoff:**
   - Jika kedua pihak menyetujui parameter harga/kuantitas/syarat dalam batas kebijakan → status menjadi `AGREED`, backend otomatis memanggil `generate_contract_draft` dan memindahkan status ke `PENDING_APPROVAL`.
   - Jika di luar batas kelayakan (misal ongkir membuat *landed cost* melebihi biaya alternatif dan harga minimum Producer sudah mentok) → `close_negotiation` menetapkan status `FAILED` dengan alasan ekonomi jelas.
   - Jika data kualitas kurang dan butuh inspeksi fisik → status menjadi `NEEDS_HUMAN` / `NEEDS_INFORMATION`.

---

## 4. Mesin Deterministik (`src/lib/engine/`)

### 4.1 Two-Stage Matching (`matching.ts`)
- **Stage 1 — Hard Filters (Boolean Gate):**
  1. `listing.status === 'ACTIVE'` dan `requirement.status === 'ACTIVE'`.
  2. `material_type` cocok dengan `target_material` atau ada di `accepted_alternatives`.
  3. Komposisi berada dalam rentang `[composition_min, composition_max]` (jika diketahui).
  4. `listing.quantity >= requirement.min_qty` (dan tidak melebihi batas kelayakan penyimpanan atau punya catatan *partial delivery*).
  5. Rute `origin_city → destination_city` tersedia di tabel `LogisticsTariff` (atau estimasi jarak masih dalam `delivery_radius_km`).
- **Stage 2 — Weighted Compatibility Score (0–100):**
  - **Material Compatibility (`30%`)**: Kesesuaian jenis kain & komposisi.
  - **Quality Compatibility (`25%`)**: Kondisi, kontaminasi, ukuran/form, kebutuhan sortir. *(Jika info kualitas kosong, skor dimensi ini diturunkan & ditandai "Belum Terverifikasi".)*
  - **Quantity Compatibility (`15%`)**: Kedekatan volume terhadap rentang ideal Buyer.
  - **Economic Compatibility (`20%`)**: Indikasi kelayakan harga terhadap estimasi pasar/landed cost (dihitung internal tanpa membocorkan angka rahasia).
  - **Logistics Compatibility (`10%`)**: Jarak & efisiensi tarif rute antar kota.

### 4.2 Kalkulasi Ekonomi & Ongkir (`economics.ts`)
Seluruh angka memakai fungsi murni deterministik:
- `material_value = quantity × unit_price`
- `logistics_cost = max(tariff.min_charge, quantity × tariff.rate_per_kg)` *(ditandai sebagai `Estimasi` beserta `tariff_version`)*
- `buyer_landed_cost = material_value + logistics_cost + processing_cost`
- `buyer_estimated_savings = comparable_alternative_cost - buyer_landed_cost` *(hanya dihitung jika `comparable_alternative_cost` tersedia dan sebanding; jika tidak, tampilkan landed cost saja)*
- `producer_net_benefit = material_value + disposal_cost_saved - preparation_cost`

---

## 5. Kontrak API Route Handlers (`/api/*`)

| Method & Endpoint | Pemilik | Fungsi |
| :--- | :--- | :--- |
| `POST /api/demo-context` | Alex/Netta | Set active demo company (`company_id` & `role`) di HTTP-only cookie |
| `GET /api/analytics` | Alex | Ambil metrik Dashboard (hanya hitung deal `EXECUTED` untuk metrik realisasi) |
| `GET / POST /api/requirements` | Kalya | List & buat `MaterialRequirement` untuk Buyer aktif |
| `PATCH /api/requirements/[id]` | Kalya | Edit atau aktif/nonaktifkan requirement |
| `POST /api/requirements/[id]/discover` | Kalya | Trigger matching dari sisi Buyer ("Find Supply Matches") |
| `GET / POST /api/listings` | Erick | List & buat `WasteListing` (manual / upload / load sample) |
| `POST /api/listings/[id]/parse` | Erick | Ekstrak PDF/CSV dengan Gemini 2.5 Flash / parser → simpan `WasteDocument` (`NEEDS_REVIEW`) |
| `POST /api/listings/[id]/confirm` | Erick | Human Checkpoint #1: konfirmasi & aktifkan listing (`ACTIVE`) |
| `POST /api/listings/[id]/discover` | Erick | Jalankan `search_matching_buyers` untuk listing aktif |
| `GET / POST /api/deals` | Netta | Buat `DealRoom` dari `listing_id` + `requirement_id` atau ambil daftar deals |
| `GET /api/deals/[id]` | Netta | Ambil detail deal, pesan agent, offer versions, tool logs, snapshot ekonomi, approvals |
| `POST /api/deals/[id]/agent-run` | Netta | Jalankan siklus negosiasi A2A (dengan batas putaran & token/timeout guard) |
| `POST /api/deals/[id]/offers` | Netta/Erick | Input revisi/counter-offer manual; otomatis invalidasi approval lama jika terms berubah |
| `POST /api/deals/[id]/approvals` | Erick | Dual HITL Gate: simpan `APPROVE`/`REJECT` per company & transisikan ke `EXECUTED` jika 2 pihak setuju versi sama |
| `GET /api/deals/[id]/contract` | Erick | Unduh file **Draft MoU/PO (PDF)** untuk `current_terms_version` |

---

## 6. Strategi Reliability & Fallback LLM (Anti-Gagal Saat Demo & Juri Smoke Test)

1. **Primary:** Gemini 2.5 Flash (`gemini-2.5-flash`) dengan temperature rendah (`0.2`) dan `responseSchema` / Function Calling terstruktur.
2. **Automatic Failover:** Jika Gemini mengembalikan error `429` (rate limit), timeout (>15 detik), atau API error, gateway otomatis switch ke **Groq API (`llama-3.3-70b-versatile`)** dan mencatat provider aktif di metadata log.
3. **Graceful UI Error Handling:** Jika kedua API gagal (misal kuota habis), API tetap mengembalikan error terstruktur yang ramah sehingga pengguna/juri tetap dapat melihat pesan penyebab, mencoba ulang (*retry*), atau memasukkan/mengedit data secara manual tanpa halaman crash.
