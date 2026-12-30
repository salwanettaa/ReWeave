# Bukti QA backend Deal Room

Basis `bff2b31762ad9a956509d26351274f798fe8552f`. Rujukan [PRD](prd.md#L93) baris 93?95 dan 108?118. Jalankan migrasi `20261230180000_deal_evidence` dan generate ulang Prisma Client sebelum memakai backend ini.

## Inspeksi dan kesepakatan

- AT-04. Setelah confirm dan discovery, listing Cimahi 500 kg Katun-Polyester 60% Grade B gugur untuk Jakarta dengan alasan syarat Grade A. Untuk Bandung, listing NEEDS_SORTING yang MATCHED menghasilkan NEEDS_INFORMATION dari POST `/api/deals/{id}/agent-run`. Buyer Agent meminta `request_inspection`. Alasan ?Perlu inspeksi kualitas dan kontaminasi.? tersedia pada respons `reason`, DB dan detail `closeReason`, serta `GET /api/workspace` pada `state.deals[].reason` untuk kedua pihak. Versi tetap 0 tanpa snapshot atau draft. AT-12 tetap NEEDS_HUMAN saat batas putaran tercapai.
- AT-07. Untuk Grade B Bandung, agen lokal menawar 6000 lalu 5400 per kg. Transaksi menetapkan AGREED, mencatat `agentMessages[].status` AGREED dan `structuredOffer.termsVersion` 1 pada accept_offer, menyimpan snapshot dan PDF versi 1, lalu menetapkan PENDING_APPROVAL. Pembaca di luar transaksi melihat PENDING_APPROVAL dan riwayat AGREED. Workspace mempertahankan `entries[].agent/text/tool/price` dengan tambahan `status` dan `termsVersion` pada kesepakatan, `economic.termsVersion` dan `agreementDrafts[]` dengan `documentUri`, `termsVersion`, `generatedAt`, `status`, `pdfSha256` tanpa byte.
- AT-08?10. POST `/offers` yang berhasil mengembalikan `version` baru. Revisi v2 membatalkan approval v1, draft v1 VOID dan unduhan v1 menghasilkan 404. Dua approval berbeda pada versi aktif menghasilkan satu PENDING_APPROVAL dan satu EXECUTED pada 30 dari 30 pasangan paralel. Approval duplikat atau usang menghasilkan 409.

## AT-06 dan AT-13

POST `/api/deals/{id}/offers` dengan `{"termsVersion":0,"unitPrice":5300,"rationale":"Review"}` untuk Cimahi?Semarang menghasilkan 409 jika rugi dalam batas harga. Contoh respons untuk buyer-kreasi dan producer-maju secara berurutan.

```json
{"error":"Total biaya Buyer melebihi alternatif pembanding.","costReview":{"termsVersion":0,"quantity":500,"unitPrice":5300,"material":2650000,"logistics":900000,"processing":250000,"landed":3800000,"alternative":3600000,"savings":-200000}}
```

```json
{"error":"Total biaya Buyer melebihi alternatif pembanding.","costReview":{"termsVersion":0,"quantity":500,"unitPrice":5300,"material":2650000,"logistics":900000,"processing":250000,"landed":3800000,"producerNetBenefit":2650000}}
```

`termsVersion` merujuk versi aktif saat evaluasi. Tawaran manual gagal hanya muncul dalam respons peminta. Versi usang 409 dan pihak luar 404 hanya membawa error. Setelah reload, `GET /api/deals/{id}` pada `deal.costReview` dan workspace pada `economic` tetap menampilkan penawaran publik agen 7000, landed 4650000, savings -1050000 khusus buyer atau producerNetBenefit 3500000 khusus producer. Status NEEDS_HUMAN tanpa versi baru atau snapshot.

## Verifikasi lokal dan batasan

Pada PostgreSQL 16 lokal baru dengan migrasi dan seed sintetis, `node --import tsx --test tests/unit/*.test.ts tests/local/*.test.ts` lulus 34/34 pada port 55671. Tes rute mengasumsikan database seed tanpa deal lain. Tes integrasi Prisma terpisah lulus 1/1 pada port 5432 sesuai guard. TypeScript noEmit dan ESLint area terkait lulus.

Untuk deal sintetis `db74ea9c-dbe6-40dc-a2b3-ce9eae207e1b`, tes membaca byte PDF dari PostgreSQL sebelum GET pertama. PDF v1 tersimpan 2576 byte. Setelah restart PostgreSQL, proses Node baru memanggil GET `/contract?version=1` dengan cookie producer-maju dan buyer-nusantara. Keduanya 200 dengan SHA-256 `7787a1af886bda5c18ef1e4d907cb27ccffdb69c0a40d27047d8c54fefee11d1` sama dengan DB. buyer-sofa mendapat 404. Draft lama tanpa byte tetap dirender saat diminta dan memiliki hash null.

Pengujian memanggil route handler langsung dengan NextRequest dan akun demo, tanpa browser. Gemini dan Groq diuji melalui respons terkontrol termasuk 429, tool call di luar kebijakan dan fallback lokal. Ketersediaan model, kredensial, kuota, dan latensi live belum diverifikasi. Tidak ada panggilan provider live, akses Supabase atau penggunaan file konfigurasi rahasia.
