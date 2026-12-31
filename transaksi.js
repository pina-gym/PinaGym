/* transaksi.js: ubah dan hapus transaksi. Stok, masa aktif member, kunjungan, dan rekap shift ikut disesuaikan;
   setiap perubahan dicatat (siapa, kapan, apa, alasannya) dan ikut tersinkron supaya admin bisa memeriksanya. */
const Trx=(()=>{
const cari=id=>{const t=S.tx.find(x=>x.id===id);return t&&(can('transaction.all')||t.by===S.user.id)?t:null};
const prod=i=>S.products.find(p=>i.pid?p.id===i.pid:p.name===i.name),pot=t=>t.items.filter(i=>i.price<0).reduce((a,i)=>a-i.price*i.qty,0);
const ket=t=>t.items.filter(i=>i.price>=0).map(i=>i.qty+'x '+i.name).join(', ')+', '+(t.method==='cash'?'Tunai':'Non-tunai')+', '+rp(t.total);
/* rekap shift yang sudah ditutup dihitung ulang bila isinya berubah */
function shiftUlang(t){const k=t.date+' '+t.time;S.shifts.forEach(s=>{if(s.by===t.by&&s.end&&k>=s.date+' '+s.time&&k<=s.end.date+' '+s.end.time){s.snap=shiftSum(s);s.ubah=1}})}
function catat(aksi,t,dari,ke,alasan){(S.txlog=S.txlog||[]).push({id:uid(),date:T0,time:hhmm(),by:S.user.id,aksi,inv:t.inv,dari,ke,alasan});if(S.txlog.length>500)S.txlog.splice(0,S.txlog.length-500);log('transaksi_'+aksi,t.inv)}
const ALS=['Salah barang atau jumlah','Salah metode bayar','Tercatat dua kali','Pembeli batal','Lainnya'];
const alasan=`<label>Alasan<select name="als" required><option value="">Pilih alasan</option>${ALS.map(x=>`<option>${x}</option>`).join('')}</select></label><label>Keterangan (opsional)<input name="ket" maxlength="120"></label>`;
const als=d=>d.als+(String(d.ket||'').trim()?': '+String(d.ket).trim():'');
const metode=t=>`<label>Metode bayar<select name="method"><option value="cash"${t.method==='cash'?' selected':''}>Tunai</option><option value="noncash"${t.method!=='cash'?' selected':''}>Non-tunai / QRIS</option></select></label>`;
const kepala=(j,t)=>`<h2 style="margin:0 0 4px">${j}</h2><p class="mut" style="margin:0 0 12px">${esc(t.inv)}, ${t.date} ${t.time}, kasir ${esc(byName(t.by))}</p>`;
let E=null;
function baris(t){return E.items.map((i,n)=>`<div class="br"><b>${esc(i.name)}<small class="mut" style="display:block;font-weight:400">${rp(i.price)}</small></b><span class="st"><button type="button" data-a="etq" data-v="${n}|-1" aria-label="Kurangi">−</button><span>${i.qty}</span><button type="button" data-a="etq" data-v="${n}|1" aria-label="Tambah">+</button></span></div>`).join('')||'<p class="mut">Belum ada barang.</p>'}
const hit=()=>{const s=E.items.reduce((a,i)=>a+i.qty*i.price,0);return Math.max(0,s-Math.min(s,E.pot))};
function segar(){const a=document.getElementById('etl'),b=document.getElementById('ett');if(a)a.innerHTML=baris();if(b)b.textContent=rp(hit())}
function bukaUbah(t){const pos=t.type==='pos';E={id:t.id,pot:pot(t),items:pos?t.items.filter(i=>i.price>=0).map(i=>({...i})):[]};
 const hr=!!t.vid,pk=PKG.find(p=>p.id===t.pk),L=pk&&!pos?PKG.filter(p=>p.id===pk.id||(isDaily(p)===isDaily(pk)&&!p.pt&&!pk.pt)):[];
 modal(`${kepala('Ubah transaksi',t)}<form class="form" data-f="edtx">${pos?`<div id="etl">${baris()}</div><label>Tambah barang<select data-ch="etp"><option value="">Pilih barang</option>${S.products.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}, ${rp(p.price)}</option>`).join('')}</select></label>${E.pot?`<p class="mut" style="margin:0">Potongan ${rp(E.pot)} tetap berlaku.</p>`:''}<div class="r1"><span>Total baru</span><b id="ett">${rp(t.total)}</b></div>`
  :`${L.length>1?`<label>Paket<select name="pk">${L.map(p=>`<option value="${esc(p.id)}"${p.id===t.pk?' selected':''}>${esc(p.name)}, ${rp(p.price)}</option>`).join('')}</select></label>${hr?'':'<p class="mut" style="margin:0">Kalau paketnya diganti, masa aktif member ikut disesuaikan.</p>'}`:`<p style="margin:0">${esc(t.items[0]?t.items[0].name:'')}, <b>${rp(t.total)}</b></p>`}`}
  ${metode(t)}${alasan}<div class="pill"><button class="btn">Simpan perubahan</button><button type="button" class="btn ghost" data-a="mclose">Batal</button></div></form>`)}
function ubah(d){const t=E&&cari(E.id);if(!t||t.voided||!can('transaction.edit'))return;const dari=ket(t);
 if(t.type==='pos'){const baru=E.items.filter(i=>i.qty>0);if(!baru.length){toast('Barangnya kosong. Untuk membuang transaksi, pakai Hapus.');return}
  const lama=new Map(),bar=new Map(),tb=(m,i)=>{const p=prod(i);if(p)m.set(p,(m.get(p)||0)+i.qty)};t.items.filter(i=>i.price>=0).forEach(i=>tb(lama,i));baru.forEach(i=>tb(bar,i));
  for(const[p,q]of bar)if(q-(lama.get(p)||0)>p.stock){toast('Stok '+p.name+' tidak cukup.');return}
  for(const p of new Set([...lama.keys(),...bar.keys()]))p.stock+=(lama.get(p)||0)-(bar.get(p)||0);
  const sub=baru.reduce((a,i)=>a+i.qty*i.price,0),ds=Math.min(sub,E.pot),nm=(t.items.find(i=>i.price<0)||{}).name;t.items=baru.concat(ds?[{name:nm,qty:1,price:-ds,cost:0}]:[]);t.total=sub-ds;if(t.disc)t.disc=ds}
 else if(d.pk&&d.pk!==t.pk){const a=PKG.find(p=>p.id===t.pk),b=PKG.find(p=>p.id===d.pk);if(a&&b){const ds=Math.min(b.price,pot(t)),u=t.items.find(i=>i.price>=0);u.name=u.name.replace(a.name,b.name);u.price=b.price;const x=t.items.find(i=>i.price<0);if(x)x.price=-ds;t.total=b.price-ds;t.pk=b.id;
   const m=t.mid&&S.members.find(x=>x.id===t.mid);if(m){m.end=iso(addD(new Date(m.end+'T00:00:00'),b.days-a.days));if(m.pkg===a.id)m.pkg=b.id}
   const v=t.vid&&S.visits.find(x=>x.id===t.vid);if(v){v.pkg=b.id;v.price=b.price}}}
 t.method=d.method==='cash'?'cash':'noncash';t.ed=1;const ke=ket(t);if(ke===dari){modal('');toast('Tidak ada yang berubah.');return}
 shiftUlang(t);catat('diubah',t,dari,ke,als(d));persist();modal('');renderView();toast('Transaksi diubah.')}
function bukaHapus(t){const pk=PKG.find(p=>p.id===t.pk),m=t.mid&&t.type==='membership'&&pk&&S.members.find(x=>x.id===t.mid),st=t.type==='pos'&&t.items.some(i=>i.price>=0&&prod(i)),ck=t.voided?'':' checked';
 modal(`${kepala('Hapus transaksi',t)}<p style="margin:0 0 12px"><b>${rp(t.total)}</b>, ${esc(t.items.filter(i=>i.price>=0).map(i=>i.qty+'x '+i.name).join(', '))}</p><form class="form" data-f="deltx"><input type="hidden" name="id" value="${esc(t.id)}">
  ${st?`<label class="chk"><input type="checkbox" name="stok"${ck}> Kembalikan stok barangnya</label>`:''}${m?`<label class="chk"><input type="checkbox" name="masa"${ck}> Kurangi masa aktif ${esc(m.name)} ${pk.days} hari</label>`:''}
  ${alasan}<p class="mut" style="margin:0">Transaksi hilang dari daftar, laporan, dan rekap shift. Catatan penghapusannya tetap bisa dilihat admin.</p><div class="pill"><button class="btn red">Hapus transaksi</button><button type="button" class="btn ghost" data-a="mclose">Batal</button></div></form>`)}
function hapus(d){const t=cari(d.id);if(!t||!can('transaction.delete'))return;const dari=ket(t);
 if(d.stok)t.items.filter(i=>i.price>=0).forEach(i=>{const p=prod(i);if(p)p.stock+=i.qty});
 if(d.masa){const m=S.members.find(x=>x.id===t.mid),p=PKG.find(x=>x.id===t.pk);if(m&&p)m.end=iso(addD(new Date(m.end+'T00:00:00'),-p.days))}
 if(t.vid)S.visits=S.visits.filter(v=>v.id!==t.vid);
 S.tx=S.tx.filter(x=>x!==t);shiftUlang(t);catat('dihapus',t,dari,'',als(d));persist();modal('');renderView();toast('Transaksi dihapus.')}
const riwayat=()=>{const L=(S.txlog||[]).slice().sort((a,b)=>(a.date+a.time)<(b.date+b.time)?1:-1).slice(0,30);
 return can('transaction.all')&&L.length?`<div class="card"><h2>Riwayat perubahan dan impor</h2>${tbl(['Waktu','Oleh','Invoice','Perubahan','Alasan'],L.map(x=>`<tr><td>${x.date} ${x.time}</td><td>${esc(byName(x.by))}</td><td>${esc(x.inv)}</td><td>${/^impor/.test(x.aksi)?(x.aksi==='impor'?'Impor member: ':'Impor dibatalkan: ')+esc(x.dari):x.aksi==='dihapus'?'Dihapus: '+esc(x.dari):esc(x.dari)+'<br>menjadi '+esc(x.ke)}</td><td>${esc(x.alasan)}</td></tr>`))}</div>`:''};
{const _p=P.transactions;P.transactions=()=>_p()+riwayat()}
{const _x=extraClick;extraClick=function(a,v){
 if(a==='edtx'){const t=cari(v);if(t&&!t.voided&&can('transaction.edit'))bukaUbah(t);return true}
 if(a==='deltx'){const t=cari(v);if(t&&can('transaction.delete'))bukaHapus(t);return true}
 if(a==='etq'){if(E){const[n,q]=v.split('|').map(Number),i=E.items[n];if(i){i.qty+=q;if(i.qty<1)E.items.splice(n,1);segar()}}return true}
 return _x.apply(this,arguments)}}
{const _s=extraSubmit;extraSubmit=function(k,d){if(k==='edtx'){ubah(d);return true}if(k==='deltx'){hapus(d);return true}return _s.apply(this,arguments)}}
document.addEventListener('change',e=>{const s=e.target;if(!s.dataset||s.dataset.ch!=='etp'||!E||!s.value)return;const p=S.products.find(x=>x.id===s.value),i=p&&E.items.find(x=>x.pid?x.pid===p.id:x.name===p.name);s.value='';if(!p)return;if(i)i.qty++;else E.items.push({name:p.name,qty:1,price:p.price,cost:p.cost,pid:p.id});segar()});
return{shiftUlang}})();
