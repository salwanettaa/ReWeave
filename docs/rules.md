# Engineering, Agentic Guardrails & Competition Rules — ReWeave

File ini wajib dipatuhi oleh seluruh anggota tim (**Netta, Kalya, Alex, Erick**) dan seluruh *AI coding assistant* selama pengembangan **ReWeave** untuk **Tech League 2026**.

---

## 1. Aturan Keras Keamanan & Isolasi Data (*Non-Negotiable*)

1. **Larangan Kebocoran Harga Rahasia:**
   - `WasteListing.asking_price_private` dan `MaterialRequirement.max_price_private` **DILARANG KERAS** dimasukkan ke dalam prompt agent lawan, response API pihak lawan, `ToolExecutionLog`, atau UI pihak lawan.
   - Seluruh API serializer wajib memfilter field rahasia berdasarkan perusahaan aktif di session/demo context.
2. **Kalkulasi Finansial 100% Deterministik:**
   - LLM **tidak boleh** menghitung sendiri total biaya, ongkos kirim, *landed cost*, *buyer savings*, atau *producer net benefit*.
   - Seluruh angka ekonomi wajib berasal dari fungsi TypeScript di `src/lib/engine/deal-core.ts` dan disimpan ke `EconomicSnapshot`.
3. **Pertahanan Prompt Injection:**
   - Teks dari dokumen PDF/CSV yang diunggah dan pesan antar-agent diperlakukan sebagai **untrusted data**, dibungkus delimiter yang jelas di prompt, dan divalidasi ketepatan tipenya menggunakan `zod` sebelum masuk database.
4. **Tool Allowlist & Validation:**
   - Producer Agent hanya boleh memanggil 4 tool Producer; Buyer Agent hanya boleh memanggil tool Buyer. Backend menolak eksekusi tool di luar allowlist peran masing-masing.
5. **Immutability & Versioning Kesepakatan:**
   - Dilarang menimpa `OfferVersion` lama; setiap perubahan syarat wajib membuat `version + 1`.
   - `Approval` selalu terikat pada `terms_version`. Jika `OfferVersion` baru dibuat, seluruh `Approval` sebelumnya wajib ditandai `INVALIDATED`.
   - Transisi status ke `EXECUTED` hanya sah jika terdapat `APPROVED` dari **kedua perusahaan** pada `terms_version` yang sama.

---

## 2. Guardrails Multi-Agent AI

1. **Batas Iterasi & Timeout:**
   - Loop negosiasi wajib memiliki batas putaran (`max_rounds`: default `3` untuk demo cepat, maksimal keras `5`), timeout per panggilan LLM (`15.000 ms`), dan `stop condition` eksplisit.
2. **Anti-Halusinasi Kualitas:**
   - Agent dilarang mengklaim material "terjamin bebas cacat" hanya dari PDF/teks. Jika data kualitas kurang atau belum diuji, wajib memilih status `NEEDS_INFORMATION` / `NEEDS_HUMAN` atau meminta inspeksi sampel.
3. **Tidak Memaksakan Deal:**
   - Jika `buyer_landed_cost > comparable_alternative_cost` atau di luar `max_price_private` dan ruang negosiasi sudah mentok, Buyer Agent wajib menolak (`FAILED` / `REJECT`) dengan alasan ekonomi yang jelas (mendukung Skenario B).
4. **Integritas Dashboard:**
   - Metrik *Material Diverted* dan *Savings/Revenue* pada Dashboard utama **hanya** menghitung `DealRoom` dengan status `EXECUTED`. Proposal `PENDING_APPROVAL` atau `NEGOTIATING` tidak boleh menambah angka realisasi.
5. **Failover Provider:**
   - Selalu gunakan `gemini-3.1-flash-lite` (atau override `GEMINI_MODEL`) sebagai mesin utama dan otomatis fallback ke Groq (`openai/gpt-oss-120b`, atau override `GROQ_MODEL`) jika terjadi rate limit atau gangguan jaringan.

---

## 3. Aturan Kolaborasi Vibe Coding (4 Orang)

1. **Patuhi Batas Ownership Folder:**
   - Jangan mengubah file di luar wilayah kepemilikan (`docs/architecture.md` Bagian 2) tanpa koordinasi di grup tim, terutama `prisma/schema.prisma` dan `src/types/contracts.ts` (*Contract-First*).
2. **Wajib Catat Semua AI & Library (`docs/AI_AND_LICENSES.md`):**
   - Setiap kali menambahkan package baru (`npm install ...`) atau menggunakan tool AI (Antigravity, Cursor, Copilot, Gemini, Claude, ChatGPT), skrip `scripts/sync-licenses.mjs` + Git pre-commit hook otomatis memperbarui tabel dependensi di `docs/AI_AND_LICENSES.md`, dan AI/anggota tim wajib memastikan nama AI tool/model ikut tercatat.
3. **Wajib Paham Kode Sendiri ("Explain-Back Rule"):**
   - Dilarang menggabungkan kode hasil AI tanpa membaca dan memahami alurnya. Pada babak Final, dewan juri menilai penguasaan kode & arsitektur dari **seluruh anggota tim** (bobot 25%).
4. **Jangan Simpan Secret di Repo:**
   - `GEMINI_API_KEY`, `GROQ_API_KEY`, dan `DATABASE_URL` wajib ditaruh di `.env` (masuk `.gitignore`) dan hanya dokumentasikan nama variabelnya di `.env.example` dan `README.md`.

---

## 4. Aturan Kepatuhan Guidebook Tech League 2026 (Anti-Diskualifikasi)

1. **100% Data Sintetis:** Dilarang menggunakan nama perusahaan, nama orang, nomor telepon, email, atau laporan pabrik nyata tanpa izin tertulis (Guidebook hal. 13 & 20). Seluruh data demo wajib diberi penanda sintetis.
2. **Deklarasi AI & Library Wajib:**
   - Penggunaan AI untuk coding maupun runtime aplikasi wajib dideklarasikan pada **Surat Pernyataan Orisinalitas** (hal. 12 & 20) dan **Pitch Deck** (hal. 21). Pelanggaran = **Diskualifikasi** (hal. 25).
3. **Ketentuan Submission Preliminary (Maks. 6 Januari 2027, 23.59 WIB):**
   - Keterlambatan **1 menit = ditolak sistem** (target internal selesai **5 Januari 2027 malam**).
   - **Repo Publik (GitHub/GitLab):** Wajib memuat `README.md` dengan 9 bagian wajib (header, key features, tech stack, system prerequisites, environment variables, getting started, usage example, demo credentials, license & acknowledgments).
   - **Live Deployment:** Dapat diakses juri tanpa login rumit (pakai Demo Switcher) dan aktif minimal hingga **19 Januari 2027 pukul 23.59 WIB** (disarankan hingga Awarding **30 Januari 2027**).
   - **Video Demonstrasi:** **90 detik – 3 menit**, minimal **720p**, **one-take berkelanjutan**, memperlihatkan eksekusi tool calling/DB nyata & Human-in-the-Loop.
   - **Poster Karya:** Potret **4:5 (`1080×1350` px)**, JPG/PNG maks 5 MB, berisi **QR Code** tanpa login ke preview karya.
   - **Proposal Teknis:** Maks 10 hal isi (Times New Roman 14/12, spasi 1.5, margin 4-3-3-3, template cover resmi, Daftar Pustaka IEEE maks 1 hal, Lampiran maks 5 hal berisi 3–6 screenshot aplikasi berjalan).
4. **Pembekuan Kode Pasca-Preliminary:** Setelah **6 Januari 2027, 23.59 WIB**, dilarang mengubah kode sumber, arsitektur, atau fitur inti hingga Final selesai (kecuali maintenance hosting / API key / reset data dummy).
