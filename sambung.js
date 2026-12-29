/* sambung.js: hubungkan perangkat dengan KODE SAMBUNG resmi (PNP2, sama dengan PinaPos).
   Kode dibuat dan ditandatangani di Generator Kode; aplikasi hanya menyimpan kunci pemeriksa (publik).
   Cara lama (akun backup email/password) tetap jalan di perangkat yang sudah terhubung, sampai diganti dengan kode. */
const SAM=(()=>{
const DEV_KEYS=['PNPK1.wE_UbOD_jD9ThXF5fmG64wFQLtAn9jqVKJ1mRlUUy9Q.sw3QKQXAP0ZZf9dhgT7HkN_MahrY4Z7hvvHg8F4xtzs'];
const by=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
async function verify(code){
 code=String(code||'').replace(/\s+/g,'');const p=code.split('.');
 if(p.length!==3||p[0]!=='PNP2'||!(window.crypto&&crypto.subtle))return null;
 let j,sig;try{j=JSON.parse(new TextDecoder().decode(by(p[1])));sig=by(p[2])}catch(e){return null}
 if(!j||!/^https:\/\//.test(j.u||'')||!j.k||!/^[A-Za-z0-9]{24,64}$/.test(j.s||''))return null;
 for(const dk of DEV_KEYS){const k=dk.split('.');
  try{const pub=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:k[1],y:k[2]},{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
   if(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,sig,new TextEncoder().encode(p[0]+'.'+p[1])))return{url:j.u,key:j.k,store:j.s,name:String(j.n||''),code}}catch(e){}}
 return null}
const ERR={KODE_GYM_TIDAK_DITEMUKAN:'Kode ini belum pernah dipakai. Di perangkat pertama, pilih "Buat gym baru & unggah data ini".',KODE_SUDAH_DIPAKAI:'Kode ini sudah dipakai perangkat lain. Pilih "Gabung ke gym yang sudah ada".',PERANGKAT_PENUH:'Jumlah perangkat untuk gym ini sudah penuh. Hubungi developer.'};
const nice=m=>{for(const k in ERR)if(String(m).includes(k))return ERR[k];return /pinagym_|schema cache/.test(m)?'Database belum disiapkan. Hubungi developer.':String(m)};
let busy=false;
async function connect(code,create){
 if(busy)return{ok:false,msg:'Masih diproses. Tunggu sebentar.'};busy=true;
 const old=SB.raw();
 try{
  const c=await verify(code);if(!c)return{ok:false,msg:'Kode sambung tidak valid. Tempel kode lengkap dari developer.'};
  if(!navigator.onLine)return{ok:false,msg:'Perangkat sedang offline.'};
  for(let i=0;i<60&&(SY.st.busy||SB.st.busy);i++)await new Promise(r=>setTimeout(r,500));
  if(SY.st.busy||SB.st.busy)return{ok:false,msg:'Sinkron sedang berjalan. Coba lagi sebentar.'};
  let r=await SB.probe(c,'pinagym_register',{p_label:S.dev||'',p_create:!!create});
  if(!r.ok)return{ok:false,msg:nice(r.err.message)};
  if(!create){r=await SB.probe(c,'pinagym_pull',{p_after:0,p_limit:1});
   if(!r.ok)return{ok:false,msg:nice(r.err.message)};
   if(!r.data.length)return{ok:false,msg:'Data gym belum diunggah dari perangkat pertama. Tunggu sinkron di perangkat itu selesai, lalu coba lagi.'}
   try{KV.set('pinagym.prerestore',JSON.stringify(snap()))}catch(e){}}
  SB.setCode(c);SB.st.list=null;SB.st.err='';SY.setOn(true);SY.reset(!create);
  const s=await SY.run(create?'baru':'gabung');
  if(!s.ok&&!s.ask){const m=SY.st.err||'Sinkron pertama belum selesai.';return{ok:true,warn:'Kode tersimpan, tetapi sinkron pertama belum berhasil: '+nice(m)+' Tekan Sinkronkan sekarang untuk mencoba lagi.'}}
  log(create?'gym_baru':'gym_gabung',c.name);return{ok:true,name:c.name}}
 catch(e){SB.restore(old);return{ok:false,msg:nice(e.message||e)}}
 finally{busy=false}}
return{verify,connect,nice,busy:()=>busy}})();

function samCard(){const c=SB.cfg(),k=c&&c.store,lama=c&&!c.store;
 if(k)return`<div class="card"><h2>Kode sambung</h2><p>${badge(['Terhubung','b-ok'])} <b>${esc(c.name||'Gym ini')}</b></p>
  <p class="mut">Untuk menambah HP, tablet, atau laptop: salin kode ini, buka PinaGym di perangkat baru, masuk sebagai admin, buka menu Backup Database, tempel kode, lalu pilih <b>Gabung</b>. Kode ini adalah kunci data gym, jadi jangan dibagikan ke orang lain.</p>
  <p class="pill" style="flex-wrap:wrap"><button class="btn" data-a="samcopy">Salin kode sambung</button><button class="btn ghost" data-a="bkdisc">Putuskan perangkat ini</button></p></div>`;
 return`<form class="card form" data-f="samcfg"><h2>Sambungkan dengan kode</h2>
  ${lama?nmsg('warn','Perangkat ini masih memakai koneksi cara lama dan tetap berjalan. Tempel kode sambung untuk beralih.'):''}
  <label>Kode sambung dari developer<textarea name="code" rows="4" placeholder="PNP2.…" autocomplete="off" spellcheck="false" required style="font-family:monospace;font-size:13px;word-break:break-all">${esc(S.samcode||'')}</textarea></label>
  <div class="pill" style="flex-wrap:wrap"><button class="btn" name="m" value="gabung">Gabung ke gym yang sudah ada</button><button class="btn ghost" name="m" value="baru">Buat gym baru &amp; unggah data ini</button>${lama?'<button type="button" class="btn ghost" data-a="bkdisc">Putuskan</button>':''}</div>
  <p class="mut"><b>Perangkat pertama:</b> pilih Buat gym baru. Kosongkan data contoh lebih dulu, karena semua data di perangkat ini diunggah.<br><b>Perangkat berikutnya:</b> pilih Gabung. Data di perangkat ini diganti dengan data gym.</p></form>`}

{let mode='gabung';
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('form[data-f=samcfg] button[name=m]');if(b)mode=b.value},true);
const go=()=>{const baru=mode==='baru',code=S.samcode;S.bmsg='Menghubungkan…';S.bok=true;renderView();
 SAM.connect(code,baru).then(r=>{S.bok=r.ok&&!r.warn;S.bmsg=r.ok?(r.warn||(baru?'Gym baru dibuat dan data sudah diunggah.':'Berhasil gabung. Data gym sudah diambil ke perangkat ini.')):r.msg;if(r.ok)S.samcode='';
  if(!S.user){render();toast('Data gym sudah diambil. Silakan masuk dengan akun gym ini.')}else render()})};
const _es=extraSubmit;extraSubmit=function(k,d,f){
 if(k==='samcfg'){if(!can('backup.manage'))return true;S.samcode=String(d.code||'').trim();const baru=mode==='baru';
  CUR={a:'samgo',v:'',d:{}};
  if(!ask('samgo',baru?'Unggah semua data di perangkat ini sebagai gym baru? Pastikan data contoh sudah dikosongkan.':'Gabung ke gym ini? <b>Seluruh data di perangkat ini diganti</b> dengan data gym. Salinan data sekarang disimpan dulu di perangkat.',baru?'Ya, buat gym baru':'Ya, gabung'))return true;
  go();return true}
 return _es.apply(this,arguments)};
const _ec=extraClick;extraClick=function(a,v,el){
 if(a==='samgo'){if(!can('backup.manage'))return true;S.cfok='';modal('');go();return true}
 if(a==='samcopy'){if(!can('backup.manage'))return true;const t=(SB.cfg()||{}).code||'';
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Kode sambung disalin.')).catch(()=>window.prompt('Salin kode ini:',t));return true}
 return _ec.apply(this,arguments)}}
