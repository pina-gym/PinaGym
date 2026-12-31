/* impor.js: pindahkan member dari aplikasi lama lewat template CSV. Sisa hari = lama paket - hari berjalan.
   Tidak dicatat sebagai penjualan, jadi laporan tidak berubah. Belum ada yang tersimpan sampai admin menekan Impor. */
const Impor=(()=>{
let D=null;   /* {tgl, baris, peta} */
const boleh=()=>can('member.import');   /* bawaan: admin; kasir hanya bila dicentang di Hak akses */
let tab='form';
const KOL={nama:/^(nama|name|nama lengkap|nama member|member)$/,hp:/^(no\.? ?(hp|telp|telepon|wa|whatsapp)|nomor (hp|telepon|wa|whatsapp)|hp|telepon|phone|whatsapp|wa)$/,alamat:/^(alamat|address)$/,paket:/^(paket|package|membership|jenis paket|nama paket)$/,jalan:/^(hari berjalan|sudah berjalan|berjalan|hari terpakai|terpakai)$/,sisa:/^(sisa hari|sisa|sisa masa aktif)$/,akhir:/^(tanggal berakhir|tgl berakhir|berakhir|berlaku sampai|expired|tanggal expired)$/,daftar:/^(tanggal daftar|tgl daftar|tanggal mulai|tgl mulai|mulai|terdaftar)$/,kode:/^(kode lama|kode|kode member|id member|no\.? member)$/};
const JUDUL=['Nama','No HP','Alamat','Paket','Hari Berjalan','Kode Lama'];
const paketB=()=>PKG.filter(p=>!isDaily(p));
function template(){const q=v=>/[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v,p=paketB(),a=p[0]?p[0].name:'Bulanan',b=(p[1]||p[0]||{name:'3 Bulan'}).name;
 const L=[JUDUL,['CONTOH Asep','081200000001','Subang',a,'12',''],['CONTOH Neneng','081200000002','',b,'45','A-017']];
 Card.download(new Blob([L.map(r=>r.map(x=>q(String(x))).join(';')).join('\r\n')+'\r\n'],{type:'text/csv'}),'Template member PinaGym.csv')}
function csv(t){t=t.replace(/^\uFEFF/,'').replace(/^sep=.\r?\n/i,'');const k=t.split(/\r?\n/).find(x=>x.trim())||'',s=['\t',';',','].map(x=>[k.split(x).length,x]).sort((a,b)=>b[0]-a[0])[0][1];
 const R=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"'&&!c)q=true;else if(h===s){r.push(c);c=''}else if(h==='\n'){r.push(c);R.push(r);r=[];c=''}else if(h!=='\r')c+=h}
 if(c||r.length){r.push(c);R.push(r)}return R.map(x=>x.map(y=>y.trim())).filter(x=>x.some(Boolean))}
const norm=s=>String(s).toLowerCase().replace(/[_*:]/g,' ').replace(/\s+/g,' ').trim();
const hpN=s=>{let d=String(s).replace(/\D/g,'');if(!d)return'';if(d.startsWith('62'))d='0'+d.slice(2);else if(d[0]==='8')d='0'+d;return d};
const tglN=s=>{let m=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s),y;if(m)y=[+m[1],+m[2],+m[3]];else if((m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(s)))y=[+m[3]+(m[3].length<3?2000:0),+m[2],+m[1]];else return'';const d=new Date(y[0],y[1]-1,y[2]);return d.getMonth()===y[1]-1&&d.getDate()===y[2]?iso(d):''};
const angka=s=>{const m=/^\s*(\d{1,5})(\s*(hari|hr|days?))?\s*$/i.exec(s);return m?+m[1]:null};
function baca(teks){const R=csv(teks);if(R.length<2)return'Belum ada baris member di bawah judul kolom.';
 const ix={};R[0].forEach((h,i)=>{for(const k in KOL)if(ix[k]==null&&KOL[k].test(norm(h)))ix[k]=i});
 if(ix.nama==null)return'Kolom Nama tidak ditemukan. Baris pertama harus berisi judul kolom seperti di template.';
 if(ix.paket==null)return'Kolom Paket tidak ditemukan.';
 if(ix.jalan==null&&ix.sisa==null&&ix.akhir==null&&ix.daftar==null)return'Kolom Hari Berjalan tidak ditemukan.';
 const g=(r,k)=>ix[k]==null?'':r[ix[k]]||'';
 const B=R.slice(1).map((r,i)=>({no:i+2,nama:g(r,'nama'),hpA:g(r,'hp'),alamat:g(r,'alamat'),paket:g(r,'paket'),jalan:g(r,'jalan'),sisa:g(r,'sisa'),akhir:g(r,'akhir'),daftar:g(r,'daftar'),kode:g(r,'kode')})).filter(b=>!/^contoh\b/i.test(b.nama));
 if(!B.length)return'Isinya masih baris contoh. Ganti dengan data member Anda.';if(B.length>5000)return'Paling banyak 5.000 member sekali impor.';
 D={...D,baris:B,peta:{}};return''}
const cariPaket=n=>{const a=norm(n);if(!a)return null;const P=paketB(),p=P.find(x=>norm(x.name)===a);if(p)return p;const m=/^(\d+) ?(hari|bulan|tahun)$/.exec(a);if(m){const h=+m[1]*({hari:1,bulan:30,tahun:365})[m[2]],c=P.filter(x=>x.days===h);if(c.length===1)return c[0]}return D.peta[a]?P.find(x=>x.id===D.peta[a])||null:null};
const nomor=()=>Math.max(0,...S.members.map(x=>{const m=/^GYM(\d+)$/.exec(x.code);return m?+m[1]:0}));
/* jejak untuk admin: siapa memasukkan member tanpa pembayaran */
const jejak=(aksi,isi)=>{(S.txlog=S.txlog||[]).push({id:uid(),date:T0,time:hhmm(),by:S.user.id,aksi,inv:'-',dari:isi,ke:'',alasan:''})};
/* periksa setiap baris terhadap data yang ada; tidak mengubah apa pun */
function periksa(){const hp=new Set(S.members.map(m=>hpN(m.phone)).filter(Boolean)),nm=new Set(S.members.map(m=>norm(m.name))),kd=new Set(S.members.map(m=>String(m.code).toUpperCase())),tg=new Date(D.tgl+'T00:00:00');
 return D.baris.map(b=>{const o={...b,st:'ok',ket:''},gagal=t=>{o.st='salah';o.ket=t;return o};
  if(!b.nama)return gagal('Nama kosong');
  if(/e\+?\d+$/i.test(b.hpA.replace(/\s/g,'')))return gagal('Nomor HP rusak oleh Excel, ketik ulang');
  o.hp=hpN(b.hpA);if(b.hpA&&(o.hp.length<9||o.hp.length>15))return gagal('Nomor HP tidak wajar: '+b.hpA);
  const p=cariPaket(b.paket);if(!p){o.st='paket';o.ket=b.paket?'Paket "'+b.paket+'" belum dicocokkan':'Paket kosong';if(!b.paket)o.st='salah';return o}o.p=p;
  if(b.jalan!==''){const n=angka(b.jalan);if(n==null)return gagal('Hari berjalan bukan angka: '+b.jalan);o.end=iso(addD(tg,p.days-n));o.mulai=iso(addD(tg,-n))}
  else if(b.sisa!==''){const n=angka(b.sisa);if(n==null)return gagal('Sisa hari bukan angka: '+b.sisa);o.end=iso(addD(tg,n));o.mulai=iso(addD(tg,n-p.days))}
  else if(b.akhir!==''){const t=tglN(b.akhir);if(!t)return gagal('Tanggal berakhir tidak terbaca: '+b.akhir);o.end=t;o.mulai=iso(addD(new Date(t+'T00:00:00'),-p.days))}
  else if(b.daftar){const t=tglN(b.daftar);if(!t||t>T0)return gagal('Tanggal daftar tidak terbaca: '+b.daftar);o.mulai=t;o.end=iso(addD(new Date(t+'T00:00:00'),p.days))}
  else return gagal('Hari berjalan kosong');
  if(o.mulai>T0)o.mulai=T0;
  o.kode=b.kode.toUpperCase();if(o.kode&&(o.kode.length>24||kd.has(o.kode)))return gagal('Kode '+b.kode+(o.kode.length>24?' terlalu panjang':' sudah dipakai'));
  if(o.hp?hp.has(o.hp):nm.has(norm(b.nama))){o.st='dobel';o.ket=o.hp?'Nomor HP sudah terdaftar':'Nama sudah terdaftar';return o}
  if(o.hp)hp.add(o.hp);else nm.add(norm(b.nama));if(o.kode)kd.add(o.kode);
  o.d=Math.round((new Date(o.end+'T00:00:00')-TODAY)/864e5);return o})}
function simpan(){if(!boleh()||!D||!D.baris)return;const L=periksa().filter(o=>o.st==='ok');if(!L.length)return;hariBaru();const bt=uid();
 let n=nomor();const kd=new Set(S.members.map(m=>String(m.code).toUpperCase()).concat(L.map(o=>o.kode)));
 L.forEach(o=>{let k=o.kode;if(!k){do{k='GYM'+String(++n).padStart(4,'0')}while(kd.has(k))}S.members.push({id:uid(),code:k,name:o.nama,phone:o.hp,addr:o.alamat,pkg:o.p.id,end:o.end,freeze:false,joined:o.mulai,tid:'',ptu:0,imp:bt})});
 S.settings.impor={id:bt,n:L.length,date:T0,time:hhmm()};D=null;jejak('impor',L.length+' member dari berkas');log('impor_member',L.length+' member');persist();S.mtype='monthly';renderView();toast(L.length+' member masuk.')}
/* hanya member yang belum punya transaksi atau kunjungan yang ditarik kembali */
const sisaImpor=()=>{const i=S.settings.impor;if(!i)return[];const pk=new Set(S.tx.map(t=>t.mid).concat(S.checkins.map(c=>c.m)));return S.members.filter(m=>m.imp===i.id&&!pk.has(m.id))};
const ket=d=>d<0?`habis ${-d} hari lalu`:d===0?'habis hari ini':`sisa ${d} hari`;
MENU.push(['impor','Impor member','member.import','impor','Member']);
P.impor=()=>{if(!boleh())return'<div class="card"><p class="mut" style="margin:0">Impor member hanya untuk admin atau kasir yang diizinkan. Admin mengaturnya di Hak akses.</p></div>';if(!D)D={tgl:T0};
 const sg=`<div class="imtab"><span class="sg">${[['form','Isi form'],['csv','Dari berkas']].map(([k,l])=>`<button type="button" class="${tab===k?'on':''}" aria-pressed="${tab===k}" data-a="imptab" data-v="${k}">${l}</button>`).join('')}</span></div>`;
 if(tab==='form'&&!D.baris)return sg+formulir();
 if(!D.baris){const i=S.settings.impor,n=i?sisaImpor().length:0,c=paketB()[0]||{name:'Bulanan',days:30};
  return`${sg}${i&&n?`<div class="note"><span><b>${i.n} member diimpor</b> pada ${tglP(i.date)} jam ${i.time}.</span><button type="button" class="btn sm ghost" data-a="impbatal">Batalkan impor</button></div>`:''}
  ${typeof Tur!=='undefined'&&S.members.length>5&&S.members.every(x=>NAMES.includes(x.name))?'<div class="note warn"><span>Daftar member masih berisi data contoh. Hapus dulu di Sistem supaya tidak tercampur.</span></div>':''}
  <div class="card"><h2>1. Isi template</h2><p>Satu baris untuk satu member. Yang wajib hanya nama, paket, dan hari berjalan.</p><button type="button" class="btn ghost" data-a="imptpl">Unduh template CSV</button>
  <div class="imh"><b>Hari berjalan</b> adalah jumlah hari yang sudah terpakai sejak paketnya mulai. Contoh: paket ${esc(c.name)} ${c.days} hari, sudah berjalan 12 hari, maka sisanya <b>${c.days-12} hari</b>.</div></div>
  <div class="card form"><h2>2. Masukkan hasilnya</h2><label>Hari berjalan dihitung sampai tanggal<input type="date" id="imtgl" value="${D.tgl}" max="${T0}"></label><label>Berkas CSV<input type="file" id="imfile"></label>
  <label>Atau tempel dari Excel, lengkap dengan judul kolomnya<textarea id="imteks" rows="5" placeholder="Nama&#9;No HP&#9;Alamat&#9;Paket&#9;Hari Berjalan"></textarea></label><button type="button" class="btn" data-a="impcek">Periksa data</button></div>`}
 const L=periksa(),f=s=>L.filter(o=>o.st===s),ok=f('ok'),kp=[...new Map(f('paket').map(o=>[norm(o.paket),o.paket])).entries()],peta=Object.keys(D.peta),nama=k=>(D.baris.find(b=>norm(b.paket)===k)||{}).paket||k,sm=[...new Map([...kp,...peta.map(k=>[k,nama(k)])]).entries()],bm=[...f('salah'),...f('dobel'),...f('paket')],hb=ok.filter(o=>o.d<0).length;
 return`<div class="card"><div class="jd"><h2>${ok.length} member siap diimpor</h2><button type="button" class="btn sm ghost" data-a="impulang">Ganti berkas</button></div><p class="mut" style="margin:10px 0 0">Hari berjalan dihitung sampai ${tglP(D.tgl)}.${hb?` ${hb} di antaranya sudah habis masa aktifnya dan tetap dimasukkan.`:''}</p>
 ${sm.length?`<div class="form" style="margin-top:14px">${sm.map(([k,n])=>`<label>Paket "${esc(n)}" sama dengan<select data-ch="imppk" data-v="${esc(k)}"><option value="">Pilih paket</option>${paketB().map(p=>`<option value="${esc(p.id)}"${D.peta[k]===p.id?' selected':''}>${esc(p.name)}, ${p.days} hari</option>`).join('')}</select></label>`).join('')}</div>`:''}
 ${ok.length?`<button type="button" class="btn besar" style="margin-top:14px" data-a="impok">Impor ${ok.length} member</button>`:''}</div>
 ${bm.length?`<div class="card"><h2>${bm.length} baris tidak ikut</h2>${bm.slice(0,200).map(o=>`<div class="br"><b>${esc(o.nama||'(tanpa nama)')}<small class="mut">Baris ${o.no}</small></b><span class="imk${o.st==='salah'?' s':''}">${esc(o.ket)}</span></div>`).join('')}<p class="mut" style="margin:10px 0 0">Betulkan di berkasnya lalu masukkan lagi, atau lanjutkan tanpa baris ini.</p></div>`:''}
 ${ok.length?`<div class="card"><h2>Yang akan masuk</h2>${ok.slice(0,300).map(o=>`<div class="br"><b>${esc(o.nama)}<small class="mut">${esc(o.p.name)}${o.hp?', '+esc(o.hp):', tanpa nomor HP'}</small></b><span class="imk${o.d<0?' s':''}"><b>${ket(o.d)}</b><small class="mut">sampai ${tglP(o.end)}</small></span></div>`).join('')}${ok.length>300?`<p class="mut">Ditambah ${ok.length-300} member lagi.</p>`:''}</div>`:''}`};
/* ---- satu per satu lewat formulir ---- */
let F=null;
function formulir(){const v=F||{};return`<div class="card"><h2>Member dari aplikasi lama</h2><p class="mut">Masa aktif dihitung dari tanggal daftarnya. Tidak dicatat sebagai pembayaran, jadi laporan tidak berubah.</p>
 <form class="form card" style="padding:0;margin:0;background:none" data-f="impform"><label>Nama<input name="nama" required maxlength="80" autocomplete="off"></label><label>No. HP / WhatsApp<input name="hp" type="tel" inputmode="tel" autocomplete="off"></label>
 <label>Paket<select name="pkg" id="impk" required>${paketB().map(p=>`<option value="${esc(p.id)}"${v.pkg===p.id?' selected':''}>${esc(p.name)}, ${p.days} hari</option>`).join('')}</select></label>
 <label>Tanggal daftar atau perpanjang terakhir<input type="date" name="mulai" id="impm" value="${v.mulai||T0}" max="${T0}" required></label>
 <label>Alamat (opsional)<input name="alamat" maxlength="160" autocomplete="off"></label><label>Kode lama (opsional)<input name="kode" maxlength="24" autocomplete="off"></label>
 <div class="imh" id="imsisa" style="margin:0">${sisaT(v.pkg||(paketB()[0]||{}).id,v.mulai||T0)}</div><button class="btn">Simpan member</button></form></div>`}
function sisaT(pk,t){const p=PKG.find(x=>x.id===pk);if(!p||!/^\d{4}-\d\d-\d\d$/.test(t||''))return'Pilih paket dan tanggalnya.';if(t>T0)return'Tanggalnya belum terjadi.';const e=iso(addD(new Date(t+'T00:00:00'),p.days)),d=Math.round((new Date(e+'T00:00:00')-TODAY)/864e5);return`Masa aktif <b>${ket(d)}</b>, sampai ${tglP(e)} ${e.slice(0,4)}.`}
function simpanForm(d){if(!boleh())return;hariBaru();const nama=String(d.nama||'').trim(),hp=hpN(d.hp||''),p=PKG.find(x=>x.id===d.pkg),kode=String(d.kode||'').trim().toUpperCase();
 if(!nama||!p){toast('Nama dan paket wajib diisi.');return}if(!/^\d{4}-\d\d-\d\d$/.test(d.mulai||'')||d.mulai>T0){toast('Tanggal daftarnya tidak benar.');return}
 if(d.hp&&(hp.length<9||hp.length>15)){toast('Nomor HP tidak wajar.');return}
 const sm=S.members.find(m=>hp?hpN(m.phone)===hp:norm(m.name)===norm(nama));if(sm){toast((hp?'Nomor HP ini sudah dipakai ':'Nama ini sudah terdaftar: ')+sm.name+'.');return}
 if(kode&&S.members.some(m=>String(m.code).toUpperCase()===kode)){toast('Kode '+kode+' sudah dipakai.');return}
 let n=nomor(),k=kode;const kd=new Set(S.members.map(m=>String(m.code).toUpperCase()));if(!k)do{k='GYM'+String(++n).padStart(4,'0')}while(kd.has(k));
 const e=iso(addD(new Date(d.mulai+'T00:00:00'),p.days)),s=Math.round((new Date(e+'T00:00:00')-TODAY)/864e5);
 S.members.push({id:uid(),code:k,name:nama,phone:hp,addr:String(d.alamat||'').trim(),pkg:p.id,end:e,freeze:false,joined:d.mulai,tid:'',ptu:0,imp:'form'});
 F={pkg:p.id,mulai:d.mulai};jejak('impor',nama+', '+p.name+', '+ket(s));log('impor_member',k);persist();renderView();toast(nama+' masuk, '+ket(s)+'.')}
function mulai(teks){const e=baca(teks);if(e){toast(e);return}renderView();scrollTo(0,0)}
{const _s=extraSubmit;extraSubmit=function(k,d){if(k==='impform'){simpanForm(d);return true}return _s.apply(this,arguments)}}
document.addEventListener('input',e=>{if(e.target.id==='impk'||e.target.id==='impm'){const b=document.getElementById('imsisa');if(b)b.innerHTML=sisaT(document.getElementById('impk').value,document.getElementById('impm').value)}});
{const _x=extraClick;extraClick=function(a,v){
 if(a==='imptab'){tab=v;D={tgl:T0};renderView();return true}
 if(a==='imptpl'){template();toast('Template diunduh.');return true}
 if(a==='impcek'){if(!boleh())return true;const t=document.getElementById('imtgl').value,f=document.getElementById('imfile').files[0],x=document.getElementById('imteks').value;if(!t||t>T0){toast('Isi tanggalnya, paling akhir hari ini.');return true}D={tgl:t};
  if(f){if(f.size>5e6){toast('Berkasnya terlalu besar.');return true}f.arrayBuffer().then(b=>{const u=new Uint8Array(b);if(u[0]===0x50&&u[1]===0x4b){toast('Ini berkas Excel. Simpan dulu sebagai CSV, atau salin isinya ke kotak tempel.');return}let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){s=new TextDecoder('windows-1252').decode(u)}mulai(s)}).catch(()=>toast('Berkas tidak bisa dibaca.'))}
  else if(x.trim())mulai(x);else toast('Pilih berkas CSV atau tempel datanya dulu.');return true}
 if(a==='impulang'){D={tgl:D?D.tgl:T0};renderView();return true}
 if(a==='impok'){simpan();return true}
 if(a==='impbatal'){const n=sisaImpor().length;modal(`<h2 style="margin:0 0 6px">Batalkan impor?</h2><p>${n} member hasil impor terakhir akan dihapus. Yang sudah pernah check-in atau bertransaksi tetap ada.</p><div class="pill"><button type="button" class="btn red" data-a="impbatalok">Hapus ${n} member</button><button type="button" class="btn ghost" data-a="mclose">Tidak jadi</button></div>`);return true}
 if(a==='impbatalok'){if(!boleh())return true;const x=new Set(sisaImpor().map(m=>m.id));S.members=S.members.filter(m=>!x.has(m.id));delete S.settings.impor;jejak('impor batal',x.size+' member hasil impor dihapus');log('impor_batal',x.size+' member');persist();modal('');renderView();toast(x.size+' member dihapus.');return true}
 return _x.apply(this,arguments)}}
document.addEventListener('change',e=>{const s=e.target;if(s.dataset&&s.dataset.ch==='imppk'&&D){if(s.value)D.peta[s.dataset.v]=s.value;else delete D.peta[s.dataset.v];renderView()}});
return{baca,periksa,csv,mulai,tab:t=>{tab=t;D=null;F=null},set:t=>{D={tgl:t}},data:()=>D}})();
