# Changelog

Semua perubahan penting pada proyek TraceAI dicatat dalam dokumen ini berdasarkan riwayat pengembangan repositori dan penyebaran produksi.

## [2026-12-04] Konfigurasi & Deploy Backend ke Vercel

### Ditambahkan
- `Backend/api/index.py`: Entrypoint serverless FastAPI yang mengekspor instance `app` dari `Backend/main.py` untuk runtime Vercel Python.
- `Backend/vercel.json`: Konfigurasi Vercel Fluid Compute (`"fluid": true`), `maxDuration: 60`, pengecualian direktori lokal (`venv`, `.venv`, `__pycache__`, `*.md`), variabel build `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` untuk mendukung bundel ML hingga 5 GB, serta `rewrites` seluruh rute ke `/api/index.py`.
- `Backend/.vercelignore`: Mengecualikan `venv/`, `__pycache__/`, `.env`, `temp_uploads/`, dan `.git/` dari arsip unggahan tanpa menghilangkan direktori `models/`.
- Deploy produksi aktif pada `https://traceai-backend.vercel.app` dengan verifikasi langsung `200 OK` pada `GET /`, `OPTIONS /api/v1/scan`, dan `POST /api/v1/scan`.

### Diubah
- `Backend/main.py`: Mengubah konfigurasi `CORSMiddleware` agar membaca environment variable `ALLOWED_ORIGINS` secara dinamis dengan fallback wildcard (`*`) untuk mengizinkan permintaan lintas-origin dari domain frontend mana pun.
- `Backend/requirements.txt`: Menambahkan `--extra-index-url https://download.pytorch.org/whl/cpu` dan mematok `torch==2.6.0+cpu` serta `torchvision==0.21.0+cpu` agar memenuhi syarat minimum `transformers` (`PyTorch >= 2.6`) tanpa menyertakan pustaka CUDA.

---

## [2026-12-01] Deteksi Area Anomali & Penyempurnaan Responsivitas Mobile

### Ditambahkan
- `Backend/main.py`: Menambahkan array `detections` pada respons `/api/v1/scan` dengan koordinat persentase responsif `0-100` (`{ id, finding, category, label, confidence, box: { x, y, width, height } }`) yang diekstrak dari peta aktivasi Grad-CAM dan probabilitas patch Swin Transformer; mengembalikan `[]` saat gambar terklasifikasi `NON_AI`.
- `Front_end/traceai-web/src/components/AnalysisScreen.jsx` & `EvidenceScreen.jsx`: Menampilkan kotak area deteksi langsung di atas gambar (`object-contain`), sakelar `Tampilkan Area Deteksi` serta `Peta Panas`, dan sinkronisasi sorot dua arah (`hover`, `focus`, maupun ketuk kartu/kotak) antara gambar dengan panel `Indikator Visual`.
- `Front_end/traceai-web/src/components/ImageLightbox.jsx`: Menambahkan sakelar lapisan `Tampilkan Area Deteksi` dan `Peta Panas` di dalam modal perbesaran gambar, serta tata letak header grid 2 baris khusus layar sempit.

### Diubah
- `Front_end/traceai-web/src/lib/detect.js` & `evidence.js`: Menambahkan parser terpadu `extractDetectionsFromDetails` untuk membaca format `detections` (persentase `0-100`), `anomalies`, maupun `regions` lama tanpa jatuh ke fallback kosong palsu.
- `Front_end/traceai-web/src/components/InteractiveBackground.jsx`: Menghapus penulisan ukuran piksel inline (`canvas.style.width` / `canvas.style.height`) yang memicu tampilan ter-*zoom out* pada viewport mobile `375px`, serta menambahkan `ResizeObserver` dan dukungan `visualViewport`.
- `Front_end/traceai-web/index.html`, `index.css`, `App.jsx`, & `HomeScreen.jsx`: Memastikan satu tag `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`, mengunci `w-full max-w-full overflow-x-hidden` pada `html`, `body`, dan `#root`, menyesuaikan padding mobile `px-4`, serta mengunci `min-w-0 w-full` pada kedua kolom anak grid utama.
- `Front_end/traceai-web/src/components/Dropzone.jsx`: Menumpuk tombol **Pilih File dari Galeri** dan **Ambil Foto Kamera** secara vertikal penuh di layar `< 640px` (`flex-col sm:flex-row`).
- `Front_end/traceai-web/src/components/RecentScans.jsx`: Menyusun header kartu menggunakan grid adaptif sehingga tombol **Hapus Semua** dan **Lihat Semua** tetap sejajar satu baris (`flex-nowrap`, `whitespace-nowrap`, `shrink-0`), serta mengunci baris item (`p-2.5 gap-2.5`) dengan `min-w-0 flex-1 overflow-hidden` dan `truncate` pada nama berkas maupun baris dimensi.
- `Front_end/traceai-web/src/components/Header.jsx`, `Footer.jsx`, `HistoryScreen.jsx`, `ScanThumb.jsx`, `ScoreBadge.jsx`, & `Toast.jsx`: Menerapkan target sentuh minimal `44x44px` dengan jarak aman antar-tombol, menyusun footer ringkas untuk mobile (`gap-2 py-4`), menormalkan perataan label kotak deteksi di tepi kanan gambar, dan menyesuaikan *safe-area inset*.

---

## [2026-11-25] Pembaruan Aset Logo, Retouch Tema, & Dokumentasi Profesional

### Ditambahkan
- `logo/logo.jpeg` & `Front_end/traceai-web/public/logo/logo.jpeg`: Menggunakan aset logo resmi TraceAI untuk tampilan merek di header dan favicon peramban (`index.html`).

### Diubah
- `Front_end/traceai-web/src/components/TraceLogo.jsx` & `Header.jsx`: Mengganti ikon SVG lama dengan gambar `/logo/logo.jpeg` berbingkai `rounded-xl` dan transisi hover halus.
- `Front_end/traceai-web/src/index.css`, `Dropzone.jsx`, `HomeScreen.jsx`, `RecentScans.jsx`, & `Footer.jsx`: Menyempurnakan token kontras Light Mode dan Dark Mode, memperhalus transisi permukaan kartu, serta meningkatkan keterbacaan teks sekunder.
- `README.md`: Memperbarui dokumentasi utama agar ringkas, bebas emoji, dan mencerminkan spesifikasi arsitektur Swin Transformer serta alur penggunaan terbaru.

---

## [2026-11-24] Migrasi Model Swin Transformer, Redesign Frontend, & Lightbox

### Ditambahkan
- Model utama Hugging Face `SwinForImageClassification` (`v6_product_matched_antiforgetting_fp16`, fine-tuned dari `Organika/sdxl-detector`) beserta `Backend/models/config.json`, `preprocessor_config.json`, dan `traceai_config_final.json`.
- `Front_end/traceai-web/src/hooks/useTheme.js`: Pengelolaan tema Terang/Gelap yang tersimpan ke `localStorage` (`traceai:theme`) dan inisialisasi bebas kedip pada `index.html`.
- `Front_end/traceai-web/src/components/ImageLightbox.jsx`: Modal inspeksi layar penuh dengan zoom bertahap (`100%`, `150%`, `200%`, `300%`) dan pintasan keyboard (`Esc`, `+`, `-`, `0`).
- `Front_end/traceai-web/src/components/InteractiveBackground.jsx` & `Footer.jsx`: Latar kanvas pola matriks halftone interaktif dengan tombol jeda animasi dan dukungan `prefers-reduced-motion`.
- `Front_end/traceai-web/src/hooks/useRecentScans.js`, `RecentScans.jsx`, & `HistoryScreen.jsx`: Fitur hapus item individual (`removeScan`) dan hapus seluruh riwayat (`clearScans`) disertai panel konfirmasi, pencarian nama berkas, filter status, dan mode tampilan daftar/grid.

### Diubah
- `Backend/main.py` & `Backend/ai_pipeline.md`: Memuat `model.safetensors` (`fp16` yang dikonversi ke `float32`) secara lokal (`local_files_only=True`), menerapkan prapemrosesan `224x224 center_crop_fit` (Bicubic), mengaktifkan Test-Time Augmentation dua arah (`tta: true`), menerapkan ambang `0.65`, melakukan validasi silang label (`0: NON_AI`, `1: AI_GENERATED`), menambahkan objek `image_meta` dan `model_info` ke respons `/api/v1/scan`, serta mengekstrak peta aktivasi Grad-CAM dari `last_hidden_state` Swin (`7x7`) yang diproyeksikan ulang ke rasio gambar asli.
- `Front_end/traceai-web/src/`: Merombak total desain seluruh halaman (`HomeScreen.jsx`, `AnalysisScreen.jsx`, `EvidenceScreen.jsx`, `HistoryScreen.jsx`) menggunakan `Plus Jakarta Sans` untuk teks UI dan `JetBrains Mono` khusus untuk data teknis numerik, serta mengubah pratinjau gambar dari terpotong menjadi proporsional utuh (`object-contain`).

---

## [2026-11-18 s.d. 2026-11-19] Kalibrasi Model 384px & Sinkronisasi Backend-Frontend

### Ditambahkan
- `training_results/`: Menyimpan artefak evaluasi pelatihan (`experiment_summary.json`, `selected_threshold.json`, `test_metrics.csv`, `test_predictions.csv`, `validation_threshold_search.csv`, kurva ROC, dan matriks konfusi).
- `Backend/models/traceai_config_final.json`: Menambahkan profil konfigurasi model `final` generasi EfficientNet-B0 (`384x384`, threshold `0.12`).

### Diperbaiki
- `Backend/main.py`: Memasangkan setiap berkas bobot dengan konfigurasi yang sesuai agar ambang batas dan dimensi input tidak tertukar antara profil `final` (`384x384`, ambang `0.12`) dan `revised` (`224x224`); menambahkan ekstraksi peta panas Grad-CAM serta koordinat `anomalies` nyata; membuka akses CORS untuk port `5173` dan `5174`.
- `Front_end/traceai-web/src/lib/detect.js`, `evidence.js`, `verdict.js`, `AnalysisScreen.jsx`, `EvidenceScreen.jsx`, & `ScoreBadge.jsx`: Menghapus fungsi fallback mock lokal (`mockDetect`), menyinkronkan pembacaan kunci JSON API (`ai_probability`, `is_ai_generated`, `threshold`, `anomalies`, `heatmap`, `breakdown`), serta memperbaiki parsing bounding box agar overlay bukti temuan sinkron dengan status indikator.

---

## [2026-11-08 s.d. 2026-11-13] Inisialisasi Proyek & Integrasi Inferensi Awal

### Ditambahkan
- Inisialisasi struktur proyek full-stack beserta dokumen spesifikasi awal (`PRD.md`, `README.md`, `Backend/ai_pipeline.md`, `Backend/backend_rules.md`, `Backend/DEPLOYMENT_AND_ENV.md`, dan `Front_end/front_end_guide.md`).
- `Backend/main.py`: Membangun server FastAPI (`/api/v1/scan`), validasi tipe MIME (`image/jpeg`, `image/png`, `image/webp`) dan batas ukuran `10 MB`, ekstraksi metadata EXIF via `exifread`, serta pemuatan model awal `EfficientNet-B0` (`traceai_config_revised.json`).
- `Front_end/traceai-web/`: Membangun antarmuka awal React + Vite + Tailwind CSS v4 mencakup komponen unggah gambar (`Dropzone`), layar hasil (`AnalysisScreen`), rincian bukti (`EvidenceScreen`), riwayat (`HistoryScreen`), serta penyimpanan lokal (`useRecentScans`).
