# Pemilihan RW 18 — Versi Netlify + Supabase

Ini versi hosting **permanen dan gratis**: frontend + backend jalan di
**Netlify** (sebagai Netlify Functions), dan semua data (config, pemilih,
suara, tally) tersimpan aman di **Supabase** (database Postgres asli, tidak
akan hilang meski Netlify redeploy/restart).

## Kenapa dua layanan?

- **Netlify** hanya bisa menjalankan kode (functions) secara sementara per
  request — tidak cocok untuk *menyimpan* file. Makanya butuh database
  terpisah.
- **Supabase** menyediakan database Postgres gratis yang datanya permanen.

---

## Bagian 1 — Setup Supabase (buat databasenya dulu)

1. Buka **https://supabase.com** → **Start your project** → sign up (bisa pakai akun GitHub/Google).
2. Klik **New Project**.
   - Name: bebas, misal `pemilihan-rw18`
   - Database Password: buat password (simpan baik-baik, jarang dipakai lagi tapi jaga-jaga)
   - Region: pilih yang terdekat, misal `Southeast Asia (Singapore)`
   - Klik **Create new project** (tunggu ~1-2 menit sampai project siap)
3. Setelah project siap, di sidebar kiri klik **SQL Editor** → **New query**.
4. Buka file `supabase-setup.sql` yang saya sertakan di folder proyek ini, copy semua isinya, paste ke SQL Editor, lalu klik **Run**.
   - Ini akan membuat tabel `kv_store` tempat semua data aplikasi disimpan.
5. Di sidebar kiri klik **Project Settings** (ikon gerigi) → **API**.
   - Catat **Project URL** (bentuknya `https://xxxxx.supabase.co`)
   - Catat **service_role key** (di bagian "Project API keys" — klik "Reveal" untuk melihatnya. **Ini rahasia, jangan disebar/di-commit ke git publik.**)

---

## Bagian 2 — Setup Netlify (hosting aplikasinya)

Cara termudah adalah lewat **GitHub**, supaya Netlify bisa auto-deploy tiap kali kamu update kode.

### 2a. Upload proyek ke GitHub

1. Buka **https://github.com** → sign up kalau belum punya akun.
2. Klik **New repository** → beri nama misal `pemilihan-rw18` → **Create repository**.
3. Di VS Code, buka terminal di folder proyek ini (`rw18-voting-netlify`), lalu jalankan:
   ```powershell
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/USERNAME-KAMU/pemilihan-rw18.git
   git push -u origin main
   ```
   (Ganti `USERNAME-KAMU` dengan username GitHub kamu. Kalau `git` belum ter-install, download dari https://git-scm.com — sama seperti install Node.js kemarin.)

### 2b. Hubungkan ke Netlify

1. Buka **https://www.netlify.com** → sign up (paling gampang pakai **"Sign up with GitHub"**, biar langsung nyambung).
2. Klik **Add new site** → **Import an existing project** → **Deploy with GitHub**.
3. Pilih repository `pemilihan-rw18` yang tadi di-push.
4. Di halaman konfigurasi build, biasanya sudah otomatis kebaca dari `netlify.toml`:
   - Publish directory: `public`
   - Functions directory: `netlify/functions`
   Kalau belum otomatis, isi manual seperti itu.
5. **Sebelum klik Deploy**, buka bagian **Environment variables** (atau bisa juga ditambahkan nanti lewat Site settings), tambahkan:
   | Key | Value |
   |---|---|
   | `SUPABASE_URL` | Project URL dari Supabase tadi |
   | `SUPABASE_SERVICE_KEY` | service_role key dari Supabase tadi |
6. Klik **Deploy site**. Tunggu 1-2 menit.
7. Setelah selesai, Netlify kasih URL otomatis seperti `https://random-name-123.netlify.app` — itu sudah bisa langsung diakses siapa saja.

### 2c. (Opsional) Ganti ke domain yang lebih rapi

Di **Site settings → Domain management**, kamu bisa ganti subdomain gratis dari Netlify (misal `pemilihan-rw18-kenaruhan.netlify.app`), atau hubungkan domain sendiri kalau punya.

---

## Bagian 3 — Testing lokal sebelum deploy (opsional tapi disarankan)

Supaya bisa coba dulu di laptop sebelum orang lain akses:

```powershell
npm install
npm install -g netlify-cli
netlify dev
```

Buat file `.env` di root folder (jangan di-commit ke git — sudah otomatis diabaikan lewat `.gitignore`) isinya:
```
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_KEY=isi-service-role-key-di-sini
```

Lalu buka `http://localhost:8888` (bukan 3000 — Netlify CLI pakai port 8888 secara default).

---

## Update kode setelah live

Setiap kali kamu ubah kode dan mau update yang sudah live, tinggal:
```powershell
git add .
git commit -m "update fitur X"
git push
```
Netlify otomatis build & deploy ulang dalam ~1 menit.

---

## Checklist sebelum hari-H

- [ ] Ganti kata sandi panitia default (`panitia18`) lewat Panel Panitia → Pengaturan
- [ ] Isi nama & visi-misi calon yang benar
- [ ] Import/tambahkan daftar pemilih
- [ ] Test 1-2 kali coblos dari kode dummy, lalu **Reset Semua Data Pemilihan** di tab Pengaturan sebelum hari-H beneran
- [ ] Share URL Netlify ke semua panitia
