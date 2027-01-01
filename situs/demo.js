/* demo.js: lapisan DEMO khusus situs web. Tidak ikut ke aplikasi Android dan Windows.
   Dimuat sebelum boot.js, jadi berkas aplikasinya sendiri tidak diubah.
   - Data hanya ada di memori: setiap halaman dibuka, isinya kembali ke data contoh.
   - Opsi pasang aplikasi dimatikan, pemasangan lama di browser dibersihkan.
   - Backup, sambungan server, dan pesan ke nomor member dimatikan. */
(function(){
if(window.PinaGymAndroid||window.PinaDesktop)return;
const WA='https://wa.me/6285176968472?text='+encodeURIComponent('Halo ASKER, saya sudah mencoba demo PinaGym dan ingin tahu harganya.');
const JUDUL={admin:'Masuk sebagai Admin',kasir:'Masuk sebagai Kasir'},KET={admin:'Semua menu, laporan, dan pengaturan',kasir:'Kasir, member, dan check-in'};

/* ---- data hanya di memori ---- */
const isi=new Map();
const gudang={getItem:k=>isi.has(String(k))?isi.get(String(k)):null,setItem:(k,v)=>{isi.set(String(k),String(v))},removeItem:k=>{isi.delete(String(k))},clear:()=>isi.clear(),key:i=>[...isi.keys()][i]??null,get length(){return isi.size}};
for(const[n,v]of[['localStorage',gudang],['indexedDB',undefined]])try{Object.defineProperty(window,n,{value:v,configurable:true})}catch(e){}
window.DEMO={memori:window.localStorage===gudang&&!window.indexedDB};

/* ---- tidak bisa dipasang dari browser ---- */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();e.stopImmediatePropagation()},true);
try{const sw=navigator.serviceWorker;if(sw){sw.getRegistrations().then(r=>r.forEach(x=>x.unregister())).catch(()=>{});
 Object.defineProperty(navigator,'serviceWorker',{value:{register:()=>Promise.reject(new Error('demo')),getRegistration:()=>Promise.resolve(),getRegistrations:()=>Promise.resolve([]),ready:new Promise(()=>{}),controller:null,addEventListener(){},removeEventListener(){}},configurable:true})}}catch(e){}
try{caches.keys().then(k=>k.filter(x=>x.startsWith('pinagym-')).forEach(x=>caches.delete(x))).catch(()=>{})}catch(e){}

/* ---- pita keterangan ---- */
const pita=document.createElement('div');pita.id='demopita';
pita.innerHTML='<span><b>Demo.</b> <span class="p">Data contoh, kembali seperti semula setiap halaman dibuka.</span></span><a href="'+WA+'" target="_blank" rel="noopener">Tanya harga</a>';
document.body.prepend(pita);

/* ---- setelah semua skrip aplikasi dimuat, sebelum aplikasi mulai ---- */
let siap=false;
addEventListener('DOMContentLoaded',()=>{
 if(siap||typeof renderView!=='function'||typeof Tur==='undefined')return;siap=true;
 {const i=Tur.SEMUA.findIndex(l=>l[0]==='backup');if(i>=0)Tur.SEMUA.splice(i,1);for(const g of Tur.GRUP){const j=g[1].findIndex(l=>l[0]==='backup');if(j>=0)g[1].splice(j,1)}}
 const _m=modal;modal=function(h){if(typeof h==='string')arguments[0]=h.replace('Langsung ke langkah memulai','Lihat daftar latihan');return _m.apply(this,arguments)};
 Tur.MULAI.length=0;  /* langkah memulai hanya untuk gym yang sudah membeli */
 const _p=P.panduan;P.panduan=()=>_p().replace(/<div class="card"><div class="jd"><h2>Langkah memulai[\s\S]*?0 dari 0 selesai<\/span><\/div><\/div>/,'');
 P.backup=()=>`<div class="card"><h2>Backup dan sinkron</h2><p>Di versi lengkap, data gym bisa diunduh sebagai cadangan dan tersambung ke server, sehingga bisa dibuka di beberapa perangkat.</p><p class="mut">Bagian ini dimatikan di demo.</p><p><a class="btn" href="${WA}" target="_blank" rel="noopener">Tanya lewat WhatsApp</a></p></div>`;
 const larang=new Set(['export','import','syncnow','syfull','symerge','syreplace','syauto','bkrun','bkrestore','bkauto','bklist','bkdel','bkdisc','samgo','samcopy','install','forgot','fixapp']);
 const _e=extraClick;extraClick=function(a){if(larang.has(a)&&!Tur.berjalan()){toast('Tidak tersedia di demo.');return true}return _e.apply(this,arguments)};
 /* nomor member di demo dibuat acak: jangan sampai pesan terkirim ke orang sungguhan */
 const _o=openWa;openWa=function(u){if(/wa\.me\/(?!6285176968472)/.test(String(u))){toast('Di demo, pesan WhatsApp tidak dikirim.');return true}return _o.apply(this,arguments)};
 const _r=renderView;renderView=function(){S.users.forEach(u=>{u.def=0});_r.apply(this,arguments);masuk()};
});
function masuk(){if(S.user)return;const f=document.querySelector('.lbox .form');if(!f||f.dataset.demo)return;f.dataset.demo=1;
 const b=document.createElement('div');b.className='demomasuk';
 b.innerHTML=Object.keys(JUDUL).map(u=>`<button type="button" data-demo="${u}"><b>${JUDUL[u]}</b><small>${KET[u]}</small></button>`).join('');
 f.replaceWith(b)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-demo]');if(!b)return;e.stopPropagation();b.disabled=true;doLogin(b.dataset.demo,DEFPW[b.dataset.demo]).then(()=>{if(!S.user)location.reload()})},true);
})();
