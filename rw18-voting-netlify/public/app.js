const CFG_KEY = 'rw18-config';
const VOTERS_KEY = 'rw18-voters';
const TALLY_KEY = 'rw18-tally';
const VOTED_PREFIX = 'rw18-voted:';
const DEFAULT_ADMIN_PASS = 'panitia18';

const DEFAULT_CONFIG = {
  adminPassword: DEFAULT_ADMIN_PASS,
  votingOpen: true,
  candidates: [
    {id:'c1', nomor:1, name:'Calon RW 1', visi:'Isi nama & visi-misi lewat Panel Panitia → Pengaturan.'},
    {id:'c2', nomor:2, name:'Calon RW 2', visi:'Isi nama & visi-misi lewat Panel Panitia → Pengaturan.'},
    {id:'c3', nomor:3, name:'Calon RW 3', visi:'Isi nama & visi-misi lewat Panel Panitia → Pengaturan.'}
  ]
};

let state = { screen:'login', config:null, voters:[], currentVoter:null, selectedCandidate:null, adminAuthed:false, adminTab:'hasil' };

const app = document.getElementById('app');

async function loadConfig(){
  try{
    const r = await window.storage.get(CFG_KEY, true);
    state.config = r ? JSON.parse(r.value) : DEFAULT_CONFIG;
  }catch(e){ state.config = DEFAULT_CONFIG; }
}
async function saveConfig(){
  await window.storage.set(CFG_KEY, JSON.stringify(state.config), true);
}
async function loadVoters(){
  try{
    const r = await window.storage.get(VOTERS_KEY, true);
    state.voters = r ? JSON.parse(r.value) : [];
  }catch(e){ state.voters = []; }
}
async function saveVoters(){
  await window.storage.set(VOTERS_KEY, JSON.stringify(state.voters), true);
}
async function getVotedRecord(code){
  try{
    const r = await window.storage.get(VOTED_PREFIX+code, true);
    return r ? JSON.parse(r.value) : null;
  }catch(e){ return null; }
}
async function getTally(){
  try{
    const r = await window.storage.get(TALLY_KEY, true);
    return r ? JSON.parse(r.value) : {};
  }catch(e){ return {}; }
}
async function saveTally(t){
  await window.storage.set(TALLY_KEY, JSON.stringify(t), true);
}

function esc(s){ return (s||'').toString().replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

function render(){
  if(state.screen==='login') return renderLogin();
  if(state.screen==='booth') return renderBooth();
  if(state.screen==='confirm') return renderConfirm();
  if(state.screen==='adminLogin') return renderAdminLogin();
  if(state.screen==='adminPanel') return renderAdminPanel();
}

// ---------- LOGIN ----------
function renderLogin(){
  const closed = state.config && !state.config.votingOpen;
  app.innerHTML = `
    <div class="card">
      ${closed ? `<div class="error">Pemungutan suara sedang <b>ditutup</b> oleh panitia. Silakan tunggu instruksi lebih lanjut.</div>` : ''}
      <label>Kode Pemilih</label>
      <input type="text" id="codeInput" placeholder="Contoh: P001" autocomplete="off" style="text-transform:uppercase" ${closed?'disabled':''}>
      <div id="loginMsg"></div>
      <div style="height:14px"></div>
      <button class="btn btn-primary" id="verifyBtn" ${closed?'disabled':''}>Verifikasi Kode</button>
      <div class="small-note">Kode diberikan panitia setelah verifikasi identitas (KTP/undangan) secara langsung — ini menggantikan pengecekan sidik jari untuk mencegah pemilih ganda.</div>
    </div>
  `;
  const input = document.getElementById('codeInput');
  input.addEventListener('input', ()=> input.value = input.value.toUpperCase());
  input.addEventListener('keydown', e=>{ if(e.key==='Enter') doVerify(); });
  document.getElementById('verifyBtn').onclick = doVerify;
}

async function doVerify(){
  const msg = document.getElementById('loginMsg');
  const code = document.getElementById('codeInput').value.trim().toUpperCase();
  msg.innerHTML='';
  if(!code){ msg.innerHTML = `<div class="error">Masukkan kode pemilih Anda.</div>`; return; }
  const btn = document.getElementById('verifyBtn');
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span>Memeriksa...`;

  await loadVoters();
  const voter = state.voters.find(v=>v.code===code);
  if(!voter){
    btn.disabled=false; btn.innerHTML='Verifikasi Kode';
    msg.innerHTML = `<div class="error">Kode tidak terdaftar. Hubungi panitia untuk memastikan kode Anda.</div>`;
    return;
  }
  const votedRecord = await getVotedRecord(code);
  if(votedRecord){
    btn.disabled=false; btn.innerHTML='Verifikasi Kode';
    msg.innerHTML = `<div class="error"><b>${esc(voter.name)}</b> tercatat sudah memilih pada ${new Date(votedRecord.time).toLocaleString('id-ID')}. Satu kode hanya berlaku sekali.</div>`;
    return;
  }
  state.currentVoter = voter;
  state.selectedCandidate = null;
  state.screen = 'booth';
  render();
}

// ---------- BOOTH ----------
function renderBooth(){
  const cands = state.config.candidates;
  app.innerHTML = `
    <div class="card">
      <div class="small-note" style="margin-top:0;margin-bottom:16px;">Pemilih: <b>${esc(state.currentVoter.name)}</b> · Kode ${esc(state.currentVoter.code)}</div>
      <label style="margin-bottom:14px;">Pilih satu calon Ketua RW</label>
      <div id="candList"></div>
      <button class="btn btn-primary" id="submitVoteBtn" disabled>Coblos Pilihan Ini</button>
      <button class="btn btn-ghost" style="margin-top:10px;" id="cancelBtn">Batal, kembali</button>
    </div>
  `;
  const list = document.getElementById('candList');
  list.innerHTML = cands.map(c=>`
    <div class="candidate" data-id="${c.id}">
      <div class="avatar">${c.foto ? `<img src="${c.foto}" alt="">` : esc(c.name.trim()[0]||'?')}</div>
      <div class="cand-body">
        <div class="cand-nomor">CALON NOMOR ${c.nomor}</div>
        <div class="cand-name">${esc(c.name)}</div>
        <div class="cand-visi">${esc(c.visi)}</div>
      </div>
      <div class="radio-dot"></div>
    </div>
  `).join('');
  list.querySelectorAll('.candidate').forEach(el=>{
    el.onclick = ()=>{
      list.querySelectorAll('.candidate').forEach(x=>x.classList.remove('selected'));
      el.classList.add('selected');
      state.selectedCandidate = el.dataset.id;
      document.getElementById('submitVoteBtn').disabled = false;
    };
  });
  document.getElementById('submitVoteBtn').onclick = confirmVoteModal;
  document.getElementById('cancelBtn').onclick = ()=>{ state.screen='login'; render(); };
}

function confirmVoteModal(){
  const cand = state.config.candidates.find(c=>c.id===state.selectedCandidate);
  const bg = document.createElement('div');
  bg.className='modal-bg';
  bg.innerHTML = `
    <div class="modal">
      <h3>Konfirmasi Pilihan</h3>
      <p>Anda akan mencoblos <b>${esc(cand.name)}</b> (Nomor ${cand.nomor}). Pilihan tidak dapat diubah setelah ini.</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" id="modalCancel">Batal</button>
        <button class="btn btn-primary" id="modalConfirm">Ya, Coblos</button>
      </div>
    </div>
  `;
  document.body.appendChild(bg);
  document.getElementById('modalCancel').onclick = ()=> bg.remove();
  document.getElementById('modalConfirm').onclick = async ()=>{
    document.getElementById('modalConfirm').innerHTML = `<span class="spinner"></span>Menyimpan...`;
    document.getElementById('modalConfirm').disabled = true;
    await castVote(cand);
    bg.remove();
  };
}

async function castVote(cand){
  const code = state.currentVoter.code;
  // guard: re-check not already voted (race protection)
  const existing = await getVotedRecord(code);
  if(existing){
    state.screen='login'; render();
    setTimeout(()=>{ document.getElementById('loginMsg').innerHTML = `<div class="error">Kode ini baru saja tercatat memilih dari perangkat lain.</div>`; },50);
    return;
  }
  const record = { name: state.currentVoter.name, candidate: cand.id, candidateName: cand.name, time: Date.now() };
  await window.storage.set(VOTED_PREFIX+code, JSON.stringify(record), true);

  const tally = await getTally();
  tally[cand.id] = (tally[cand.id]||0) + 1;
  await saveTally(tally);

  state.lastVoteCandidate = cand;
  state.screen = 'confirm';
  render();
}

// ---------- CONFIRM ----------
function renderConfirm(){
  app.innerHTML = `
    <div class="card" style="text-align:center;">
      <div class="stamp-wrap">
        <div class="stamp">
          <div class="s-top">RW 18</div>
          <div class="s-mid">SAH</div>
          <div class="s-bot">Kenaruhan</div>
        </div>
      </div>
      <h3 style="font-family:'Fraunces',serif;font-size:20px;margin:4px 0 8px;">Suara Anda Tercatat</h3>
      <p style="font-size:14px;color:var(--ink-soft);line-height:1.5;">
        Terima kasih, <b>${esc(state.currentVoter.name)}</b>. Pilihan Anda telah tersimpan aman dan tidak dapat diubah.
      </p>
      <button class="btn btn-primary" style="margin-top:18px;" id="doneBtn">Selesai — Layar Berikutnya</button>
    </div>
  `;
  document.getElementById('doneBtn').onclick = ()=>{
    state.currentVoter=null; state.selectedCandidate=null; state.screen='login'; render();
  };
}

// ---------- ADMIN LOGIN ----------
function goAdminLogin(){ state.screen='adminLogin'; render(); }
function renderAdminLogin(){
  app.innerHTML = `
    <div class="card">
      <label>Kata Sandi Panitia</label>
      <input type="password" id="adminPass" placeholder="••••••••">
      <div id="adminMsg"></div>
      <div style="height:14px"></div>
      <button class="btn btn-gold" id="adminLoginBtn">Masuk Panel Panitia</button>
      <button class="btn btn-ghost" style="margin-top:10px;" id="adminBackBtn">Kembali ke layar pemilih</button>
    </div>
  `;
  document.getElementById('adminLoginBtn').onclick = async ()=>{
    const pass = document.getElementById('adminPass').value;
    if(pass === state.config.adminPassword){
      state.adminAuthed = true; state.screen='adminPanel'; state.adminTab='hasil'; render();
    }else{
      document.getElementById('adminMsg').innerHTML = `<div class="error">Kata sandi salah.</div>`;
    }
  };
  document.getElementById('adminBackBtn').onclick = ()=>{ state.screen='login'; render(); };
  document.getElementById('adminPass').addEventListener('keydown', e=>{ if(e.key==='Enter') document.getElementById('adminLoginBtn').click(); });
}

// ---------- ADMIN PANEL ----------
function renderAdminPanel(){
  app.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <div style="font-family:'Fraunces',serif;font-weight:700;font-size:18px;">Panel Panitia</div>
        <span class="pill ${state.config.votingOpen?'':'off'}">${state.config.votingOpen?'Pemungutan Dibuka':'Pemungutan Ditutup'}</span>
      </div>
      <div class="tabs">
        <button class="tab ${state.adminTab==='hasil'?'active':''}" data-t="hasil">Hasil</button>
        <button class="tab ${state.adminTab==='pemilih'?'active':''}" data-t="pemilih">Kelola Pemilih</button>
        <button class="tab ${state.adminTab==='pengaturan'?'active':''}" data-t="pengaturan">Pengaturan</button>
      </div>
      <div id="adminBody"></div>
      <button class="btn btn-ghost" style="margin-top:18px;" id="logoutAdmin">Keluar Panel Panitia</button>
    </div>
  `;
  document.querySelectorAll('.tab').forEach(t=>{
    t.onclick = ()=>{ state.adminTab = t.dataset.t; render(); };
  });
  document.getElementById('logoutAdmin').onclick = ()=>{ state.adminAuthed=false; state.screen='login'; render(); };

  const body = document.getElementById('adminBody');
  if(state.adminTab==='hasil') renderTabHasil(body);
  if(state.adminTab==='pemilih') renderTabPemilih(body);
  if(state.adminTab==='pengaturan') renderTabPengaturan(body);
}

async function renderTabHasil(body){
  body.innerHTML = `<div style="text-align:center;padding:20px;"><span class="spinner" style="border-color:rgba(27,42,74,0.25);border-top-color:var(--ink);"></span>Menghitung hasil...</div>`;
  const tally = await getTally();
  const totalVotes = Object.values(tally).reduce((a,b)=>a+b,0);
  const totalVoters = state.voters.length;
  const maxV = Math.max(1, ...state.config.candidates.map(c=>tally[c.id]||0));
  body.innerHTML = `
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-num">${totalVotes}</div><div class="stat-lbl">Suara Masuk</div></div>
      <div class="stat-box"><div class="stat-num">${totalVoters?Math.round(totalVotes/totalVoters*100):0}%</div><div class="stat-lbl">Partisipasi</div></div>
    </div>
    ${state.config.candidates.map(c=>{
      const v = tally[c.id]||0;
      const pct = totalVotes? Math.round(v/totalVotes*100):0;
      return `<div class="result-row">
        <div class="result-label"><span>No.${c.nomor} ${esc(c.name)}</span><span>${v} suara (${pct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${(v/maxV*100)}%"></div></div>
      </div>`;
    }).join('')}
    <button class="btn btn-ghost" id="resyncBtn" style="margin-top:6px;">Sinkronisasi Ulang (hitung dari data mentah)</button>
    <button class="btn btn-gold" id="exportHasilBtn" style="margin-top:10px;">Unduh Rekap Hasil (Excel)</button>
    <div class="small-note">Layar ini hanya terlihat oleh panitia yang memasukkan kata sandi. Gunakan "Sinkronisasi Ulang" sebelum mengumumkan hasil akhir untuk memastikan angka 100% akurat dari seluruh perangkat.</div>
  `;
  document.getElementById('exportHasilBtn').onclick = ()=>{
    window.location.href = '/api/export/hasil';
  };
  document.getElementById('resyncBtn').onclick = async ()=>{
    const btn = document.getElementById('resyncBtn');
    btn.disabled = true; btn.innerHTML = `<span class="spinner" style="border-color:rgba(27,42,74,0.25);border-top-color:var(--ink);"></span>Menyinkronkan...`;
    let list;
    try{ list = await window.storage.list(VOTED_PREFIX, true); }catch(e){ list = {keys:[]}; }
    const keys = (list && list.keys) || [];
    const newTally = {};
    for(const k of keys){
      try{
        const r = await window.storage.get(k, true);
        const rec = JSON.parse(r.value);
        newTally[rec.candidate] = (newTally[rec.candidate]||0)+1;
      }catch(e){}
    }
    await saveTally(newTally);
    renderTabHasil(body);
  };
}

function renderTabPemilih(body){
  body.innerHTML = `
    <label>Daftar Pemilih Terdaftar (${state.voters.length} orang)</label>
    <div class="voter-list-scroll" id="voterScroll">
      ${state.voters.length ? state.voters.map(v=>`<div><span>${esc(v.code)}</span><span>${esc(v.name)}</span></div>`).join('') : '<div style="padding:10px;color:var(--muted)">Belum ada pemilih terdaftar.</div>'}
    </div>
    <div style="height:16px"></div>
    <label>Tambah Pemilih Baru (satu nama per baris)</label>
    <textarea id="voterInput" placeholder="Contoh:&#10;Budi Santoso&#10;Siti Aminah&#10;Ahmad Fauzi"></textarea>
    <div id="pemilihMsg"></div>
    <div style="height:12px"></div>
    <button class="btn btn-primary" id="addVotersBtn">Tambahkan &amp; Buatkan Kode</button>
    <div class="small-note">Kode dibuat otomatis (P001, P002, ...) mengikuti urutan pendaftaran. Cetak/salin daftar ini untuk dibagikan panitia ke tiap pemilih setelah verifikasi identitas.</div>

    <div style="height:22px"></div>
    <label>Impor dari Excel</label>
    <input type="file" id="voterFileInput" accept=".xlsx,.xls">
    <div class="small-note" style="margin-top:6px;">File harus punya kolom bernama "Nama" (atau kolom pertama berisi nama). Kode dibuatkan otomatis, sama seperti input manual di atas.</div>
    <div id="importMsg"></div>
    <div style="height:10px"></div>
    <button class="btn btn-primary" id="importBtn">Tambahkan dari File Excel</button>

    <div style="height:22px"></div>
    <button class="btn btn-ghost" id="exportBtn">Salin Semua Kode ke Clipboard</button>
    <button class="btn btn-ghost" style="margin-top:10px;" id="exportExcelBtn">Unduh Daftar Pemilih (Excel)</button>

    <div style="height:26px"></div>
    <label style="color:var(--stamp);">Zona Berbahaya</label>
    <button class="btn btn-danger" id="clearVotersBtn">Hapus Semua Data Pemilih</button>
    <div class="small-note">Menghapus seluruh daftar pemilih beserta kode dan status "sudah memilih"-nya. Tidak menghapus tally hasil suara — reset itu terpisah lewat tab Pengaturan. Gunakan hanya untuk membersihkan data uji coba sebelum hari-H.</div>
  `;
  document.getElementById('addVotersBtn').onclick = async ()=>{
    const raw = document.getElementById('voterInput').value;
    const names = raw.split('\n').map(s=>s.trim()).filter(Boolean);
    const msg = document.getElementById('pemilihMsg');
    if(!names.length){ msg.innerHTML = `<div class="error">Masukkan minimal satu nama.</div>`; return; }
    if(state.voters.length + names.length > 300){
      msg.innerHTML = `<div class="error">Total pemilih akan melebihi 300 (kapasitas maksimal sistem ini). Saat ini: ${state.voters.length}.</div>`;
      return;
    }
    let n = state.voters.length;
    names.forEach(name=>{
      n++;
      state.voters.push({ code: 'P'+String(n).padStart(3,'0'), name });
    });
    await saveVoters();
    msg.innerHTML = `<div class="success-box">${names.length} pemilih berhasil ditambahkan.</div>`;
    renderTabPemilih(body);
  };
  document.getElementById('exportBtn').onclick = ()=>{
    const text = state.voters.map(v=>`${v.code}\t${v.name}`).join('\n');
    navigator.clipboard.writeText(text).then(()=>{
      const b = document.getElementById('exportBtn');
      const old = b.textContent; b.textContent = 'Tersalin!';
      setTimeout(()=>b.textContent=old, 1500);
    });
  };
  document.getElementById('exportExcelBtn').onclick = ()=>{
    window.location.href = '/api/export/pemilih';
  };
  document.getElementById('importBtn').onclick = async ()=>{
    const fileInput = document.getElementById('voterFileInput');
    const msg = document.getElementById('importMsg');
    const file = fileInput.files[0];
    if(!file){ msg.innerHTML = `<div class="error">Pilih file Excel dulu.</div>`; return; }
    const btn = document.getElementById('importBtn');
    btn.disabled = true; btn.innerHTML = `<span class="spinner"></span>Mengunggah...`;
    try{
      // Netlify Function tidak menerima multipart/form-data, jadi file
      // dikonversi ke base64 dulu sebelum dikirim sebagai JSON.
      const fileBase64 = await new Promise((resolve, reject)=>{
        const reader = new FileReader();
        reader.onload = ()=> resolve(reader.result.split(',')[1]);
        reader.onerror = ()=> reject(new Error('Gagal membaca file'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/import/pemilih', {
        method:'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileBase64 })
      });
      const data = await res.json();
      if(!res.ok){ throw new Error(data.error || 'Gagal impor'); }
      await loadVoters();
      msg.innerHTML = `<div class="success-box">${data.added} pemilih berhasil ditambahkan dari file.</div>`;
      fileInput.value = '';
      renderTabPemilih(body);
    }catch(e){
      btn.disabled = false; btn.innerHTML = 'Tambahkan dari File Excel';
      msg.innerHTML = `<div class="error">${esc(e.message)}</div>`;
    }
  };
  document.getElementById('clearVotersBtn').onclick = async ()=>{
    if(!confirm(`Yakin hapus SEMUA ${state.voters.length} data pemilih beserta status "sudah memilih"-nya? Tindakan ini tidak dapat dibatalkan.`)) return;
    const btn = document.getElementById('clearVotersBtn');
    btn.disabled = true; btn.textContent = 'Menghapus...';
    try{
      let list;
      try{ list = await window.storage.list(VOTED_PREFIX, true); }catch(e){ list = { keys: [] }; }
      for(const k of (list.keys||[])){
        try{ await window.storage.delete(k, true); }catch(e){}
      }
      state.voters = [];
      await saveVoters();
      await loadVoters();
      renderTabPemilih(body);
    }catch(e){
      btn.disabled = false; btn.textContent = 'Hapus Semua Data Pemilih';
      alert('Gagal menghapus: ' + e.message);
    }
  };
}

// Ubah file gambar jadi base64 yang sudah dikompres/diperkecil, supaya
// ukuran data tetap kecil saat disimpan (base64 gambar besar bisa berat).
function resizeImageToBase64(file, maxWidth = 400, quality = 0.75){
  return new Promise((resolve, reject)=>{
    const reader = new FileReader();
    reader.onload = (e)=>{
      const img = new Image();
      img.onload = ()=>{
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = ()=> reject(new Error('File bukan gambar yang valid'));
      img.src = e.target.result;
    };
    reader.onerror = ()=> reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

function renumberCandidates(){
  state.config.candidates.forEach((c,i)=> c.nomor = i+1);
}

function renderTabPengaturan(body){
  const c = state.config;
  body.innerHTML = `
    <label>Status Pemungutan Suara</label>
    <button class="btn ${c.votingOpen?'btn-danger':'btn-primary'}" id="toggleVoting" style="margin-bottom:20px;">
      ${c.votingOpen ? 'Tutup Pemungutan Suara' : 'Buka Pemungutan Suara'}
    </button>

    <label>Data Calon (${c.candidates.length} calon)</label>
    <div id="candEdit"></div>
    <button class="btn btn-ghost" id="addCandBtn" style="margin-top:4px;">+ Tambah Calon</button>
    <div style="height:10px"></div>
    <button class="btn btn-gold" id="saveCandBtn">Simpan Data Calon</button>
    <div id="candMsg"></div>

    <div style="height:22px"></div>
    <label>Ubah Kata Sandi Panitia</label>
    <input type="password" id="newPass" placeholder="Kata sandi baru">
    <div style="height:10px"></div>
    <button class="btn btn-ghost" id="savePassBtn">Simpan Kata Sandi</button>
    <div id="passMsg"></div>

    <div style="height:26px"></div>
    <label style="color:var(--stamp);">Zona Berbahaya</label>
    <button class="btn btn-danger" id="resetBtn">Reset Semua Data Pemilihan</button>
    <div class="small-note">Menghapus seluruh data suara masuk & tally. Daftar pemilih tidak terhapus. Gunakan hanya untuk uji coba sebelum hari-H.</div>
  `;

  function renderCandEdit(){
    const candEdit = document.getElementById('candEdit');
    candEdit.innerHTML = c.candidates.map((cd,i)=>`
      <div style="border:1px solid var(--line);border-radius:8px;padding:12px;margin-bottom:10px;background:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div style="font-size:11px;font-weight:700;color:var(--gold-deep);">CALON NOMOR ${cd.nomor}</div>
          <button class="btn-remove-cand" data-remove="${i}" title="Hapus calon ini" style="border:none;background:none;color:var(--stamp);font-size:12px;cursor:pointer;text-decoration:underline;">Hapus Calon</button>
        </div>
        <img class="cand-photo-preview" data-preview="${i}" src="${cd.foto || ''}" style="${cd.foto ? '' : 'display:none;'}">
        <input type="file" accept="image/*" data-photo="${i}" style="margin-bottom:8px;">
        <input type="text" data-i="${i}" data-f="name" value="${esc(cd.name)}" placeholder="Nama calon" style="margin-bottom:8px;">
        <textarea data-i="${i}" data-f="visi" style="min-height:60px;">${esc(cd.visi)}</textarea>
      </div>
    `).join('');

    candEdit.querySelectorAll('[data-remove]').forEach(btn=>{
      btn.onclick = ()=>{
        const i = +btn.dataset.remove;
        if(c.candidates.length <= 1){ alert('Minimal harus ada 1 calon.'); return; }
        if(!confirm(`Hapus ${c.candidates[i].name || 'calon ini'} dari daftar? Perubahan baru tersimpan permanen setelah klik "Simpan Data Calon".`)) return;
        c.candidates.splice(i,1);
        renumberCandidates();
        renderCandEdit();
      };
    });
    candEdit.querySelectorAll('[data-photo]').forEach(input=>{
      input.onchange = async ()=>{
        const i = +input.dataset.photo;
        const file = input.files[0];
        if(!file) return;
        try{
          const base64 = await resizeImageToBase64(file);
          c.candidates[i].foto = base64;
          const preview = candEdit.querySelector(`[data-preview="${i}"]`);
          preview.src = base64;
          preview.style.display = 'block';
        }catch(e){
          alert('Gagal memproses foto: ' + e.message);
        }
      };
    });
  }
  renderCandEdit();

  document.getElementById('addCandBtn').onclick = ()=>{
    c.candidates.push({ id: 'c'+Date.now(), nomor: c.candidates.length+1, name:'', visi:'', foto:'' });
    renderCandEdit();
  };

  document.getElementById('toggleVoting').onclick = async ()=>{
    state.config.votingOpen = !state.config.votingOpen;
    await saveConfig();
    render();
  };
  document.getElementById('saveCandBtn').onclick = async ()=>{
    document.getElementById('candEdit').querySelectorAll('[data-i]').forEach(el=>{
      const i = +el.dataset.i, f = el.dataset.f;
      c.candidates[i][f] = el.value;
    });
    const emptyNames = c.candidates.some(cd=>!cd.name.trim());
    if(emptyNames){
      document.getElementById('candMsg').innerHTML = `<div class="error">Semua calon harus diisi namanya sebelum disimpan.</div>`;
      return;
    }
    renumberCandidates();
    await saveConfig();
    document.getElementById('candMsg').innerHTML = `<div class="success-box">Data calon tersimpan (${c.candidates.length} calon).</div>`;
    renderCandEdit();
  };
  document.getElementById('savePassBtn').onclick = async ()=>{
    const np = document.getElementById('newPass').value.trim();
    if(np.length < 4){ document.getElementById('passMsg').innerHTML = `<div class="error">Minimal 4 karakter.</div>`; return; }
    state.config.adminPassword = np;
    await saveConfig();
    document.getElementById('passMsg').innerHTML = `<div class="success-box">Kata sandi diperbarui.</div>`;
  };
  document.getElementById('resetBtn').onclick = async ()=>{
    if(!confirm('Yakin hapus SEMUA data suara masuk? Tindakan ini tidak dapat dibatalkan.')) return;
    let list;
    try{ list = await window.storage.list(VOTED_PREFIX, true); }catch(e){ list={keys:[]}; }
    for(const k of (list.keys||[])){
      try{ await window.storage.delete(k, true); }catch(e){}
    }
    await saveTally({});
    alert('Data suara berhasil direset.');
    render();
  };
}

// ---------- INIT ----------
(async function init(){
  app.innerHTML = `<div class="card" style="text-align:center;color:var(--muted);">Memuat...</div>`;
  await loadConfig();
  await loadVoters();
  render();
})();
