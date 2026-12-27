# MakanYuk API — REST API Sistem Pengambilan MBG Asisten dan Instruktur

REST API backend (Node.js, Express 5, PostgreSQL / Supabase, Sequelize ORM) untuk aplikasi mobile **MakanYuk** dan proyek akhir mata kuliah **Pengembangan Web Service (PWS)**. Menangani autentikasi JWT (access & refresh token), registrasi berbasis RBAC, pengelolaan akun (`Super Admin`, `Admin`, `Asisten Dosen`, `Instruktur`), data master (`matakuliah`, `periode_akademik`), jadwal penugasan, ringkasan makan siang harian, dan log broadcast.

## 1. Repositori & Berkas Pengumpulan

| Komponen | Tautan |
| --- | --- |
| Repositori API (PWS) | [0133_MakanYuk_PWS](https://github.com/fadilsyy/0133_MakanYuk_PWS) |
| Repositori Mobile | [0133_MakanYuk](https://github.com/fadilsyy/0133_MakanYuk) |
| Deployment Vercel | [makanyuk-api.vercel.app](https://makanyuk-api.vercel.app) |
| Swagger UI Online | [makanyuk-api.vercel.app/api-docs](https://makanyuk-api.vercel.app/api-docs) |
| ERD (Google Docs) | [Lihat ERD](https://docs.google.com/document/d/1HS9kkOwYycELAyMlEtmJ4jDqiwA__dFxsopkvegYmsg/edit) |
| Use Case Diagram (Google Docs) | [Lihat Use Case Diagram](https://docs.google.com/document/d/1J9kImRbmBENEyt4DJRkgIPvu8lkWOwj9Nbfvmb4RpoA/edit) |

## 2. Teknologi

| Komponen | Teknologi |
| --- | --- |
| Runtime | Node.js |
| Framework | Express 5 |
| Database | PostgreSQL (lokal / Supabase cloud) |
| ORM & Driver | Sequelize 6, `sequelize-cli`, `pg`, `pg-hstore` |
| Keamanan | `bcrypt`, JWT (`jsonwebtoken` access + refresh token), RBAC middleware |
| Dokumentasi API | OpenAPI 3.0.3 (`docs/openapi.json`) & Swagger UI CDN (`/api-docs`) |
| AI Chatbot | Groq REST API (`openai/gpt-oss-20b` / `openai/gpt-oss-120b`) + PostgreSQL View `v_person_publik` |
| Deployment | Vercel Serverless & Vercel Cron |

## 3. Arsitektur 4-Layer & Struktur Folder

| Folder / File | Fungsi |
| --- | --- |
| `server.js` | Entry point Express (mount Swagger, lazy DB init, ekspor `app` untuk Vercel) |
| `vercel.json` | Konfigurasi build, routing serverless, dan cron harian pembersihan log |
| `config/` | Konfigurasi Sequelize (`config.js`), koneksi DB (`db.js`), dan validasi env (`env.js`) |
| `models/` | 7 model Sequelize + asosiasi otomatis (`index.js`) |
| `routes/` | Definisi endpoint per modul (`auth`, `user`, `jadwal`, `log`, `master`, `chatbot`) |
| `controllers/` | Penanganan request/response HTTP standar `{ pesan, data, kesalahan }` |
| `services/` | Logika bisnis, transaksi, validasi, retensi 12 bulan, dan proteksi RBAC |
| `middleware/` | Autentikasi JWT, RBAC, `CRON_SECRET`, rate limiter, dan penangan error Sequelize/AppError |
| `utils/` | Helper respons, `AppError`, validasi, waktu WIB, peran, dan generator ID |
| `database/` | Migration (`migrations/`), seeder modular (`seeds/`), dan runner `seed.js` |
| `jobs/` | Job lokal pembersihan log > 24 bulan (`hapusLogLama.js`) |
| `docs/` | Spesifikasi OpenAPI (`openapi.json`) dan router Swagger UI (`swagger.js`) |
| `tests/` | Smoke test Swagger, OpenAPI parity route, lazy DB init, dan proteksi JWT |

## 4. Status Fitur

Legenda: ✅ selesai | ⏸️ ditunda (selaras progres aplikasi Mobile)

| No | Fitur | Status |
| --- | --- | :---: |
| 1 | Setup proyek & arsitektur 4-layer | ✅ |
| 2 | Migrasi PostgreSQL (Supabase) + Sequelize ORM + 7 entitas berelasi | ✅ |
| 3 | Autentikasi JWT (`login`, `refresh`, `register` berbasis RBAC) | ✅ |
| 4 | CRUDS Admin (khusus `Super Admin`) | ✅ |
| 5 | CRUDS Asisten Dosen & reset password (`Super Admin` & `Admin`) | ✅ |
| 6 | CRUDS Instruktur & reset password (`Super Admin` & `Admin`) | ✅ |
| 7 | CRUDS Jadwal Penugasan & ringkasan makan siang hari ini | ✅ |
| 8 | CRUDS Log Broadcast & pembersihan otomatis > 24 bulan | ✅ |
| 9 | CRUDS Data Master Mata Kuliah & Periode Akademik | ✅ |
| 10 | Profil pribadi (`/saya`) & ganti password (`/saya/password`) | ✅ |
| 11 | Dokumentasi Swagger / OpenAPI (`/api-docs`) & smoke test | ✅ |
| 12 | Adaptasi Vercel Serverless & Cron endpoint | ✅ |
| 13 | Chatbot AI Groq (`v_person_publik`, khusus `Admin` & `Super Admin`) | ✅ |
| 14 | QR Code harian & klaim MBG (`pengambilan_harian`) | ⏸️ |
| 15 | Broadcast push notification FCM (`perangkat`) | ⏸️ |

## 5. Daftar Endpoint Utama (Base URL: `/api/v1`)

Seluruh dokumentasi interaktif, schema request/response, dan tombol **Authorize (Bearer JWT)** tersedia di **`/api-docs`** (spesifikasi mentah di `/openapi.json`).

| Modul | Method & Endpoint | Akses |
| --- | --- | --- |
| Status | `GET /status` | Publik |
| Auth | `POST /auth/login`, `POST /auth/refresh` | Publik |
| Auth | `POST /auth/register` (`Admin` oleh Super Admin; `Asisten`/`Instruktur` oleh Super Admin/Admin) | JWT + RBAC |
| Admin | `GET/POST /admin`, `GET/PUT/DELETE /admin/:uname` | `Super Admin` |
| Asisten | `GET/POST /asisten`, `GET/PUT/DELETE /asisten/:uname`, `POST /asisten/:uname/reset-password` | `Super Admin`, `Admin` |
| Instruktur | `GET/POST /instruktur`, `GET/PUT/DELETE /instruktur/:uname`, `POST /instruktur/:uname/reset-password` | `Super Admin`, `Admin` |
| Profil | `GET /saya`, `PUT /saya/password` | `Asisten`, `Instruktur` |
| Jadwal | `GET/POST /jadwal`, `GET /jadwal/:penugasan_id`, `PUT/DELETE /jadwal/:uname/:hari`, `GET /ringkasan` | `Super Admin`, `Admin` |
| Log | `GET/POST /log`, `GET/PUT/DELETE /log/:id` | `Super Admin`, `Admin` |
| Cron Log | `GET /log/hapus-lama` | `Super Admin` / `CRON_SECRET` |
| Mata Kuliah | `GET/POST /matakuliah`, `GET/PUT/DELETE /matakuliah/:kode_mk` | `Super Admin`, `Admin` |
| Periode | `GET/POST /periode`, `GET/PUT/DELETE /periode/:periode_id` | `Super Admin`, `Admin` |
| Chatbot | `POST /chatbot` (`{ pertanyaan }`, Groq AI via view `v_person_publik`) | `Super Admin`, `Admin` |

## 6. Menjalankan secara Lokal

1. Pastikan **Node.js** dan **PostgreSQL** terpasang.
2. Install dependensi:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi database lokal (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_DATABASE`, `DB_DIALECT=postgres`), JWT, variabel seed Super Admin, serta `GROQ_API_KEY` (opsional untuk endpoint chatbot).
4. Jalankan migration dan seeder:
   ```bash
   npm run migrate
   npm run seed
   ```
5. Jalankan server pengembangan dan test:
   ```bash
   npm run dev
   npm test
   ```
6. Buka `http://localhost:3000/api-docs` untuk mencoba endpoint lewat Swagger UI.

## 7. Deployment Vercel + Supabase

1. Buat project **Supabase** dan salin connection string PostgreSQL ke environment variable Vercel sebagai **`POSTGRES_URL`**.
2. Set environment variables berikut di dashboard Vercel:
   - `NODE_ENV=production`
   - `POSTGRES_URL=<connection-string-supabase>`
   - `JWT_SECRET=<rahasia-access>`
   - `JWT_REFRESH_SECRET=<rahasia-refresh>`
   - `JWT_ACCESS_EXPIRES=15m`
   - `JWT_REFRESH_EXPIRES=1d`
   - `CRON_SECRET=<rahasia-cron>`
   - `GROQ_API_KEY=<api-key-groq>`
   - `GROQ_MODEL=openai/gpt-oss-20b`
3. Jalankan migration & seed terhadap database Supabase dari lokal (opsional satu kali), lalu deploy repository ke Vercel.

## 8. Progress Mingguan (Weekly Progress)

### Minggu 1 (23 November 2026 – 29 November 2026)
- **Setup Awal Proyek** (`35a356d`): Inisialisasi Node.js, struktur folder awal, konfigurasi `.gitignore`, dan README.

### Minggu 2 (14 Desember 2026 – 20 Desember 2026)
- **Fondasi API, Auth & CRUD** (`831da3b`, `19eae91`, `17a31be`, `bbe16f8`, `16feb2e`, `3221eed`): Implementasi koneksi DB, JWT login/refresh, middleware otorisasi, validasi, manajemen user, jadwal, log, dan profil pribadi.
- **Refaktor Skema & Performa** (`edb43a7`, `5a9cac2`): Penyempurnaan relasi tabel, penanganan peran pengguna, dan penyederhanaan query.

### Minggu 3 (21 Desember 2026 – 27 Desember 2026)
- **Arsitektur 4-Layer & Seed Modular** (`dbd8976`, `ccb61fa`, `3ab4fcf`, `7100bd2`, `687a61f`, `2e942b3`): Pemisahan `routes → controllers → services → models`, transaksi DB, aturan retensi 12 bulan, dan penyelarasan seeder mata kuliah/penugasan.
- **Migrasi PostgreSQL, Sequelize & `bcrypt`** (`e17e9eb`): Migrasi penuh dari `mysql2` + `bcryptjs` ke PostgreSQL (Supabase), Sequelize ORM (7 model + migration awal + 9 seeder), dan `bcrypt`, serta pembersihan file kosong.
- **Auth Register RBAC & CRUDS Master** (`d76a992`): Penambahan `POST /api/v1/auth/register` terproteksi RBAC, CRUDS `matakuliah` & `periode_akademik`, serta endpoint `GET` detail per item (total 44 operasi).
- **Swagger / OpenAPI & Smoke Test** (`bea36a4`): Penambahan `docs/openapi.json`, Swagger UI CDN (`docs/swagger.js`), dan `tests/swagger.test.js` (`node:test`).
- **Adaptasi Vercel Serverless, Cron & README** (`f069ddb`): Lazy DB init, ekspor `app`, endpoint `GET /api/v1/log/hapus-lama` (`Super Admin`/`CRON_SECRET`), `vercel.json`, update test, dan pembaruan penuh README.
- **Chatbot AI Groq & Hardening Keamanan** (`95efa47`, `d18d1f4`): Integrasi Groq API (`openai/gpt-oss-20b`), PostgreSQL view `v_person_publik`, rate limiter, security headers, `timingSafeEqual` pada `CRON_SECRET`, sanitasi XSS, anti-prompt-injection, dan kompresi konteks hemat TPM.
- **Perbaikan RBAC Register & Finalisasi README** (`7aed5ea`): Urutan middleware `izinkanPeran` pada `POST /auth/register`, regression test, serta pengisian tautan live Vercel dan Swagger UI online.
- **Tautan Berkas Pengumpulan** *(commit tahap ini)*: Penambahan tautan publik Google Docs ERD & Use Case Diagram serta penyempurnaan akhir README.
