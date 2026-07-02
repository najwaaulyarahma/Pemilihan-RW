// Netlify Function: list semua key yang diawali prefix tertentu.
// Menggantikan endpoint /api/storage-list.

const { supabase, jsonResponse } = require('./_supabase');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return jsonResponse(405, { error: 'method not allowed' });

  const prefix = (event.queryStringParameters && event.queryStringParameters.prefix) || '';

  try {
    // "prefix%" pola LIKE di Postgres — cocok dengan awalan seperti "rw18-voted:"
    const { data, error } = await supabase
      .from('kv_store')
      .select('key')
      .like('key', `${prefix}%`);

    if (error) return jsonResponse(500, { error: error.message });
    return jsonResponse(200, { keys: (data || []).map(r => r.key) });
  } catch (e) {
    return jsonResponse(500, { error: e.message });
  }
};
