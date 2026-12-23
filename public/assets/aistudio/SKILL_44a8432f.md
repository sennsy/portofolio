---
name: d-alay-cafe
description: Panduan tetap untuk website D' Alay Cafe. Gunakan pada SETIAP tugas yang menyangkut folder d-alay-cafe, gelas 3D di Blender, menu, animasi, desain, QR, keranjang, atau revisi, termasuk permintaan kecil seperti "rapikan", "perbaiki", atau "lanjut".
---

# D' Alay Cafe

Brief lengkap dan data menu ada di `references/brief.md`. Baca sebelum mulai. Skill ini menjaga keputusan tetap sama dari sesi ke sesi.

## Sebelum mengerjakan apa pun
1. Baca `references/brief.md` dan `PROGRESS.md` (di folder skill ini; buat kalau belum ada).
2. Tulis satu kalimat: apa yang akan diubah dan apa yang tidak disentuh.
3. Kalau permintaan baru bertentangan dengan skill ini, tanyakan dulu.

## Yang tidak boleh berubah
- Hanya folder `d-alay-cafe/` (atau `public/d-alay-cafe/`). Portofolio tidak disentuh dan tidak diberi link. Pengecualian: catatan di folder skill ini.
- Moto: "Satu sruputan, menghapus seluruh harapan."
- Ejaan: D' ALAY CAFÉ, JUS't, Immszkyy, Vrdnyy.
- Warna: #2B170D, #6B3A1F, #F3E2B8, #F8F2E6, #17120F, aksen #8E2F25.
- Huruf: Young Serif (judul), DM Sans (teks), Permanent Marker (papan tulis saja).
- Harga dan komposisi hanya dari `data/menu.json`.
- Gemati tidak pernah memakai krim atau susu.
- Satu arah cahaya: hangat dari kiri atas, di Blender, web, dan bayangan.

## Standar "lebih baik dari referensi"
Referensi adalah acuan ritme, bukan cetakan. Unggul lewat hal yang bisa dicek:
- Cerita menyatu: roda gerobak berputar mengikuti scroll, dari gerobak sampai ruko.
- Gelas berubah isi dan label saat varian diganti, tanpa berkedip atau memuat ulang.
- Komposisi HP dirancang sendiri, bukan desktop yang dikecilkan.
- Teks selalu terbaca; produk tidak pernah menutupi harga atau tombol.
- Menu bisa dicari dan dipesan dalam 3 ketukan atau kurang.
- Halaman tampil cepat: konten utama di bawah 2,5 detik pada HP menengah.
- Humor bucin muncul di cerita, bukan di tombol atau pesan error yang butuh kejelasan.

## Aturan estetika
- Satu fokus per layar. Beri ruang kosong.
- Judul jauh lebih besar daripada teks; hindari ukuran serba sedang.
- Maksimal satu gerak utama per bagian. Easing power3/expo, 0,6-1,2 detik.
- Tekstur kayu dan kertas tipis, tidak mengganggu teks.
- Dilarang: gradasi ungu-biru, glassmorphism, emoji sebagai ikon, lorem ipsum, kartu seragam berjejer, testimoni atau klaim karangan.

## Cek mutu sebelum bilang selesai
1. Buka di lebar 390 dan 1440, ambil screenshot tiap bagian.
2. Bandingkan dengan referensi: ritme, ruang, kedalaman, kehalusan. Tulis 3 kelemahan paling jelas, perbaiki, lalu cek lagi (maksimal 2 putaran, sisanya laporkan).
3. Tes scroll naik-turun, ganti varian cepat, mode hemat gerak, dan WebGL mati.
4. Cek console, aset 404 dari subfolder, dan `git diff` portofolio.
5. Sebut dengan jujur apa yang belum bisa dites.

## Jaga ingatan
Setelah tiap tugas, perbarui `PROGRESS.md`: selesai, keputusan yang disetujui pemilik, masalah terbuka, langkah berikutnya. Jangan menghapus keputusan lama; tandai kalau diganti.
