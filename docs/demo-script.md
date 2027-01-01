# Naskah demo ReWeave (sekitar 4 menit)

Untuk video demonstrasi dan presentasi ke juri. Siapkan dua jendela browser: satu login sebagai Producer, satu (jendela penyamaran) sebagai Buyer. Gunakan deal baru supaya negosiasi terlihat dari awal.

## 0:00 Masalah (20 detik)

Layar: halaman login.

> Pabrik tekstil membuang potongan kain sisa, sementara pabrik furnitur membeli kain baru untuk pelapis dan isian. Keduanya jarang bertemu, dan kalaupun bertemu, negosiasi harga makan waktu. ReWeave mempertemukan mereka, lalu dua agen AI menegosiasikan harganya. Keputusan akhir tetap di tangan manusia.

## 0:20 Producer mengunggah sisa produksi (50 detik)

1. Masuk sebagai Producer. Tunjukkan tur singkat, lalu lewati.
2. Buka **Material Sisa**, pilih **Sample A**.
3. Sorot tingkat keyakinan per field.

> Sistem membaca laporan, tapi tidak langsung menawarkannya. Producer wajib memeriksa dan mengonfirmasi. Ini tinjauan manusia pertama.

4. Konfirmasi. Tunjukkan kandidat Buyer dengan skor 0 sampai 100 dari lima aspek.

## 1:10 Negosiasi antar agen (60 detik)

1. Buka deal room dengan CV Furnitur Nusantara, klik **Jalankan negosiasi**.
2. Tunjukkan feed percakapan, lalu grafik **Pergerakan harga**.

> Agen Producer membuka dengan harga awalnya, agen Buyer menawar balik setelah menghitung ongkir dan biaya sortir, lalu keduanya bertemu di harga sepakat. (Sebut angka yang tampil di grafik.) Batas harga masing-masing tidak pernah dikirim ke pihak lawan.

3. Tunjukkan **Tool execution log** dan **Rincian ekonomi**.

> Angka biaya dihitung fungsi server dari tabel tarif, bukan dikarang model AI.

## 2:10 Persetujuan dua pihak (70 detik)

1. Producer: centang pernyataan inspeksi, **Setujui syarat**. Notifikasi muncul.
2. Pindah ke jendela Buyer. Tunjukkan titik di lonceng dan isinya: Producer sudah menyetujui.
3. Buka deal, tunjukkan perbandingan biaya dengan supplier biasa, lalu setujui.
4. Tunjukkan panel **Deal selesai**.

> Deal hanya berlaku kalau kedua perusahaan menyetujui versi syarat yang sama. Kalau salah satu mengubah harga, persetujuan sebelumnya otomatis batal.

Opsional (15 detik): sebelum Buyer menyetujui, tunjukkan **Ajukan harga lain** dan pratinjau perubahan total biaya.

## 3:20 Dampak dan penutup (30 detik)

1. Kembali ke dashboard Buyer. Tunjukkan material dialihkan, estimasi hemat, dan checklist yang sudah lengkap.

> Angka dashboard hanya dihitung dari deal yang disetujui kedua pihak. Emisi CO₂ belum kami tampilkan karena faktor emisinya belum terverifikasi.

2. Buka di ponsel (atau mode perangkat di browser) untuk memperlihatkan tab bar dan bar persetujuan.

> ReWeave: sisa produksi satu pabrik, bahan baku pabrik lain.

## Cadangan kalau ada kendala

- Negosiasi gagal atau berhenti: buka deal lain, atau gunakan **Sample B** untuk menunjukkan material kualitas rendah dengan tingkat keyakinan ekstraksi yang lebih rendah.
- Data perlu dikosongkan: tombol putar di topbar memuat ulang data workspace.
