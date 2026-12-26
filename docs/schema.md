# Database Schema, State Machines & Data Contracts — ReWeave

Dokumen ini menjadi **Single Source of Truth** untuk Prisma schema (`prisma/schema.prisma`), tipe data TypeScript (`src/types/contracts.ts`), serta dataset sintetis (`prisma/seed.ts`).

---

## 1. Relational Data Model (PostgreSQL / Prisma)

### 1.1 Tabel Inti

1. **`Company`**
   - `company_id`: `String (UUID, PK)`
   - `company_name`: `String` *(wajib nama fiktif, mis. "CV Furnitur Nusantara")*
   - `industry`: `String` *(mis. "Furniture & Upholstery", "Textile Manufacturing")*
   - `roles`: `String[]` / `Enum CompanyRole[]` (`PRODUCER`, `BUYER`)
   - `city`: `String` *(mis. "Bandung", "Jakarta", "Semarang", "Surabaya")*
   - `address`: `String`
   - `is_demo`: `Boolean (default: true)`
   - `created_at`: `DateTime`

2. **`User`**
   - `user_id`: `String (UUID, PK)`
   - `company_id`: `String (FK -> Company.company_id)`
   - `name`: `String` *(nama fiktif demo)*
   - `demo_id`: `String (unique)` *(mis. `demo-buyer-nusantara`, `demo-producer-majujaya`)*
   - `role`: `Enum UserRole` (`ADMIN`, `BUYER_MANAGER`, `PRODUCER_OPS`, `APPROVER`)
   - `permissions`: `String[]`

3. **`MaterialRequirement`** *(Sisi Buyer — Primary Customer)*
   - `requirement_id`: `String (UUID, PK)`
   - `buyer_company_id`: `String (FK -> Company.company_id)`
   - `title`: `String` *(mis. "Kain Pelapis Sofa Katun-Poliester Q1")*
   - `target_material`: `String` *(mis. "cotton_poly_blend", "cotton")*
   - `accepted_alternatives`: `String[]` *(mis. `["cotton", "canvas_scrap"]`)*
   - `composition_min_pct`: `Int` *(mis. 50)*
   - `composition_max_pct`: `Int` *(mis. 100)*
   - `acceptable_condition`: `Enum MaterialCondition` (`GRADE_A_NEW_OFFCUT`, `GRADE_B_MINOR_DEFECT`, `NEEDS_SORTING`)
   - `min_qty`: `Float` *(kg)*
   - `max_qty`: `Float` *(kg)*
   - `max_price_private`: `Int` *(Rp/kg — **PRIVAT, dilarang dikirim ke Producer/UI lawan**)*
   - `destination_city`: `String`
   - `delivery_radius_km`: `Int`
   - `processing_capability`: `String` *(mis. "Dapat melakukan sortir & potong ulang ringan")*
   - `comparable_alternative_unit_cost`: `Int?` *(Rp/kg supplier konvensional untuk hitung savings apple-to-apple)*
   - `status`: `Enum RequirementStatus` (`ACTIVE`, `PAUSED`, `ARCHIVED`)
   - `created_at`: `DateTime`

4. **`WasteListing`** *(Sisi Producer)*
   - `listing_id`: `String (UUID, PK)`
   - `producer_company_id`: `String (FK -> Company.company_id)`
   - `title`: `String`
   - `material_type`: `String`
   - `composition`: `String` *(mis. "70% Cotton / 30% Polyester")*
   - `primary_fiber_pct`: `Int?`
   - `quantity`: `Float`
   - `unit`: `String (default: "kg")`
   - `condition`: `Enum MaterialCondition`
   - `dimensions_form`: `String` *(mis. "Potongan roll lebar 60-120 cm")*
   - `contamination`: `String` *(mis. "Bersih, bebas minyak & pewarna basah")*
   - `availability_date`: `DateTime`
   - `origin_city`: `String`
   - `asking_price_private`: `Int` *(Rp/kg minimum rahasia — **PRIVAT, dilarang dikirim ke Buyer/UI lawan**)*
   - `initial_offer_price`: `Int` *(Rp/kg harga penawaran pembuka yang boleh dilihat agent)*
   - `preparation_cost`: `Int (default: 0)` *(Rp total)*
   - `disposal_cost_saved`: `Int (default: 0)` *(Rp total asumsi biaya TPA yang dihindari)*
   - `status`: `Enum ListingStatus` (`DRAFT`, `PARSING`, `NEEDS_REVIEW`, `ACTIVE`, `RESERVED`, `CLOSED`, `EXPIRED`)
   - `created_at`: `DateTime`

5. **`WasteDocument`**
   - `document_id`: `String (UUID, PK)`
   - `listing_id`: `String (FK -> WasteListing.listing_id)`
   - `file_name`: `String`
   - `file_type`: `String` (`PDF`, `CSV`, `MANUAL`)
   - `parsed_payload`: `Json`
   - `field_confidence`: `Json` *(contoh: `{ "material_type": 0.96, "quantity": 0.94, "condition": 0.72 }`)*
   - `review_status`: `Enum ReviewStatus` (`PENDING`, `CONFIRMED`, `FAILED`)
   - `created_at`: `DateTime`

6. **`LogisticsTariff`** *(Tabel Tarif Sintetis Antar Kota)*
   - `tariff_id`: `String (UUID, PK)`
   - `tariff_version`: `String` *(mis. `"SYNTH-2026-Q4-V1"`)*
   - `origin_city`: `String`
   - `destination_city`: `String`
   - `distance_km`: `Int`
   - `rate_per_kg`: `Int` *(Rp/kg)*
   - `min_charge`: `Int` *(Rp)*
   - `est_lead_days`: `Int`

7. **`MatchCandidate`**
   - `match_id`: `String (UUID, PK)`
   - `listing_id`: `String (FK -> WasteListing.listing_id)`
   - `requirement_id`: `String (FK -> MaterialRequirement.requirement_id)`
   - `hard_filter_passed`: `Boolean`
   - `filter_reasons`: `String[]`
   - `score`: `Float` *(0–100)*
   - `score_breakdown`: `Json` *(`material, quality, quantity, economic, logistics`)*
   - `gaps`: `String[]` *(faktor ketidakpastian/belum terverifikasi)*
   - `repurposing_hypothesis`: `String?` *(opsional P1 berlabel hipotesis)*
   - `created_at`: `DateTime`

8. **`DealRoom`**
   - `deal_id`: `String (UUID, PK)`
   - `listing_id`: `String (FK -> WasteListing.listing_id)`
   - `requirement_id`: `String (FK -> MaterialRequirement.requirement_id)`
   - `producer_company_id`: `String (FK -> Company.company_id)`
   - `buyer_company_id`: `String (FK -> Company.company_id)`
   - `status`: `Enum DealStatus`
   - `current_terms_version`: `Int (default: 0)`
   - `round_count`: `Int (default: 0)`
   - `max_rounds`: `Int (default: 3)` *(configurable up to 5)*
   - `close_reason`: `String?`
   - `created_at`: `DateTime`
   - `updated_at`: `DateTime`

9. **`OfferVersion`** *(Immutable — setiap perubahan selalu insert row baru)*
   - `offer_id`: `String (UUID, PK)`
   - `deal_id`: `String (FK -> DealRoom.deal_id)`
   - `version`: `Int` *(1, 2, 3, ...)*
   - `proposer_role`: `Enum AgentRole` (`PRODUCER_AGENT`, `BUYER_AGENT`, `HUMAN_OVERRIDE`)
   - `unit_price`: `Int` *(Rp/kg)*
   - `quantity`: `Float` *(kg)*
   - `processing_cost`: `Int` *(Rp total sortir/penyesuaian)*
   - `quality_terms`: `String`
   - `delivery_terms`: `String`
   - `rationale`: `String`
   - `status`: `Enum OfferStatus` (`PROPOSED`, `COUNTERED`, `ACCEPTED`, `REJECTED`, `SUPERSEDED`)
   - `created_at`: `DateTime`

10. **`AgentMessage`**
    - `message_id`: `String (UUID, PK)`
    - `deal_id`: `String (FK -> DealRoom.deal_id)`
    - `round_number`: `Int`
    - `agent_role`: `Enum AgentRole` (`PRODUCER_AGENT`, `BUYER_AGENT`, `SYSTEM`)
    - `message`: `String`
    - `structured_offer`: `Json?`
    - `requested_action`: `String` (`PROPOSE`, `COUNTER`, `ACCEPT`, `REJECT`, `REQUEST_SAMPLE`, `REQUEST_INFO`)
    - `status`: `String`
    - `created_at`: `DateTime`

11. **`ToolExecutionLog`** *(Untuk Audit & Panel Transparansi Juri)*
    - `log_id`: `String (UUID, PK)`
    - `deal_id`: `String? (FK -> DealRoom.deal_id)`
    - `listing_id`: `String? (FK -> WasteListing.listing_id)`
    - `agent_role`: `String`
    - `llm_provider`: `String` (`gemini-2.5-flash` | `groq-llama-3.3-70b` | `deterministic`)
    - `tool_name`: `String`
    - `sanitized_input`: `Json`
    - `sanitized_output`: `Json`
    - `duration_ms`: `Int`
    - `success`: `Boolean`
    - `created_at`: `DateTime`

12. **`EconomicSnapshot`**
    - `snapshot_id`: `String (UUID, PK)`
    - `deal_id`: `String (FK -> DealRoom.deal_id)`
    - `terms_version`: `Int`
    - `tariff_version`: `String`
    - `quantity`: `Float`
    - `unit_price`: `Int`
    - `material_value`: `Int`
    - `logistics_cost`: `Int`
    - `processing_cost`: `Int`
    - `buyer_landed_cost`: `Int`
    - `comparable_alternative_cost`: `Int?`
    - `buyer_estimated_savings`: `Int?`
    - `producer_net_benefit`: `Int`
    - `created_at`: `DateTime`

13. **`Approval`**
    - `approval_id`: `String (UUID, PK)`
    - `deal_id`: `String (FK -> DealRoom.deal_id)`
    - `company_id`: `String (FK -> Company.company_id)`
    - `approver_user_id`: `String (FK -> User.user_id)`
    - `decision`: `Enum ApprovalDecision` (`APPROVED`, `REJECTED`, `INVALIDATED`)
    - `terms_version`: `Int`
    - `note`: `String?`
    - `created_at`: `DateTime`

14. **`AgreementDraft`**
    - `agreement_id`: `String (UUID, PK)`
    - `deal_id`: `String (FK -> DealRoom.deal_id)`
    - `terms_version`: `Int`
    - `document_uri`: `String`
    - `checklist_verified`: `Boolean`
    - `status`: `Enum DraftStatus` (`DRAFT`, `READY_FOR_APPROVAL`, `EXECUTED`, `VOID`)
    - `generated_at`: `DateTime`

---

## 2. State Machines

### 2.1 `WasteListing.status`
```text
DRAFT -> PARSING -> NEEDS_REVIEW -> ACTIVE -> RESERVED -> CLOSED
                                      \-> EXPIRED
```
- **Aturan Wajib:** Matching tidak boleh berjalan saat status masih `DRAFT`, `PARSING`, atau `NEEDS_REVIEW`.

### 2.2 `DealRoom.status`
```text
CREATED -> MATCHED -> NEGOTIATING -> ECONOMIC_REVIEW -> AGREED -> PENDING_APPROVAL -> EXECUTED
```
- **Status Alternatif / Stop Conditions:** `NO_MATCH`, `NEEDS_INFORMATION`, `NEEDS_HUMAN`, `FAILED`, `REJECTED`, `CANCELLED`, `EXPIRED`.
- **Aturan Wajib Dual Approval:**
  - `EXECUTED` hanya tercapai jika ada **1 `APPROVED` dari `producer_company_id`** dan **1 `APPROVED` dari `buyer_company_id`** yang mengacu pada **`terms_version` yang sama**.
  - Jika ada `OfferVersion` baru setelah salah satu pihak approve, seluruh `Approval` pada versi lama otomatis diubah ke `INVALIDATED` dan status kembali ke `PENDING_APPROVAL` untuk versi baru.

---

## 3. Shared TypeScript & Agent Protocol Contracts (`src/types/contracts.ts`)

```ts
export type StructuredAgentTurn = {
  message: string;
  requested_action:
    | "PROPOSE"
    | "COUNTER"
    | "ACCEPT"
    | "REJECT"
    | "REQUEST_SAMPLE"
    | "REQUEST_INFO";
  offer?: {
    unit_price: number;
    quantity: number;
    processing_cost: number;
    quality_terms: string;
    delivery_terms: string;
  };
  rationale: string;
  deal_status_suggestion:
    | "NEGOTIATING"
    | "AGREED"
    | "FAILED"
    | "NEEDS_INFORMATION"
    | "NEEDS_HUMAN";
};
```

---

## 4. Paket Seed Data Sintetis (`prisma/seed.ts`)

Seluruh perusahaan, orang, dan dokumen di bawah adalah **100% fiktif/sintetis** untuk demo Tech League 2026:

1. **Demo Producer (1 Perusahaan):**
   - `PT Tekstil Maju Jaya` (Kota: **Bandung**, Industri: *Textile Manufacturing*, User: `demo-producer-majujaya`)
2. **Demo Buyers (4 Perusahaan dengan profil berbeda untuk Skenario Sukses & Gagal):**
   - `CV Furnitur Nusantara` (Kota: **Bandung**, butuh *cotton_poly_blend* / *cotton*, 300–800 kg, kondisi `GRADE_B_MINOR_DEFECT`, `max_price_private`: Rp5.600/kg, `comparable_alternative_unit_cost`: Rp8.000/kg, radius 100 km) → **Cocok untuk Skenario A (Deal Berhasil)**.
   - `PT Sofa Nyaman Abadi` (Kota: **Jakarta**, butuh *cotton*, 400–1000 kg, kondisi wajib `GRADE_A_NEW_OFFCUT`, `max_price_private`: Rp4.900/kg, radius 120 km) → **Cocok untuk Skenario B (Deal Gagal: kualitas butuh Grade A & jarak/ongkir Jakarta tidak ekonomis)**.
   - `UD Kreasi Tekstil` (Kota: **Semarang**, butuh *cotton_poly_blend*, 500–1200 kg, `max_price_private`: Rp5.000/kg, radius 300 km) → **Kandidat pembanding ongkir menengah**.
   - `PT Bantal Lestari` (Kota: **Surabaya**, butuh *polyester_fill*, 1000+ kg) → **Tereliminasi di Stage 1 Hard Filter** (bukti filter deterministik bekerja).
3. **Tabel `LogisticsTariff` (`SYNTH-2026-Q4-V1`):**
   - Bandung → Bandung: Rp250/kg (min charge Rp100.000, 1 hari)
   - Bandung → Jakarta: Rp700/kg (min charge Rp350.000, 2 hari)
   - Bandung → Semarang: Rp1.150/kg (min charge Rp550.000, 3 hari)
   - Bandung → Surabaya: Rp1.600/kg (min charge Rp800.000, 4 hari)
4. **2 Sample File Laporan Limbah (`public/samples/`):**
   - `sample-a-katun-campuran-bandung.csv` (dan `.pdf`): 500 kg potongan kain *cotton_poly_blend* 70/30, `GRADE_B_MINOR_DEFECT`, harga awal Rp5.800/kg, `asking_price_private` Rp4.500/kg, `disposal_cost_saved` Rp450.000 → Memicu negosiasi sukses di ~Rp5.200/kg.
   - `sample-b-kain-kotor-grade-c.csv`: 450 kg kain bercampur minyak/perlu sortir berat → Memicu penolakan/permintaan inspeksi pada Buyer ketat.
