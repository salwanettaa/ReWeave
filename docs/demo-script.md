# Naskah video demonstrasi ReWeave (target 2:45)

Video preliminary harus memenuhi syarat ini (lihat `docs/rules.md` dan `docs/PROJECT_DIRECTION.md` bagian D):

- Durasi **90 detik sampai 3 menit**. Di luar rentang itu nilainya dikurangi 5 poin, jadi targetkan 2:45 supaya ada sisa 15 detik.
- Rekaman layar **one-take** tanpa potongan, minimal 720p, memakai aplikasi asli di https://re-weave-pied.vercel.app.
- Alur end-to-end dengan **tool calling dan query database yang terlihat**, **Human-in-the-Loop**, dan satu skenario penolakan.

Video promo animasi (`ReWeave-video`) **tidak** menggantikan video ini. Jangan disisipkan ke dalam rekaman one-take.

## Persiapan (sebelum menekan rekam)

1. Dua jendela browser berdampingan, zoom 110 sampai 125% supaya teks terbaca di 720p:
   - kiri: login sebagai **Producer** (PT Tekstil Maju Jaya),
   - kanan (jendela penyamaran): login sebagai **Buyer** (CV Furnitur Nusantara).
2. Tutup tur onboarding di kedua jendela sebelum merekam. Tur hanya muncul sekali per halaman.
3. Latihan satu kali penuh tanpa merekam untuk melihat angka yang keluar hari itu. Hasil negosiasi di server bisa berbeda dari contoh di naskah. **Sebut angka yang tampil di layar, bukan angka di naskah.**
4. Setiap latihan membuat listing dan deal baru di database tim. Kabari tim, dan bersihkan data latihan sebelum rekaman final kalau perlu.
5. Matikan notifikasi Windows, sembunyikan bookmark bar, dan gerakkan kursor pelan.

## 0:00 Pembuka dan Buyer (20 detik)

Layar: jendela Buyer, halaman **Kebutuhan Material**.

> Pabrik tekstil membuang potongan kain sisa, sementara pabrik furnitur membeli kain baru untuk pelapis. ReWeave mempertemukan keduanya. Ini CV Furnitur Nusantara: kebutuhan kainnya, volume, kota, dan batas harga rahasia tersimpan di sini.

Tunjukkan satu kebutuhan material, sorot bahwa batas harga ditandai privat.

## 0:20 Producer mengunggah sisa produksi (35 detik)

Layar: jendela Producer, **Material Sisa**.

1. Pilih **Sample A · Potensi cocok**.
2. Sorot tingkat keyakinan per field.

> Laporan dibaca AI, tapi tidak langsung dijual. Producer memeriksa hasil ekstraksi dan harga privatnya dulu. Ini tinjauan manusia pertama.

3. Centang pernyataan, klik **Konfirmasi & aktifkan**. Tunjukkan kandidat Buyer dan skor 0 sampai 100 dari lima aspek.

## 0:55 Skenario penolakan (25 detik)

Masih di **Material Sisa**.

1. Pilih **Sample B · Kualitas rendah** (Grade C, kontaminasi belum diuji), konfirmasi.
2. Tunjukkan hasilnya. Bergantung pada data hari itu, yang muncul bisa **"Tidak ada kandidat Buyer yang lolos"** atau kandidat dengan skor rendah dan daftar gap. Kalau deal dibuka, agen Buyer meminta sampel atau inspeksi dan negosiasi berhenti.

> Agen tidak memaksakan deal. Material yang belum memenuhi standar Buyer berhenti di sini, atau diminta sampel dulu. Kalau total biayanya lebih mahal dari supplier biasa, negosiasi juga berhenti otomatis.

Pastikan hasil Sample B sudah dicek saat latihan, supaya kalimatnya cocok dengan yang tampil.

## 1:20 Negosiasi antar agen (35 detik)

1. Kembali ke kandidat Sample A, klik **Buka deal room**, lalu **Jalankan negosiasi**.
2. Tunjukkan indikator agen, lalu feed percakapan dan grafik pergerakan harga.

> Agen Producer membuka dengan harga awalnya, agen Buyer menawar balik setelah menghitung ongkir dan biaya sortir. (Sebut harga sepakat yang tampil.) Batas harga masing-masing tidak pernah dikirim ke pihak lawan.

3. Scroll ke **Tool execution log** dan **Rincian ekonomi**.

> Setiap tool yang dipanggil agen tercatat di sini. Angka biaya dihitung fungsi server dari database, bukan dikarang model AI.

## 1:55 Persetujuan dua pihak (35 detik)

1. Producer: tunjukkan **Unduh draft MoU/PO** (cukup diarahkan, tidak perlu dibuka), centang pernyataan, klik **Setujui syarat**. Status masih menunggu Buyer.
2. Jendela Buyer: tunjukkan titik di lonceng notifikasi, buka deal, tunjukkan perbandingan dengan supplier biasa, lalu **Setujui syarat**.
3. Tunjukkan panel **Deal selesai**.

> Deal hanya berlaku kalau kedua perusahaan menyetujui versi syarat yang sama. Ini tinjauan manusia kedua.

## 2:30 Dampak (15 detik)

Jendela Buyer, **Dashboard**. Tunjukkan material dialihkan, estimasi hemat Buyer, dan checklist.

> Angka dashboard hanya dihitung dari deal yang disetujui kedua pihak. ReWeave: sisa produksi satu pabrik, bahan baku pabrik lain.

Berhenti merekam di sekitar **2:45**. Cek durasi file sebelum diunggah.

## Cadangan kalau ada kendala saat merekam

- Negosiasi lama atau gagal: tetap rekam, jelaskan bahwa agen berhenti sesuai aturan, lalu buka deal lain. Jangan memotong video untuk menyembunyikan error, karena itu melanggar aturan one-take.
- Durasi lewat 3 menit: kurangi narasi di bagian Buyer pembuka dan dampak, bukan di bagian negosiasi atau persetujuan.

## Setelah merekam

- Unggah ke YouTube (*Unlisted*) atau Google Drive (*Anyone with the link can view*), aktif minimal sampai 19 Januari 2027 pukul 23.59 WIB.
- Putar ulang link dari jendela penyamaran untuk memastikan bisa dibuka tanpa login.
