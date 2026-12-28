# Panduan Install & Jalankan KI CLASH ARENA di Windows 11 + TikTok LIVE Studio

## 1. Instalasi Sekali Klik (Windows 11)
1. Pasang **Node.js v22 LTS** dari `https://nodejs.org`.
2. Ekstrak folder proyek ini di PC Windows 11 Anda.
3. Klik dua kali **`Install_Windows11.bat`**.
   - Otomatis memasang dependensi, membangun aplikasi produksi (`dist/` + `dist-server/server.mjs`), dan membuat shortcut Desktop **`KI CLASH ARENA`**.
4. *(Alternatif Install sebagai Aplikasi Desktop Edge/Chrome)*: saat game terbuka di `http://localhost:3000`, klik tombol **Install** di pojok kanan atas atau di **Kontrol → Live → Install Aplikasi (Windows 11 / Desktop)**.

## 2. Jalankan Setiap Mau Siaran
- Klik dua kali shortcut Desktop **`KI CLASH ARENA`** (atau **`Start_Windows11.bat`**).
- Jika habis memperbarui kode proyek, jalankan **`Start_Windows11.bat --rebuild`**.
- Server lokal berjalan cepat di `http://localhost:3000` (tanpa membuka Vite dev server) dan otomatis membuka jendela aplikasi potret.

## 3. Pasang di TikTok LIVE Studio (Windows 11)
1. Buka **TikTok LIVE Studio**.
2. Klik **Add Source** → pilih **Link / Browser Source**.
3. Gunakan resolusi potret 9:16 (misal `540 x 960` atau `720 x 1280`) dengan salah satu URL:
   - **Normal**: `http://localhost:3000/?live=1`
   - **Auto-connect akun TikTok Anda**: `http://localhost:3000/?live=1&tiktok=@username_anda`
   - **Latar Transparan**: `http://localhost:3000/?live=1&bg=transparent`
   - **Layar Hijau (Chroma Key)**: `http://localhost:3000/?live=1&bg=chroma`
   - **Hemat CPU (30 FPS)**: tambahkan `&fps=30`

## 4. Hubungkan Chat Penonton TikTok Live
### Cara A — Langsung (Tanpa Aplikasi Tambahan)
1. Pastikan Anda sudah menekan **Go Live** di TikTok LIVE Studio.
2. Buka jendela **KI CLASH ARENA** → klik **Kontrol** → tab **Live**.
3. Masukkan **Username TikTok** (contoh: `@username_anda`) → klik **Hubungkan**.
4. Jumlah penonton (`LIVE (N)`) diperbarui otomatis dan jika koneksi Wi-Fi sempat putus, server otomatis mencoba menyambung ulang (hingga 5x).

### Cara B — Via TikFinity / StreamToEarn (Opsional)
- Game otomatis mendengarkan format JSON TikFinity di `ws://localhost:3000/ws` maupun bridge port `ws://localhost:8081`.
- Jika server sempat restart, Browser Source TikTok LIVE Studio otomatis reconnect sendiri.

## 5. Perintah Chat Penonton (Khusus Chat)
- **`ikut`** / **`join`** : Gabung antrean pertarungan
- **`1`** / **`2`** *(atau `kiri`/`kanan`)* : Pilih & dukung tim
- **`gas`** / **`serang`** : Kombo serang cepat
- **`tembak`** / **`ki`** : Tembak bola Ki
- **`heal`** / **`obat`** : Pulihkan +90 HP (atau bangkit saat sekarat)
- **`bantu`** / **`assist`** : Panggil bantuan strike tim
- **`ult`** / **`jurus`** : Lepaskan jurus Ultimate
- **`marah`** / **`super`** : Isi rage untuk berubah ke mode Super
- **`api`** / **`es`** / **`petir`** / **`angin`** / **`magma`** / **`void`** : Pilih elemen & picu reaksi
- **`kuil`** / **`kota`** / **`kawah`** / **`ngarai`** : Vote arena berikutnya (tally tampil langsung di layar)
- **`boss`** / **`raid`** : Mulai Boss Raid Co-op
- **`meteor`** / **`like`** : Picu event arena & meter bonus

## 6. Pemecahan Masalah Cepat (Windows 11)
- **Port 3000 sedang dipakai**: tutup jendela CMD/server `KI CLASH ARENA` yang lama lalu buka ulang.
- **Pesan "sedang tidak Live"**: pastikan tombol **Go Live** di TikTok LIVE Studio sudah aktif dan akun tidak private.
- **Windows Firewall**: jika memakai Browser Source dari PC kedua di jaringan LAN, izinkan Node.js pada *Private Networks*.
