// Netlify Function: GET / POST / DELETE key-value ke tabel Supabase "kv_store".
// Menggantikan endpoint /api/storage yang dulunya jalan di server Express.

const { supabase, jsonResponse } = require('./_supabase');

exports.handler = async (event) => {
  const { httpMethod, queryStringParameters, body } = event;

  try {
    if (httpMethod === 'GET') {
      const key = queryStringParameters && queryStringParameters.key;
      if (!key) return jsonResponse(400, { error: 'key wajib diisi' });

      const { data, error } = await supabase
        .from('kv_store')
        .select('value')
        .eq('key', key)
        .maybeSingle();

      if (error) return jsonResponse(500, { error: error.message });
      if (!data) return jsonResponse(404, { error: 'not found' });
      return jsonResponse(200, { key, value: data.value });
    }

    if (httpMethod === 'POST') {
      const { key, value } = JSON.parse(body || '{}');
      if (!key) return jsonResponse(400, { error: 'key wajib diisi' });

      const { error } = await supabase
        .from('kv_store')
        .upsert({ key, value }, { onConflict: 'key' });

      if (error) return jsonResponse(500, { error: error.message });
      return jsonResponse(200, { key, value });
    }

    if (httpMethod === 'DELETE') {
      const key = queryStringParameters && queryStringParameters.key;
      if (!key) return jsonResponse(400, { error: 'key wajib diisi' });

      const { error } = await supabase.from('kv_store').delete().eq('key', key);
      if (error) return jsonResponse(500, { error: error.message });
      return jsonResponse(200, { key, deleted: true });
    }

    return jsonResponse(405, { error: 'method not allowed' });
  } catch (e) {
    return jsonResponse(500, { error: e.message });
  }
};
