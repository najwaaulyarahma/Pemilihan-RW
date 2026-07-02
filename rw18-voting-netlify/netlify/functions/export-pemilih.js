// Netlify Function: generate & download daftar pemilih + kode (.xlsx)
// Menggantikan endpoint /api/export/pemilih.

const XLSX = require('xlsx');
const { supabase } = require('./_supabase');

exports.handler = async () => {
  try {
    const { data } = await supabase.from('kv_store').select('value').eq('key', 'rw18-voters').maybeSingle();
    const voters = data ? JSON.parse(data.value) : [];

    const rows = voters.map(v => ({ 'Kode Pemilih': v.code, 'Nama': v.name }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 14 }, { wch: 30 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Daftar Pemilih');

    const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="daftar-pemilih-rw18.xlsx"'
      },
      body: base64,
      isBase64Encoded: true
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
