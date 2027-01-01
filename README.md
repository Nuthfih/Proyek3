# IsyaratKu — Sistem Penerjemah Bahasa Isyarat SIBI Berbasis Web

**Pengembangan Sistem Penerjemah Bahasa Isyarat Berbasis Google MediaPipe dan Machine Learning sebagai Alat Bantu Komunikasi Tunarungu**  
*(Proyek III — Program Studi D-IV Teknik Informatika, Universitas Logistik dan Bisnis Internasional)*

### Tim Pengusul
1. **Alif Satria Raghib (714240005)** — *Jalur Abjad (Gestur Statis: Random Forest & FFNN), Normalisasi 63 Fitur Landmark, Endpoint `/api/predict/letter`, Mode Abjad, Penyangga Teks, Riwayat `LocalStorage`, Pengukuran FPS/Latensi.*
2. **Zahra Nur’azijah Lutfiani (714240052)** — *Jalur Kata Dasar (Gestur Dinamis: LSTM 30 Bingkai), Kerangka Server FastAPI, Endpoint `/api/predict/word`, Antarmuka Web (Beranda, Izin Kamera, Visualisasi 21 Landmark, Mode Kata Dasar).*

---

## Fitur Utama
- **Streaming Real-Time via WebSocket (`/ws/predict`)** dengan *fallback* otomatis ke HTTP REST API (`/api/predict/letter` & `/api/predict/word`).
- **Visualisasi 21 Landmark 3D Tangan** (Google MediaPipe Hands) beserta validasi geometri anti-deteksi palsu (*background/artefak*).
- **Indikator Visual *Hold-Progress* & Buffer Gerakan**: Menampilkan progres penahanan gestur (`1/5` s.d. `5/5`), status pengumpulan urutan gerakan kata dasar (`1/10` s.d. `10/10`), konfirmasi **`✓ Masuk!`**, dan hitung mundur **Jeda Anti-Spam**.
- **Pengaturan Langsung di UI**: Slider **Ambang Kepercayaan (60%–95%)** dan **Jeda Anti-Spam (1,0–4,0 detik)**, pemilih model (**FFNN** vs **Random Forest** untuk Abjad, **LSTM** untuk Kata Dasar), serta indikator status model (`Model ML Terlatih` vs `Mode Demo`).
- **Belajar Isyarat SIBI (Kamus & Panduan Gerakan)**: Halaman khusus untuk mempelajari kosakata dan abjad SIBI lengkap dengan langkah peragaan.
- **Text-to-Speech (Suara `id-ID`)**: Membacakan hasil terjemahan maupun kosakata latihan menggunakan Web Speech API peramban.
- **Riwayat Terjemahan Lokal**: Tersimpan di `Web LocalStorage` peramban (tanpa RDBMS) lengkap dengan pencarian, filter mode, salin teks, dan hapus riwayat.

---

## Struktur Proyek (Modular Sesuai Proposal Bab III)

```text
Proyek3/
├── backend/                          # Layanan Aplikasi (Server Python FastAPI & Machine Learning)
│   ├── app/
│   │   ├── main.py                   # Entrypoint FastAPI (WS /ws/predict, REST /api/predict/*, /api/health, /api/gestures)
│   │   ├── config.py                 # Konfigurasi 63 fitur, urutan 30 bingkai, panduan SIBI, & ambang kepercayaan
│   │   ├── schemas.py                # Validasi JSON Request/Response (Keamanan API)
│   │   ├── extractor.py              # OpenCV + MediaPipe Hands (21 landmark 3D) + Normalisasi Pergelangan + Filter Geometri
│   │   └── predictor.py              # Modul Klasifikasi (Random Forest .pkl, FFNN .pt, LSTM .pt)
│   │
│   ├── ml_pipeline/                  # Skrip Pengembang (Ekstraksi, Koleksi Data, Pelatihan & Evaluasi)
│   │   ├── import_sibi_images.py     # [Jalur Abjad] Ekstraksi massal dataset gambar SIBI (.jpg Kaggle) ke CSV 63 fitur
│   │   ├── collect_letters.py        # [Jalur Abjad] Koleksi sampel abjad SIBI mandiri via webcam ke CSV
│   │   ├── train_letters.py          # [Jalur Abjad] Pelatihan & perbandingan Random Forest vs FFNN + Confusion Matrix PNG
│   │   ├── collect_words.py          # [Jalur Kata Dasar] Koleksi urutan 30 bingkai kata dasar via webcam (.npy)
│   │   ├── train_words.py            # [Jalur Kata Dasar] Pelatihan & evaluasi model LSTM
│   │   └── test_robustness.py        # [Uji T-06, T-07, T-09] Pengujian jarak (30 cm vs 60 cm), cahaya, & FPS
│   │
│   ├── data/                         # Penyimpanan dataset lokal server
│   │   ├── SIBI/                     # Folder dataset gambar abjad SIBI (A–Y) dari Kaggle
│   │   ├── letters/                  # Dataset landmark abjad (letters_landmarks.csv)
│   │   └── words/                    # Dataset urutan gerakan kata dasar (30 bingkai x 63 fitur)
│   │
│   ├── models/                       # Berkas model terlatih (.pkl, .pt, hand_landmarker.task, & JSON label)
│   ├── evaluation/                   # Hasil evaluasi (CSV metrik, top confused pairs, & grafik Confusion Matrix PNG)
│   ├── tests/
│   │   └── test_api.py               # Pengujian unit endpoint FastAPI & normalisasi landmark
│   └── requirements.txt              # Dependensi Python Backend (FastAPI, Uvicorn, WebSockets, MediaPipe, PyTorch, dll.)
│
├── frontend/                         # Antarmuka Web "IsyaratKu" (React + Vite + Tailwind CSS)
│   ├── vite.config.js                # Konfigurasi Vite dev server + proxy /api & /ws ke backend port 8000
│   ├── src/
│   │   ├── App.jsx                   # Pengelola navigasi halaman & polling status backend
│   │   ├── components/
│   │   │   └── Navbar.jsx            # Navigasi utama & indikator "Server Terhubung" / "Server Offline"
│   │   ├── pages/
│   │   │   ├── HomePage.jsx          # Halaman Beranda
│   │   │   ├── CameraPermission.jsx  # Layar Izin Akses Kamera (Uji T-01)
│   │   │   ├── TranslatorPage.jsx    # Halaman Penerjemah (WebSocket, Hold-Progress, Panduan SIBI, TTS)
│   │   │   ├── LearnPage.jsx         # Halaman Belajar Isyarat SIBI (Kamus & Panduan Peragaan)
│   │   │   ├── HistoryPage.jsx       # Halaman Riwayat Terjemahan (Web LocalStorage)
│   │   │   └── AboutPage.jsx         # Halaman Tentang IsyaratKu
│   │   └── services/
│   │       ├── api.js                # Klien WebSocket (/ws/predict) & HTTP REST API ke Backend FastAPI
│   │       ├── speech.js             # Utilitas Text-to-Speech (Web Speech API id-ID)
│   │       └── storage.js            # Manajemen Riwayat Terjemahan pada LocalStorage peramban
│   └── package.json
│
└── legacy_desktop/                   # Arsip prototipe desktop awal
```

---

## Prasyarat
- **Python 3.10+** (direkomendasikan 3.10–3.14)
- **Node.js 18+** & **npm**
- **Kamera web (webcam)** standar

---

## Cara Menjalankan Aplikasi Web

Jalankan **Backend** dan **Frontend** pada **2 terminal terpisah**.

### 1. Terminal 1 — Menjalankan Backend (FastAPI + WebSocket)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
*(Jika `.venv` sudah ada, cukup jalankan `.\.venv\Scripts\Activate.ps1` sebelum `uvicorn`.)*
- Server API berjalan di: `http://127.0.0.1:8000`
- Endpoint WebSocket *real-time*: `ws://127.0.0.1:8000/ws/predict`
- Dokumentasi interaktif Swagger UI (pengujian REST API): `http://127.0.0.1:8000/docs`

> Saat server menyala, pastikan log menampilkan:  
> `[INFO] Model Random Forest dimuat dari ...` dan `[INFO] Model FFNN dimuat dari ...`
> *(Catatan: Model kata dasar LSTM akan aktif jika berkas model LSTM sudah dilatih melalui `train_words.py`; jika belum ada, mode kata dasar berjalan dalam mode demo.)*

---

### 2. Terminal 2 — Menjalankan Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```

> **Catatan Windows PowerShell:** Jika muncul error *Execution Policy* (`npm.ps1 cannot be loaded because running scripts is disabled`), gunakan **`npm.cmd`**:
> ```powershell
> cd frontend
> npm.cmd install
> npm.cmd run dev
> ```

- Buka peramban (Chrome / Edge / Opera) pada URL yang ditampilkan Vite (biasanya `http://localhost:5173`).
- Klik **Mulai Menerjemahkan** -> **Izinkan Kamera**.
- Pastikan muncul badge hijau **`WS`** di pojok kanan atas pratinjau kamera yang menandakan koneksi WebSocket aktif.

---

## Pipeline Pengumpulan Data, Pelatihan Model, & Pengujian (`ml_pipeline/`)

Semua perintah di bawah dijalankan dari folder akar proyek (`Proyek3/`):

### A. Jalur Abjad SIBI (Random Forest & FFNN)
1. **Ekstrak dataset gambar `.jpg` (Kaggle)** dari `backend/data/SIBI/` ke CSV 63 fitur:
   ```powershell
   python backend/ml_pipeline/import_sibi_images.py
   ```
   *(Opsional: tambah sampel rekaman mandiri lewat webcam dengan `python backend/ml_pipeline/collect_letters.py`)*
2. **Latih & evaluasi perbandingan Random Forest vs FFNN** (otomatis menyimpan `.pkl`, `.pt`, metrik CSV, dan gambar *Confusion Matrix* PNG ke `backend/evaluation/`):
   ```powershell
   python backend/ml_pipeline/train_letters.py
   ```

### B. Jalur Kata Dasar SIBI (LSTM — 30 Bingkai)
1. **Rekam urutan gerakan 30 bingkai** via webcam:
   ```powershell
   python backend/ml_pipeline/collect_words.py
   ```
2. **Latih & evaluasi model LSTM**:
   ```powershell
   python backend/ml_pipeline/train_words.py
   ```

### C. Pengujian Ketahanan Jarak, Pencahayaan, & Kinerja (Uji T-06, T-07, T-09)
```powershell
python backend/ml_pipeline/test_robustness.py
```

### D. Pengujian Unit API Backend
```powershell
cd backend
python -m unittest tests/test_api.py
```

---

## Hasil Evaluasi Model Abjad SIBI Saat Ini (24 Kelas, Data Uji Murni: 456 Sampel)

| Model | Akurasi | Precision | Recall | F1-Score | Latensi Rata-rata | Ukuran Model |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **FFNN (Default)** | **93,20%** | **0,9344** | **0,9320** | **0,9318** | **0,157 ms/frame** | **0,07 MB** |
| **Random Forest** | 86,40% | 0,8670 | 0,8640 | 0,8628 | 34,364 ms/frame | 4,72 MB |
