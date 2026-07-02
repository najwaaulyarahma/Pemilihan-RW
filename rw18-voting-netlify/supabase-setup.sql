-- Jalankan ini di Supabase Dashboard → SQL Editor → New query → Run

create table if not exists kv_store (
  key text primary key,
  value text not null,
  updated_at timestamptz default now()
);

-- (Opsional tapi disarankan) Aktifkan Row Level Security dan hanya izinkan
-- akses lewat service_role key (yang dipakai Netlify Functions di server,
-- bukan dari browser), supaya data tidak bisa diakses/diubah langsung dari
-- luar tanpa lewat aplikasi ini.
alter table kv_store enable row level security;

-- Tidak ada policy dibuat untuk anon/public — dengan RLS aktif dan tanpa
-- policy, hanya request yang pakai service_role key yang bisa baca/tulis.
