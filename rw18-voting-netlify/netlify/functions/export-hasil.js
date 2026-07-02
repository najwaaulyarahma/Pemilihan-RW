// Netlify Function: generate & download rekap hasil suara (.xlsx)
// Menggantikan endpoint /api/export/hasil.

const XLSX = require('xlsx');
const { supabase } = require('./_supabase');

async function getVal(key, fallback) {
  const { data } = await supabase.from('kv_store').select('value').eq('key', key).maybeSingle();
  return data ? JSON.parse(data.value) : fallback;
}

exports.handler = async () => {
  try {
    const config = await getVal('rw18-config', { candidates: [] });
    const tally = await getVal('rw18-tally', {});
    const voters = await getVal('rw18-voters', []);

    const totalVotes = Object.values(tally).reduce((a, b) => a + b, 0);
    const totalVoters = voters.length;

    const rows = config.candidates.map(c => ({
      'No. Urut': c.nomor,
      'Nama Calon': c.name,
      'Jumlah Suara': tally[c.id] || 0,
      'Persentase': totalVotes ? `${Math.round((tally[c.id] || 0) / totalVotes * 100)}%` : '0%'
    }));
    rows.push({});
    rows.push({ 'No. Urut': '', 'Nama Calon': 'Total Suara Masuk', 'Jumlah Suara': totalVotes, 'Persentase': '' });
    rows.push({ 'No. Urut': '', 'Nama Calon': 'Total Pemilih Terdaftar', 'Jumlah Suara': totalVoters, 'Persentase': '' });
    rows.push({ 'No. Urut': '', 'Nama Calon': 'Partisipasi', 'Jumlah Suara': totalVoters ? `${Math.round(totalVotes / totalVoters * 100)}%` : '0%', 'Persentase': '' });

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 10 }, { wch: 30 }, { wch: 14 }, { wch: 12 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Hasil Suara');

    const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="hasil-suara-rw18.xlsx"'
      },
      body: base64,
      isBase64Encoded: true
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
