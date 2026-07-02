// Netlify Function: import daftar pemilih dari file Excel.
// Menggantikan endpoint /api/import/pemilih.
//
// Catatan: Netlify Functions tidak menerima multipart/form-data dengan mudah,
// jadi di sini file dikirim sebagai base64 dalam body JSON
// (lihat perubahan di public/app.js pada fungsi importBtn).

const XLSX = require('xlsx');
const { supabase, jsonResponse } = require('./_supabase');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return jsonResponse(405, { error: 'method not allowed' });

  try {
    const { fileBase64 } = JSON.parse(event.body || '{}');
    if (!fileBase64) return jsonResponse(400, { error: 'File tidak ditemukan' });

    const buf = Buffer.from(fileBase64, 'base64');
    const wb = XLSX.read(buf, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    const names = rows.map(row => {
      const key = Object.keys(row).find(k => /^nama$|^name$/i.test(k.trim()));
      const val = key ? row[key] : Object.values(row)[0];
      return (val || '').toString().trim();
    }).filter(Boolean);

    if (!names.length) {
      return jsonResponse(400, { error: 'Tidak ada nama yang ditemukan di file.' });
    }

    const { data: existing } = await supabase
      .from('kv_store').select('value').eq('key', 'rw18-voters').maybeSingle();
    const voters = existing ? JSON.parse(existing.value) : [];

    if (voters.length + names.length > 300) {
      return jsonResponse(400, { error: `Total pemilih akan melebihi 300 (kapasitas maksimal sistem ini). Saat ini: ${voters.length}.` });
    }

    let n = voters.length;
    names.forEach(name => {
      n++;
      voters.push({ code: 'P' + String(n).padStart(3, '0'), name });
    });

    const { error } = await supabase
      .from('kv_store')
      .upsert({ key: 'rw18-voters', value: JSON.stringify(voters) }, { onConflict: 'key' });

    if (error) return jsonResponse(500, { error: error.message });

    return jsonResponse(200, { added: names.length, total: voters.length });
  } catch (e) {
    return jsonResponse(500, { error: e.message });
  }
};
