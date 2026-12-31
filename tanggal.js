/* tanggal.js: aplikasi yang dibiarkan menyala melewati tengah malam ikut berganti tanggal,
   dan catatan yang terlanjur memakai tanggal kemarin dibetulkan memakai waktu simpannya. */
function hariBaru(){const d=new Date();d.setHours(0,0,0,0);const k=iso(d);if(k===T0)return false;TODAY=d;T0=k;return true}
/* dicek sebelum setiap ketukan dan kiriman formulir, jadi catatan baru selalu memakai tanggal yang benar */
['pointerdown','click','submit','keydown'].forEach(e=>addEventListener(e,()=>{if(hariBaru())tutupOtomatis()},{capture:true,passive:true}));
{const _a=addTx;addTx=function(){hariBaru();return _a.apply(this,arguments)}}
{const _d=doScan;doScan=function(){hariBaru();return _d.apply(this,arguments)}}
/* Shift yang lupa ditutup berakhir sendiri jam 23:59 di hari terakhir dipakai. Kas fisiknya dibiarkan kosong untuk diisi kasir.
   Rekapnya tidak dibekukan, jadi transaksi dari perangkat lain yang menyusul tetap terhitung dan hasilnya sama di semua perangkat. */
function tutupOtomatis(){
 if(typeof LAT!=='undefined'&&LAT.on)return 0;let n=0;
 S.shifts.forEach(s=>{if(s.end||s.date>=T0)return;const a=s.date+' '+s.time,h=S.tx.reduce((m,t)=>t.by===s.by&&t.date+' '+t.time>=a&&t.date<T0&&t.date>m?t.date:m,s.date);
  s.end={date:h,time:'23:59'};s.auto=1;s.note='Ditutup otomatis';n++});
 if(n)persist();return n}
{let lihat=T0;const cek=()=>{hariBaru();const n=tutupOtomatis();if(n&&S.user&&S.page==='shifts')lihat='';if(lihat===T0)return;if(!S.user||document.querySelector('#modal .modal')||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')||(typeof turSibuk==='function'&&turSibuk()))return;lihat=T0;renderView()};
setInterval(cek,20000);setTimeout(cek,1200);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cek()})}
/* Mencari catatan yang tanggalnya salah: jam dan menitnya cocok dengan waktu simpan (selisih paling lama 2 menit),
   tetapi tanggalnya lebih tua. Catatan yang disimpan berombongan (impor, sambungan pertama), sudah diubah, atau dibatalkan dilewati.
   Tidak ada yang diubah sampai admin menyetujui daftarnya. */
function salahTanggal(){
 const n={};Object.values(SY.jejak()).forEach(o=>{const k=Math.floor(o[1]/2000);n[k]=(n[k]||0)+1});
 const benar=(c,id,tg,jam)=>{const t=SY.jam(c,id);if(!t||!jam||!tg||(n[Math.floor(t/2000)]||0)>20)return'';const d=new Date(t),k=iso(d),[a,b]=jam.split(':').map(Number),s=d.getHours()*60+d.getMinutes()-(a*60+b);return k>tg&&s>=0&&s<=2?k:''},L=[];
 S.tx.forEach(x=>{if(x.td||x.ed||x.voided)return;const k=benar('tx',x.id,x.date,x.time);if(k)L.push({c:'tx',x,k})});
 S.checkins.forEach(x=>{if(x.td)return;const k=benar('checkins',x.id,x.date,x.time);if(k)L.push({c:'ci',x,k})});
 S.shifts.forEach(x=>{if(x.td||x.auto)return;const e=x.end||x,k=benar('shifts',x.id,e.date,e.time);if(k)L.push({c:'sh',x,e,k})});
 return L}
function betulkanTanggal(){const L=salahTanggal();if(!L.length)return 0;
 try{KV.set('pinagym.pratanggal',JSON.stringify(snap()))}catch(e){}
 L.forEach(({c,x,e,k})=>{const lama=(e||x).date,beda=Math.round((new Date(k+'T00:00:00')-new Date(lama+'T00:00:00'))/864e5);(e||x).date=k;x.td=1;
  if(c==='tx'){const v=x.vid&&S.visits.find(y=>y.id===x.vid);if(v&&v.date===lama)v.date=k;
   const m=x.mid&&/^Membership /.test((x.items[0]||{}).name||'')&&S.members.find(y=>y.id===x.mid);if(m&&m.joined===lama){m.joined=k;m.end=iso(addD(new Date(m.end+'T00:00:00'),beda))}}});
 S.shifts.forEach(s=>{if(s.end&&s.snap){const b=shiftSum(s);if(JSON.stringify(b)!==JSON.stringify(s.snap)&&L.some(l=>l.c!=='ci'&&l.x.by===s.by)){s.snap=b;s.ubah=1}}});
 log('tanggal_dibetulkan',L.length+' catatan');persist();return L.length}
{const kartu=()=>{if(!can('shift.manage')||(typeof LAT!=='undefined'&&LAT.on))return'';const L=salahTanggal(),t=L.filter(l=>l.c==='tx');if(!L.length)return'';
 return`<div class="note warn"><span><b>${t.length?t.length+' transaksi, '+rp(t.reduce((a,l)=>a+l.x.total,0)):L.length+' catatan'} memakai tanggal yang salah.</b> Aplikasinya menyala terus melewati tengah malam, jadi catatannya memakai tanggal kemarin.</span><button type="button" class="btn sm" data-a="tglcek">Periksa</button></div>`};
for(const h of['shifts','transactions']){const _p=P[h];P[h]=()=>kartu()+_p()}
const _x=extraClick;extraClick=function(a){
 if(a==='tglcek'){const L=salahTanggal(),t=L.filter(l=>l.c==='tx'),o=L.length-t.length;modal(`<h2 style="margin:0 0 6px">Betulkan tanggal</h2><p class="mut">Jamnya sudah benar, hanya tanggalnya yang diganti. Rekap shift dihitung ulang.</p><div class="tgl">${t.slice(0,200).map(l=>`<div class="br"><b>${esc(l.x.inv)}<small class="mut">${esc(byName(l.x.by))}, jam ${l.x.time}</small></b><span>${tglP(l.x.date)} menjadi <b>${tglP(l.k)}</b><small class="mut">${rp(l.x.total)}</small></span></div>`).join('')}</div>${o?`<p class="mut">Ditambah ${o} catatan check-in atau shift.</p>`:''}<div class="pill"><button type="button" class="btn" data-a="tglok">Betulkan ${L.length} catatan</button><button type="button" class="btn ghost" data-a="mclose">Batal</button></div>`);return true}
 if(a==='tglok'){if(can('shift.manage')){const n=betulkanTanggal();modal('');renderView();toast(n+' catatan dibetulkan.')}return true}
 return _x.apply(this,arguments)}}
