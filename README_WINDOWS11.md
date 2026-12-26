# Panduan Menjalankan KI CLASH ARENA di Windows 11 + TikTok LIVE Studio

## 1. Persiapan Sekali Saja
1. Pasang **Node.js v22 LTS** (atau versi lebih baru) dari `https://nodejs.org`.
2. Ekstrak folder proyek ini di PC Windows 11 Anda.

## 2. Jalankan Game Secara Lokal
- Klik dua kali file **`Start_Windows11.bat`** (atau jalankan `npm install` lalu `npm run dev` di PowerShell/CMD).
- Server lokal akan berjalan di `http://localhost:3000`.

## 3. Pasang di TikTok LIVE Studio (Windows 11)
1. Buka **TikTok LIVE Studio**.
2. Klik **Add Source** -> pilih **Link / Browser Source**.
3. Masukkan salah satu URL berikut (resolusi potret 9:16, misal `540 x 960` atau `720 x 1280`):
   - **Normal**: `http://localhost:3000/?live=1`
   - **Auto-connect akun TikTok Anda**: `http://localhost:3000/?live=1&tiktok=@username_tiktok_anda`
   - **Latar Transparan**: `http://localhost:3000/?live=1&bg=transparent`
   - **Layar Hijau (Chroma Key)**: `http://localhost:3000/?live=1&bg=chroma`
   - **Hemat CPU (30 FPS)**: tambahkan `&fps=30`

## 4. Hubungkan Chat & Gift TikTok Live Langsung
1. Pastikan Anda sudah menekan **Go Live** di TikTok LIVE Studio.
2. Buka `http://localhost:3000` di browser Windows 11 (atau lewat tombol **Kontrol** -> tab **Live**).
3. Isi **Username TikTok** (contoh: `@username_anda`) pada bagian **Koneksi Langsung TikTok Live**, lalu klik **Hubungkan**.
4. Semua chat, like, follow/join, dan gift penonton akan langsung menggerakkan pertarungan secara real-time!

## 5. Kata Perintah Chat Penonton (Tanpa Simbol Khusus)
Penonton cukup mengetik kata sederhana di kolom komentar TikTok Live:
- **`ikut`** / **`join`** : Gabung antrean + langsung dapat tim & bonus energi
- **`1`** / **`2`** *(atau `kiri` / `kanan`)* : Pilih & dukung kubu P1 atau P2
- **`gas`** / **`serang`** / **`hajar`** / **`pukul`** : Perintahkan serangan rush combo
- **`marah`** / **`amuk`** / **`super`** : Isi amarah untuk berubah ke mode Super + aura Ki
- **`tembak`** / **`ki`** : Tembak rentetan bola Ki
- **`heal`** / **`obat`** / **`senzu`** : Pulihkan +90 HP petarung timnya
- **`ult`** / **`jurus`** : Lepaskan jurus Ultimate
- **`adu`** / **`clash`** : Picu adu serangan udara
