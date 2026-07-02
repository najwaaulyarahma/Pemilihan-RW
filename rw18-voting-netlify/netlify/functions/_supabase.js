// Koneksi Supabase yang dipakai bersama oleh semua Netlify Function.
// SUPABASE_URL dan SUPABASE_SERVICE_KEY diambil dari Environment Variables
// yang di-set di dashboard Netlify (Site settings → Environment variables).

const { createClient } = require('@supabase/supabase-js');

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
  console.error('SUPABASE_URL / SUPABASE_SERVICE_KEY belum di-set di environment variables.');
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

function jsonResponse(statusCode, obj) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(obj)
  };
}

module.exports = { supabase, jsonResponse };
