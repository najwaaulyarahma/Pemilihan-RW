// Polyfill window.storage — meniru API storage milik Claude Artifact,
// tapi datanya beneran tersimpan di server (file data/db.json) lewat REST API.
// Ini yang bikin data sinkron di semua perangkat panitia, bukan cuma di 1 HP/laptop.

window.storage = {
  async get(key) {
    const res = await fetch(`/api/storage?key=${encodeURIComponent(key)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('storage.get gagal: ' + res.status);
    return res.json(); // { key, value }
  },

  async set(key, value) {
    const res = await fetch('/api/storage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value })
    });
    if (!res.ok) throw new Error('storage.set gagal: ' + res.status);
    return res.json(); // { key, value }
  },

  async delete(key) {
    const res = await fetch(`/api/storage?key=${encodeURIComponent(key)}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('storage.delete gagal: ' + res.status);
    return res.json(); // { key, deleted:true }
  },

  async list(prefix) {
    const res = await fetch(`/api/storage-list?prefix=${encodeURIComponent(prefix || '')}`);
    if (!res.ok) throw new Error('storage.list gagal: ' + res.status);
    return res.json(); // { keys: [...] }
  }
};
