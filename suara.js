/* suara.js: suara otomatis saat check-in. Pilihan disimpan per perangkat.
   nama    : bawaan. Suara Google (Android dan Chrome) atau suara Windows; menyebut nama, kalimat bisa diubah
   robot   : potongan suara di suara-1.mp3 / suara-2.mp3, jalan tanpa internet; juga cadangan bila suara di atas tidak ada
   rekaman : berkas audio milik pengguna untuk tiap keadaan
   Bila suara perangkat atau rekaman tidak ada, suara robot yang dipakai. */
const Suara=(()=>{
const K='pinagym.suara',A=window.PinaGymAndroid&&window.PinaGymAndroid.speak?window.PinaGymAndroid:null;
const HAL=[['masuk','Member masuk','Masa aktif masih lama','Selamat datang, {nama}. Selamat berlatih.'],
 ['hampir','Hampir habis','Boleh masuk, perlu diingatkan','Selamat datang, {nama}. Masa aktif tinggal {sisa} hari.'],
 ['sudah','Scan dua kali','Sudah tercatat masuk','{nama} sudah tercatat masuk.'],
 ['habis','Masa aktif habis','Belum boleh masuk','Maaf, {nama}. Masa aktif sudah habis. Silakan ke kasir.'],
 ['beku','Dibekukan','Belum boleh masuk','Maaf, {nama}. Keanggotaan sedang dibekukan. Silakan ke kasir.'],
 ['asing','Kartu tidak dikenal','Kode tidak terdaftar','Kartu tidak dikenal. Silakan ke kasir.']];
const TAB={"1":{"masuk":[0.15,2.662],"hampir":[2.961,3.301],"h0":[6.413,4.108],"hl":[10.671,3.793],"sudah":[14.614,2.033],"habis":[16.797,4.912],"beku":[21.859,5.251],"asing":[27.26,3.347],"1":[30.757,0.906],"2":[31.813,0.77],"3":[32.733,0.844],"4":[33.727,0.969],"5":[34.846,0.827],"6":[35.823,0.878],"7":[36.851,0.917],"8":[37.918,1.028],"9":[39.096,1.179],"10":[40.425,1.096],"11":[41.671,1.101],"12":[42.922,1.197],"13":[44.268,1.271],"14":[45.689,1.384],"15":[47.223,1.265],"16":[48.638,1.311],"17":[50.098,1.33],"18":[51.578,1.46],"19":[53.188,1.611],"20":[54.949,1.196],"21":[56.295,1.588],"22":[58.033,1.48],"23":[59.663,1.537],"24":[61.35,1.643],"25":[63.143,1.497],"26":[64.79,1.558],"27":[66.498,1.61],"28":[68.258,1.746],"29":[70.154,1.854],"30":[72.158,1.259],"31":[73.568,1.652]},"2":{"masuk":[0.15,2.776],"hampir":[3.076,3.519],"h0":[6.746,4.36],"hl":[11.256,3.914],"sudah":[15.319,2.142],"habis":[17.611,5.141],"beku":[22.903,5.392],"asing":[28.444,3.459],"1":[32.053,1.095],"2":[33.298,0.962],"3":[34.411,1.035],"4":[35.596,1.163],"5":[36.909,1.021],"6":[38.08,1.054],"7":[39.284,1.109],"8":[40.543,1.219],"9":[41.911,1.355],"10":[43.416,1.287],"11":[44.853,1.302],"12":[46.305,1.41],"13":[47.865,1.483],"14":[49.499,1.596],"15":[51.245,1.474],"16":[52.869,1.516],"17":[54.535,1.545],"18":[56.23,1.677],"19":[58.057,1.813],"20":[60.02,1.395],"21":[61.564,1.795],"22":[63.509,1.689],"23":[65.348,1.744],"24":[67.242,1.859],"25":[69.251,1.704],"26":[71.105,1.751],"27":[73.006,1.818],"28":[74.974,1.947],"29":[77.071,2.058],"30":[79.279,1.468],"31":[80.897,1.868]}};
const get=()=>{let o={};try{o=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}if(!o.v2&&o.mode==='robot')delete o.mode;return{mode:sget().mute?'mati':'nama',robot:1,vol:80,cepat:1,off:{},teks:{},...o}};
const set=o=>{const n={...get(),...o,v2:1};try{localStorage.setItem(K,JSON.stringify(n))}catch(e){}if('mode'in o)sset({mute:o.mode==='mati'});return n};

/* ---- rekaman: disimpan di IndexedDB sendiri, hanya di perangkat ini ---- */
let DB=null,punya={},siapRek=null;
const rq=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const db=async()=>DB||(DB=await new Promise((y,n)=>{const r=indexedDB.open('pinagym-suara',1);r.onupgradeneeded=()=>r.result.createObjectStore('rek');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}));
const toko=async m=>(await db()).transaction('rek',m).objectStore('rek');
const muatRek=()=>siapRek||(siapRek=(async()=>{try{const s=await toko('readonly'),k=await rq(s.getAllKeys()),v=await rq((await toko('readonly')).getAll());k.forEach((x,i)=>punya[x]=v[i])}catch(e){}})());

/* ---- pemutar ---- */
let G=null,aktif=[],giliran=0;const buf={};
const ctx=()=>{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume().catch(()=>{});if(!G){G=AC.createGain();G.connect(AC.destination)}G.gain.value=get().vol/100*1.1;return AC};
const dekode=ab=>new Promise((y,n)=>{const p=ctx().decodeAudioData(ab,y,n);if(p&&p.catch)p.catch(()=>{})});
const berkas=n=>buf[n]||(buf[n]=fetch('suara-'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(dekode).catch(e=>{delete buf[n];throw e}));
const potong=(b,t,mulai,lama)=>{const s=AC.createBufferSource();s.buffer=b;s.connect(G);lama?s.start(t,mulai,lama):s.start(t);aktif.push(s)};
function diam(){giliran++;aktif.forEach(s=>{try{s.stop()}catch(e){}});aktif=[];try{A?A.speakStop():window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}
/* nada pembuka: naik = boleh masuk, datar dua kali = hampir habis, turun = belum boleh */
const NADA={masuk:[[784,.13],[1047,.2]],sudah:[[784,.13],[1047,.2]],hampir:[[784,.13],[784,.2]],habis:[[392,.16],[262,.28]],beku:[[392,.16],[262,.28]],asing:[[392,.16],[262,.28]]};
function nada(h){const c=ctx();let t=c.currentTime+.02;NADA[h].forEach(([f,d])=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d+.12);o.connect(g);g.connect(G);o.start(t);o.stop(t+d+.14);aktif.push(o);t+=d+.03});return t+.12-c.currentTime}
async function robot(h,sisa,jeda,gl){const n=get().robot===2?2:1,b=await berkas(n);if(gl!==giliran)return;const T=TAB[n],k=h!=='hampir'?[h]:sisa===0?['h0']:T[sisa]?['hampir',String(sisa)]:['hl'];let t=Math.max(ctx().currentTime+.02,jeda);k.forEach(x=>{potong(b,t,T[x][0]-.02,T[x][1]+.05);t+=T[x][1]+.04})}

/* ---- suara bawaan perangkat ---- */
let V=null;const cariV=()=>{try{V=(speechSynthesis.getVoices()||[]).filter(v=>/^(id|in)([-_]|$)/i.test(v.lang)).sort((a,b)=>/google/i.test(b.name)-/google/i.test(a.name)||b.localService-a.localService)[0]||null}catch(e){V=null}};
const status=()=>{if(A){try{return A.speakStatus()}catch(e){return'tidak'}}if(!window.speechSynthesis)return'tidak';cariV();return V?'siap':'tidak'};
const segar=()=>{if(S.user&&S.page==='suara'&&!document.querySelector('.content input:focus,.content textarea:focus'))renderView()};
window.pgTts=segar;
/* suara Google gagal berbunyi (mis. data suaranya belum terunduh dan tidak ada internet): pakai suara robot */
let akhir=null;window.pgTtsErr=()=>{const x=akhir;akhir=null;if(x&&x.gl===giliran)robot(x.h,x.sisa,0,x.gl).catch(()=>{})};
const google=()=>{if(!A)return true;try{return A.speakGoogle()}catch(e){return true}};
const NAMA=()=>NAT==='windows'?'Suara Windows':A||V&&/google/i.test(V.name)||!V?'Suara Google':'Suara perangkat';
try{speechSynthesis.addEventListener('voiceschanged',()=>{cariV();segar()})}catch(e){}
const panggil=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(w=>w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()).join(' ');
const kalimat=(h,m,sisa)=>{let t=get().teks[h]||HAL.find(x=>x[0]===h)[3];if(sisa===0)t=t.replace(/(tinggal\s+)?\{sisa\}\s*hari(\s+lagi)?/gi,'berakhir hari ini');
 return t.replace(/\{nama\}/gi,m?panggil(m.name):'').replace(/\{paket\}/gi,m?pkgName(m.pkg):'').replace(/\{gym\}/gi,S.settings.gym_name||'').replace(/\{sisa\}/gi,sisa==null?'':Math.abs(sisa)).replace(/\s+([,.!?])/g,'$1').replace(/\s{2,}/g,' ').trim().slice(0,240)};
function ucap(t){const s=get(),v=s.vol/100;if(A){A.speak(t,s.cepat,v);return}const u=new SpeechSynthesisUtterance(t);u.voice=V;u.lang=V?V.lang:'id-ID';u.rate=s.cepat;u.volume=v;u.onerror=e=>{if(!/interrupted|cancel/.test(e.error))window.pgTtsErr()};speechSynthesis.speak(u)}

/* h: keadaan, m: member, sisa: hari tersisa, coba: dari tombol Dengar */
async function bunyi(h,m,sisa,coba){const s=get();if(s.mode==='mati'||(!coba&&s.off[h]))return;diam();const gl=giliran;
 try{
  if(s.mode==='rekaman'){await muatRek();const r=punya[h];if(gl!==giliran)return;if(r){try{const b=await dekode(r.data.slice(0));if(gl===giliran)potong(b,ctx().currentTime+.02);return}catch(e){}}}
  const j=nada(h);if(s.mode==='nada')return;const t=AC.currentTime+j;
  if(s.mode==='nama'&&status()==='siap'){setTimeout(()=>{if(gl===giliran)try{akhir={h,sisa,gl};ucap(kalimat(h,m,sisa))}catch(e){window.pgTtsErr()}},j*1000);return}
  await robot(h,sisa,t,gl)
 }catch(e){}}
const dariScan=r=>bunyi(r.st==='in'?(r.soon?'hampir':'masuk'):{dup:'sudah',expired:'habis',freeze:'beku'}[r.st]||'asing',r.m,r.left);

/* ---- halaman pengaturan ---- */
const MODE=()=>[['nama',NAMA(),'Menyebut nama member, kalimatnya bisa diubah'],['robot','Suara robot','Sudah ada di aplikasi, tidak perlu internet'],['rekaman','Rekaman sendiri','Pakai berkas suara buatan sendiri'],['nada','Nada saja','Hanya bunyi pendek'],['mati','Mati','Tidak ada bunyi']];
const pil=(ak,L,v)=>`<div class="car" role="group" style="grid-template-columns:repeat(${L.length},minmax(0,1fr))">${L.map(([k,l])=>`<button type="button" class="${k===v?'on':''}" aria-pressed="${k===v}" data-a="${ak}" data-v="${k}">${l}</button>`).join('')}</div>`;
function halaman(){muatRek().then(()=>{if(!halaman.ok){halaman.ok=1;segar()}});const s=get(),st=s.mode==='nama'?status():'',gg=google();
 const ket=s.mode!=='nama'||st==='siap'?'':st==='memuat'?'<div class="note">Memeriksa suara perangkat.</div>':`<div class="note warn"><span>${gg?'Perangkat ini belum punya suara bahasa Indonesia.':'Suara Google belum terpasang di perangkat ini.'} Sementara ini suara robot yang dipakai.${A?'':NAT==='windows'?' Pasang di Setelan Windows, Waktu dan bahasa, Ucapan, Tambahkan suara, pilih Bahasa Indonesia, lalu buka ulang PinaGym.':''}</span>${A?'<button type="button" class="btn sm ghost" data-a="srpasang">'+(gg?'Unduh suara Indonesia':'Pasang suara Google')+'</button>':''}</div>`;
 return`<div class="card"><h2>Jenis suara</h2>${MODE().map(([k,l,d])=>`<button type="button" class="natp${s.mode===k?' on':''}" aria-pressed="${s.mode===k}" data-a="srmode" data-v="${k}"><span><b>${l}</b><br><span class="mut">${d}</span></span>${s.mode===k?ico('check'):''}</button>`).join('')}${ket}
 ${s.mode==='robot'?`<label style="margin-top:14px">Karakter suara</label>${pil('srrobot',[[1,'Pria'],[2,'Wanita']],s.robot)}`:''}
 ${s.mode==='nama'?`<label style="margin-top:14px">Kecepatan bicara</label>${pil('srcepat',[[.8,'Lambat'],[1,'Biasa'],[1.25,'Cepat']],s.cepat)}`:''}
 ${s.mode==='mati'?'':`<label style="margin-top:14px" for="srvol">Keras suara</label><input type="range" id="srvol" data-ch="srvol" min="10" max="100" step="10" value="${s.vol}" style="width:100%;padding:0;border:0;background:none;accent-color:var(--brand-d)">`}
 <p class="mut" style="margin:10px 0 0">Berlaku di perangkat ini saja, jadi tiap HP, tablet, dan laptop bisa diatur berbeda.</p></div>
 ${s.mode==='mati'?'':`<div class="card"><h2>Bunyi untuk tiap keadaan</h2>${s.mode==='nama'?'<p class="mut">Tulisan {nama}, {sisa}, {paket}, dan {gym} diganti otomatis dengan data member.</p>':s.mode==='rekaman'?'<p class="mut">Rekam dengan perekam suara di HP, lalu pilih berkasnya di sini (MP3, M4A, WAV, atau OGG, paling lama 20 detik). Yang belum diisi memakai suara robot.</p>':''}
 ${HAL.map(([k,l,d,t])=>`<div class="srh"><div class="r1"><label class="chk"><input type="checkbox" data-ch="srada" data-k="${k}"${s.off[k]?'':' checked'}><span><b>${l}</b><br><span class="mut">${d}</span></span></label><button type="button" class="btn sm ghost" data-a="srcoba" data-v="${k}">Dengar</button></div>
 ${s.mode==='nama'?`<textarea data-ch="srteks" data-k="${k}" rows="2" maxlength="200" aria-label="Kalimat untuk ${l}">${esc(s.teks[k]||t)}</textarea>`:''}
 ${s.mode==='rekaman'?`<div class="pill srf">${punya[k]?`<span class="mut">${esc(punya[k].nama)}</span><button type="button" class="btn sm ghost" data-a="srhapus" data-v="${k}">Hapus rekaman</button>`:''}<label class="btn sm">${punya[k]?'Ganti berkas':'Pilih berkas'}<input type="file" data-ch="srfile" data-k="${k}" accept="audio/*" class="srin"></label></div>`:''}</div>`).join('')}
 ${s.mode==='nama'&&Object.keys(s.teks).length?'<p style="margin:14px 0 0"><button type="button" class="btn ghost sm" data-a="srasli">Kembalikan kalimat awal</button></p>':''}</div>`}`}
MENU.splice(MENU.findIndex(m=>m[0]==='checkin')+1,0,['suara','Suara Check-in','attendance.checkin','suara','Member']);
P.suara=halaman;
const CONTOH=()=>S.members.find(m=>!isDaily(m.pkg))||{name:'Asep Sunandar',pkg:''};
const _x=extraClick;extraClick=function(a,v,el){
 if(a==='srmode'){const n=set({mode:v});if(v==='mati')diam();renderView();if(n.mode!=='mati'){if(v==='nama'&&status()==='memuat')return true;bunyi('masuk',CONTOH(),30,1)}return true}
 if(a==='srrobot'){set({robot:+v});renderView();bunyi('masuk',null,30,1);return true}
 if(a==='srcepat'){set({cepat:+v});renderView();bunyi('masuk',CONTOH(),30,1);return true}
 if(a==='srcoba'){const f=document.querySelector(`[data-ch=srteks][data-k=${v}]`);if(f)simpanTeks(f);bunyi(v,v==='asing'?null:CONTOH(),v==='hampir'?3:v==='habis'?-2:30,1);return true}
 if(a==='srasli'){set({teks:{}});renderView();return true}
 if(a==='srpasang'){try{A.speakSettings()}catch(e){}return true}
 if(a==='srhapus'){delete punya[v];toko('readwrite').then(s=>s.delete(v)).catch(()=>{});renderView();return true}
 if(a==='gosuara'){modal('');go('suara');return true}
 return _x.apply(this,arguments)};
function simpanTeks(t){const s=get(),k=t.dataset.k,x=t.value.trim(),a=HAL.find(h=>h[0]===k)[3];if(!x||x===a)delete s.teks[k];else s.teks[k]=x;set({teks:s.teks});if(!x)t.value=a}
document.addEventListener('change',async e=>{const t=e.target,c=t.dataset&&t.dataset.ch,k=t.dataset&&t.dataset.k;
 if(c==='srvol'){set({vol:+t.value});bunyi('masuk',CONTOH(),30,1)}
 else if(c==='srada'){const s=get();if(t.checked)delete s.off[k];else s.off[k]=1;set({off:s.off})}
 else if(c==='srteks')simpanTeks(t);
 else if(c==='srfile'){const f=t.files&&t.files[0];t.value='';if(!f)return;
  if(f.size>4e6){toast('Berkas terlalu besar. Paling besar 4 MB.');return}
  try{const data=await f.arrayBuffer();let b;try{b=await dekode(data.slice(0))}catch(x){toast('Berkas ini tidak bisa diputar. Pakai MP3, M4A, WAV, atau OGG.');return}
   if(b.duration>20){toast('Rekaman terlalu lama. Paling lama 20 detik.');return}
   const r={nama:f.name.slice(0,60),data};await rq((await toko('readwrite')).put(r,k));punya[k]=r;renderView();bunyi(k,null,3,1)}catch(x){toast('Rekaman gagal disimpan di perangkat ini.')}}});
/* mesin suara perangkat disiapkan dari awal supaya scan pertama sudah menyebut nama */
if(get().mode==='nama')setTimeout(status,1200);
return{bunyi,dariScan,kalimat,get,set,status,diam,TAB,berkas}})();
