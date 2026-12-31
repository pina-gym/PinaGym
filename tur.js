/* tur.js: tur singkat, langkah memulai, dan latihan langsung.
   Latihan berjalan di halaman aslinya dengan data contoh. Data gym disimpan dulu, lalu dikembalikan utuh saat latihan selesai;
   selama latihan tidak ada yang ditulis ke penyimpanan, disinkronkan, dicetak, atau dikirim. */
const LAT={on:false};
const turSibuk=()=>LAT.on||!!Tur.berjalan();   /* pop-up otomatis menunggu sampai tur atau latihan selesai */
const Tur=(()=>{
const KP='pinagym.tur';
const baca=()=>{let o={};try{o=JSON.parse(localStorage.getItem(KP)||'{}')||{}}catch(e){}const u=S.user?S.user.id:'';return{semua:o,u,d:{tur:0,sel:[],tandai:[],...(o[u]||{})}}};
const tulis=f=>{const{semua,u,d}=baca();f(d);semua[u]=d;try{localStorage.setItem(KP,JSON.stringify(semua))}catch(e){}};
const tampak=e=>!!e&&e.offsetWidth>0&&e.offsetHeight>0;
const cari=s=>typeof s==='function'?s():[...document.querySelectorAll(s)].find(tampak)||null;
/* tombol menurut tulisannya */
const B=(t,r='#modal,.dok,.content')=>()=>{for(const x of r.split(',')){for(const e of document.querySelectorAll(x+' button,'+x+' label.btn'))if(tampak(e)&&e.innerText.trim().startsWith(t))return e}return null};
const NAV=v=>()=>cari(`.bottom [data-v=${v}],.side [data-v=${v}]`);
const jdl=t=>()=>[...document.querySelectorAll('.content h2,.content h3')].find(e=>tampak(e)&&e.innerText.trim().startsWith(t))||null;
const kotak=t=>()=>{const e=jdl(t)();return e?e.closest('.card')||e:null};
const lebar=()=>dokL(),sempit=()=>!dokL();
const m=n=>S.members.find(x=>x.name===n);

/* ---------- data latihan ---------- */
let asli=null;
const salin=x=>JSON.parse(JSON.stringify(x));
async function mulaiData(siap){
 closeAll();for(let i=0;SY.st.busy&&i<100;i++)await new Promise(r=>setTimeout(r,150));   /* sinkron yang sedang berjalan diselesaikan dulu */
 if(SY.st.busy||LAT.on||!S.user){if(SY.st.busy)toast('Data sedang disinkronkan. Coba lagi sebentar.');return false}
 LAT.on=true;await KV.flush();
 const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^pinagym\./.test(k)&&!/^pinagym\.(gen|pend\.|tur$)/.test(k))ls[k]=localStorage.getItem(k)}
 asli={teks:JSON.stringify(snap()),ls,hal:S.page,uid:S.user.id,log:S.log};
 const u=salin(S.users),st=salin(S.settings),tp=salin(S.tpl),rp=Object.fromEntries(Object.entries(S.rolePerms).map(([k,v])=>[k,new Set(v)]));
 S.users=u;S.settings=st;S.tpl=tp;S.rolePerms=rp;S.settings.remind_days='7,3,1,0';S.settings.expiring_days=7;S.settings.auto_wa=0;
 S.trainers=[];S.tsess=[];S.visits=[];S.promos=[];S.opname=[];S.padj=[];S.txlog=[];S.log=[];seedData();
 S.members.forEach((x,i)=>x.phone='0812000000'+String(i+1).padStart(2,'0'));
 S.shifts=[{id:uid(),by:S.user.id,date:T0,time:'08:00',cash0:200000,end:null}];S.checkins=S.checkins.filter(c=>c.date!==T0||c.time<hhmm());
 S.user=S.users.find(x=>x.id===asli.uid);bersih();document.documentElement.classList.add('lat');if(siap)siap();return true}
function bersih(){S.myPerms=null;S.cart={};S.ppk='';S.ptid='';S.pmem=null;S.pnew=null;S.pdname='';S.popen=false;S.pv='';S.pdm=null;S.pmeth='cash';S.q='';S.pq='';S.pfq='';S.ciq='';S.filter='';S.mtype='monthly';S.mpilih=false;S.mpil='';S.lihat='';S.ptab='';S.lim={};S.lq={};S.cartOpen=false;if(S.cs&&S.cs.clear)S.cs.clear();Object.values(S.sel||{}).forEach(x=>x.clear&&x.clear())}
function akhirData(){if(!asli)return;const a=asli;asli=null;closeAll();
 S.settings={};S.txlog=[];S.trainers=[];S.tsess=[];S.visits=[];S.shifts=[];S.promos=[];S.opname=[];S.padj=[];
 hydrate(JSON.parse(a.teks));S.log=a.log;S.user=S.users.find(x=>x.id===a.uid&&x.on)||null;bersih();
 for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(/^pinagym\./.test(k)&&!/^pinagym\.(gen|pend\.|tur$)/.test(k)&&!(k in a.ls))localStorage.removeItem(k)}
 Object.entries(a.ls).forEach(([k,v])=>localStorage.setItem(k,v));
 LAT.on=false;document.documentElement.classList.remove('lat')}
function closeAll(){try{modal('');closeCI();S.cartOpen=false;if(typeof Suara!=='undefined')Suara.diam()}catch(e){}const w=document.getElementById('wan');if(w)w.remove()}
/* selama latihan: tidak menulis, tidak membuka WhatsApp, tidak mencetak, tidak mengunduh */
['set','setLazy','del'].forEach(k=>{const f=KV[k];KV[k]=function(){if(LAT.on)return;return f.apply(KV,arguments)}});
{const o=window.open;window.open=function(){if(LAT.on){toast('Latihan: di aplikasi asli, WhatsApp terbuka di sini.');return{closed:false,focus(){},close(){}}}return o.apply(window,arguments)};
 const p=window.print;window.print=function(){if(LAT.on){toast('Latihan: di aplikasi asli, printer mulai mencetak.');return}return p.apply(window,arguments)};
 ['send','rawbt'].forEach(k=>{const f=Prn[k];Prn[k]=function(){if(LAT.on){toast('Latihan: di aplikasi asli, printer mulai mencetak.');return new Promise(()=>{})}return f.apply(Prn,arguments)}});
 const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(LAT.on&&this.download){toast('Latihan: di aplikasi asli, berkasnya tersimpan.');return}return c.apply(this,arguments)}}

/* ---------- mesin pemandu ---------- */
let R=null;
/* langkah: h halaman, s sasaran, t petunjuk, m cara (lihat | isi | klik | pura | aksi), c contoh isian, ok syarat selesai, jika syarat tampil, siap persiapan */
function jalan(o){hentikan();R={...o,i:-1,sel:null,t0:0,tunggu:false};document.body.insertAdjacentHTML('beforeend','<div id="tur"><i></i><i></i><i></i><i></i><u></u><div class="tk" role="dialog" aria-live="polite"></div></div>');R.el=document.getElementById('tur');R.el.classList.toggle('bebas',!!o.nyata);R.jam=setInterval(tik,120);maju(1)}
function hentikan(){if(!R)return;clearInterval(R.jam);R.el.remove();R=null}
function maju(a){if(!R)return;let i=R.i+a;while(R.L[i]&&R.L[i].jika&&!R.L[i].jika())i+=a;if(i<0)return;if(!R.L[i]){const f=R.habis;hentikan();if(f)f();return}
 R.i=i;R.sel=null;R.t0=Date.now();R.tunggu=false;R.coba=false;R.gulir=0;R.kk='';const L=R.L[i];if(L.h&&S.page!==L.h){modal('');go(L.h)}if(L.siap)L.siap();kartu();tik()}
const isiAda=e=>e.type==='checkbox'?e.checked:String(e.value).trim()!=='';
function kartu(){const L=R.L[R.i],n=R.L.filter(x=>!x.jika||x.jika()),no=n.indexOf(L)+1,mo=L.m||'lihat',ak=no===n.length;
 const b=[];if((R.tur||R.balik)&&no>1)b.push('<button type="button" class="btn ghost" data-tur="mundur">Kembali</button>');
 if(mo==='lihat')b.push(`<button type="button" class="btn" data-tur="maju">${ak?'Selesai':'Lanjut'}</button>`);
 if(mo==='aksi')b.push(`<button type="button" class="btn" data-tur="aksi">${L.b}</button>`);
 if(mo==='isi'){if(LAT.on&&L.c!=null)b.push('<button type="button" class="btn ghost" data-tur="contoh">Isikan contoh</button>');b.push('<button type="button" class="btn" data-tur="maju" disabled>Lanjut</button>')}
 const ht=`<div class="tka"><span>${esc(R.judul)}</span><span>${no} dari ${n.length}</span><button type="button" class="hb" data-tur="keluar" aria-label="${R.tur?'Tutup tur':'Keluar'}">×</button></div><div class="tkg"><i style="width:${no/n.length*100}%"></i></div><p>${L.t}</p>${mo==='klik'||mo==='pura'?'<p class="tkh">Tekan bagian yang menyala.</p>':''}<div class="tkb">${b.join('')}</div>`;
 R.el.querySelector('.tk').innerHTML=ht}
function tik(){if(!R)return;const L=R.L[R.i],T=R.el.querySelector('.tk');let e=L.s?cari(L.s):null;
 if(R.tunggu){if(!L.ok||L.ok()){maju(1)}else if(Date.now()-R.tunggu>1500){R.tunggu=false;R.coba=true;macet(T)}return}
 if(R.coba&&L.ok&&L.ok())return maju(1);   /* perangkat lambat: hasilnya baru muncul belakangan */
 if(L.s&&!e){R.el.classList.add('cari');if(Date.now()-R.t0>3500&&!T.querySelector('[data-tur=lewat]'))T.querySelector('.tkb').insertAdjacentHTML('afterbegin','<button type="button" class="btn ghost" data-tur="lewat">Lewati langkah ini</button>')}
 else R.el.classList.remove('cari');
 if(e&&e!==R.sel){R.sel=e;if(Date.now()-R.t0<4000||R.gulir<2){R.gulir++;const r=e.getBoundingClientRect();if(r.top<90||r.bottom>innerHeight-270)e.scrollIntoView({block:r.height>innerHeight*.5?'start':'center'})}
  if((L.m==='isi')&&e.type!=='checkbox'&&e.tagName!=='SELECT'&&!/Android|iPhone/i.test(navigator.userAgent))try{e.focus({preventScroll:true})}catch(x){}}
 if(L.m==='isi'&&e){const b=T.querySelector('[data-tur=maju]');if(b)b.disabled=!(L.ok?L.ok(e):isiAda(e))}
 letak(e,T)}
/* sudah ditekan tetapi syaratnya belum terpenuhi: selalu sediakan jalan keluar */
function macet(T){const k=T.querySelector('.tkb');if(!k)return;k.querySelectorAll('[data-tur=mundur]').forEach(x=>x.remove());const h=T.querySelector('.tkh'),o=document.getElementById('toast'),ps=o&&!o.hidden&&o.innerText.trim();if(h)h.textContent=(ps?'Belum berhasil: '+ps:'Belum berhasil. Mungkin ada isian yang belum benar.')+' Tekan Kembali untuk membetulkannya.';k.querySelectorAll('[data-tur=lewat]').forEach(x=>x.remove());k.insertAdjacentHTML('afterbegin','<button type="button" class="btn ghost" data-tur="lewat">Lewati langkah ini</button><button type="button" class="btn" data-tur="mundur">Kembali</button>');R.kk=''}
function letak(e,T){const W=innerWidth,H=(window.visualViewport?visualViewport.height:innerHeight),p=R.el.children;let r=null;
 if(e){const q=e.getBoundingClientRect(),g=6;r={l:Math.max(0,q.left-g),t:Math.max(0,q.top-g),r:Math.min(W,q.right+g),b:Math.min(H,q.bottom+g)}}
 const key=r?[r.l,r.t,r.r,r.b,W,H,T.offsetHeight].map(Math.round).join():'x'+W+H+T.offsetHeight;if(key===R.kk)return;R.kk=key;
 const S1=(x,l,t,w,h)=>x.style.cssText=`left:${l}px;top:${t}px;width:${Math.max(0,w)}px;height:${Math.max(0,h)}px`;
 if(!r||r.b<=r.t){S1(p[0],0,0,W,H+200);[1,2,3].forEach(i=>S1(p[i],0,0,0,0));p[4].style.display='none'}
 else{S1(p[0],0,0,W,r.t);S1(p[1],0,r.b,W,H+300-r.b);S1(p[2],0,r.t,r.l,r.b-r.t);S1(p[3],r.r,r.t,W-r.r,r.b-r.t);p[4].style.cssText=`left:${r.l}px;top:${r.t}px;width:${r.r-r.l}px;height:${r.b-r.t}px`;p[4].className=(R.L[R.i].m||'lihat')==='lihat'||R.L[R.i].m==='aksi'?'tutup':''}
 const h=T.offsetHeight,w=Math.min(360,W-24);let x=12,y;T.style.width=w+'px';
 if(!r){x=(W-w)/2;y=(H-h)/2}else{x=Math.min(Math.max(12,(r.l+r.r)/2-w/2),W-w-12);if(r.b+h+18<=H)y=r.b+10;else if(r.t-h-14>=(LAT.on?28:0))y=r.t-h-10;else{y=H-h-12;if(W>900){if(r.r+w+22<W){x=r.r+12;y=Math.max(12,Math.min(r.t,H-h-12))}else if(r.l-w-22>0){x=r.l-w-12;y=Math.max(12,Math.min(r.t,H-h-12))}}}}
 T.style.left=x+'px';T.style.top=y+'px'}
addEventListener('scroll',()=>{if(R)tik()},{passive:true,capture:true});
document.addEventListener('click',ev=>{if(!R)return;const b=ev.target.closest('[data-tur]');
 if(b){ev.preventDefault();ev.stopPropagation();const k=b.dataset.tur,L=R.L[R.i];
  if(k==='maju')return maju(1);if(k==='mundur'){if(!R.tur&&!R.balik){R.balik=true;let j=R.i-1;while(j>0&&R.L[j].m!=='isi')j--;if(R.L[j].m==='isi')R.i=j+1}return maju(-1)}if(k==='lewat')return maju(1);
  if(k==='aksi'){L.lakukan();R.tunggu=Date.now();return}
  if(k==='contoh'){const e=cari(L.s);if(e)isiKe(e,typeof L.c==='function'?L.c(e):L.c);R.kk='';tik();return}
  if(k==='keluar'){const f=R.batal;hentikan();if(f)f();return}return}
 const L=R.L[R.i];if(!R.sel||!R.sel.contains(ev.target))return;
 if(L.m==='pura'){ev.preventDefault();ev.stopPropagation();toast(L.p||'Latihan: tombol ini bekerja di aplikasi asli.');maju(1);return}
 if(L.m==='klik'&&!R.tunggu){const no=R.i;setTimeout(()=>{if(R&&R.i===no)R.tunggu=Date.now()},L.jeda||60)}},true);
function isiKe(e,v){if(e.type==='checkbox'){if(!e.checked)e.click();return}e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
document.addEventListener('keydown',ev=>{if(!R)return;const L=R.L[R.i];
 if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();R.el.querySelector('[data-tur=keluar]').click();return}
 if(ev.key==='Enter'&&L.m==='isi'&&ev.target.tagName!=='TEXTAREA'&&ev.target.tagName!=='BUTTON'){ev.preventDefault();ev.stopPropagation();const b=R.el.querySelector('[data-tur=maju]');if(b&&!b.disabled)maju(1)}},true);

/* sesi berakhir di tengah latihan: data gym dikembalikan dulu, lalu tetap keluar */
setInterval(()=>{if(asli&&!S.user){hentikan();akhirData();S.user=null;S.myPerms=null;saveSession();render()}else if(R&&!S.user)hentikan()},400);

/* ---------- langkah yang dipakai berulang ---------- */
const lihat=(s,t,x)=>({m:'lihat',s,t,...x}),klik=(s,t,x)=>({m:'klik',s,t,...x}),isi=(s,c,t,x)=>({m:'isi',s,c,t,...x}),pura=(s,t,p,x)=>({m:'pura',s,t,p,...x});
const pilihOp=k=>e=>{const o=[...e.options].find(x=>x.text.includes(k));return o?o.value:e.value};
const bukaPesanan=klik('.paybar','Tekan <b>Bayar</b> untuk melihat pesanannya.',{jika:sempit,ok:()=>tampak(document.querySelector('#modal .cartm'))});
const struk=t=>lihat('#modal .modal',t);
const tutupStruk=klik(B('Tutup','#modal'),'Tekan <b>Tutup</b>. Siap melayani orang berikutnya.',{ok:()=>!document.querySelector('#modal .modal')});
const bayar=klik('#modal [data-a=pay],.dok [data-a=pay]','Uangnya sudah diterima? Tekan <b>Bayar</b>.',{ok:()=>!!document.querySelector('#modal .modal')&&!document.querySelector('#modal .cartm')});
const C='.content form ';

/* ---------- latihan: [id, halaman untuk izin, judul, keterangan, langkah, persiapan] ---------- */
const GRUP=[
['Member',[
 ['daftar','register','Mendaftarkan member','Isi data, pilih paket, dan terima pembayaran',()=>[
  isi(C+'[name=name]','Asep Sunandar','Ketik nama lengkap member.',{h:'register'}),
  isi(C+'[name=phone]','081200000088','Ketik nomor yang ada WhatsApp-nya, untuk mengirim kartu dan pengingat.'),
  isi(C+'[name=addr]','Sukamandi, Subang','Ketik alamatnya.'),
  isi(C+'[name=pkg]',pilihOp('Bulanan'),'Pilih paketnya, misalnya <b>Bulanan</b>.',{ok:e=>/Bulanan|3 Bulan|Tahunan/.test(e.selectedOptions[0].text)}),
  isi(C+'[name=method]',e=>e.value,'Pilih cara bayarnya: tunai atau non-tunai.'),
  klik(C+'[type=submit],'+C+'.btn:not(.ghost)','Tekan tombol ini untuk menyimpan sekaligus mencatat pembayarannya.',{ok:()=>!!m('Asep Sunandar')||!!document.querySelector('#modal .modal')}),
  struk('Member sudah terdaftar. Dari sini Anda bisa mencetak struk atau mengirim kartunya ke WhatsApp.'),tutupStruk]],
 ['harian','register','Pengunjung harian','Untuk orang yang datang sekali saja',()=>[
  isi(C+'[name=pkg]',pilihOp('Harian'),'Pilih paket <b>Harian</b>.',{h:'register',ok:e=>/Harian/.test(e.selectedOptions[0].text)}),
  isi(C+'[name=name]','Rizal Maulana','Ketik namanya. Nomor HP dan alamat boleh dikosongkan.'),
  klik(C+'[type=submit],'+C+'.btn:not(.ghost)','Tekan untuk mencatat kunjungan dan pembayarannya.',{ok:()=>!!document.querySelector('#modal .modal')}),
  struk('Selesai. Pengunjung harian tercatat di Kunjungan dan uangnya masuk laporan.'),tutupStruk]],
 ['perpanjang','extend','Memperpanjang member','Cara tercepat, langsung dari Hari ini',()=>[
  lihat('.ing','Angka di kiri adalah sisa hari. Kalau merah, masa aktifnya sudah lewat.',{h:'dashboard'}),
  klik('.ing [data-a=cipos]','Tekan <b>Perpanjang</b> di sebelah namanya.',{ok:()=>S.page==='pos'}),
  bukaPesanan,lihat('#modal .cartm,.dok','Nama dan paketnya sudah terisi sendiri. Periksa dulu totalnya.'),bayar,
  struk('Selesai. Kalau masa aktifnya belum habis, hari barunya ditambahkan di belakang tanggal lama.'),tutupStruk]],
 ['ubah','members','Mencari dan mengubah data','Nomor HP salah? Betulkan di sini',()=>[
  isi('#q','Citra','Ketik nama atau kode member.',{h:'members'}),
  klik('.mb','Tekan nama member untuk membuka rinciannya.',{ok:()=>tampak(document.querySelector('#modal .mdet,.dok .aksi'))}),
  klik('#modal [data-a=editmember],.dok [data-a=editmember]','Tekan <b>Ubah data</b>.',{ok:()=>!!document.querySelector('#modal form')}),
  isi('#modal [name=phone]','081200000077','Ganti nomor HP-nya.'),
  klik(B('Simpan','#modal'),'Tekan <b>Simpan</b>.')]],
 ['beku','members','Membekukan member','Untuk member yang cuti',()=>[
  klik('.mb','Tekan member yang sedang cuti.',{h:'members',ok:()=>tampak(document.querySelector('#modal .mdet,.dok .aksi'))}),
  klik('#modal [data-a=freeze],.dok [data-a=freeze]','Tekan <b>Bekukan</b>.',{jeda:200}),
  lihat('#modal .sisa,.dok .sisa','Selama dibekukan, member tidak bisa check-in. Tanggal berakhirnya tetap sama.'),
  klik('#modal [data-a=freeze],.dok [data-a=freeze]','Member sudah kembali? Tekan <b>Aktifkan lagi</b>.',{jeda:200})]],
 ['pindah1','impor','Memindahkan satu member','Dari aplikasi lama, lewat formulir',()=>[
  isi('[data-f=impform] [name=nama]','Asep Hidayat','Ketik nama membernya.',{h:'impor'}),
  isi('[data-f=impform] [name=hp]','081200000091','Ketik nomor WhatsApp-nya, paling sedikit 9 angka.',{ok:e=>{const n=e.value.replace(/\D/g,'').replace(/^0/,'').length;return n>=9&&n<=13}}),
  isi('#impk',pilihOp('Bulanan'),'Pilih paket yang sedang berjalan.'),
  isi('#impm',()=>iso(addD(TODAY,-12)),'Pilih tanggal ia daftar. Kalau pernah perpanjang, pakai tanggal perpanjang terakhir.',{ok:e=>!!e.value&&e.value<=T0}),
  lihat('#imsisa','Sisa harinya dihitung sendiri. Cocokkan dengan aplikasi lama.'),
  klik(B('Simpan member'),'Tekan <b>Simpan member</b>.',{siap:()=>{LAT.nm=S.members.length},ok:()=>S.members.length>LAT.nm}),
  lihat('.content form','Member sudah masuk. Lanjutkan dengan member berikutnya.')],()=>Impor.tab('form')],
 ['pindah','impor','Memindahkan banyak member','Sekaligus, lewat template CSV',()=>[
  klik('[data-a=imptab][data-v=csv]','Tekan <b>Dari berkas</b>.',{h:'impor',ok:()=>!!document.getElementById('imteks')}),
  pura('[data-a=imptpl]','Tekan <b>Unduh template CSV</b>, lalu isi di Excel atau Google Sheets.','Latihan: di aplikasi asli, templatenya tersimpan.'),
  lihat('.imh','<b>Hari berjalan</b> adalah hari yang sudah terpakai. Sisanya dihitung aplikasi.'),
  lihat('#imtgl','Isi tanggal saat hari berjalannya dihitung. Biasanya hari ini.'),
  lihat('#imfile','Pilih berkas yang sudah diisi di sini.'),
  isi('#imteks','Nama;No HP;Paket;Hari Berjalan\nNeneng Sari;081200000092;Bulanan;12\nUjang Saepudin;081200000093;3 Bulan;45\nIis Aisyah;081200000094;Bulanan;','Untuk latihan, isi contohnya di kotak ini.'),
  klik('[data-a=impcek]','Tekan <b>Periksa data</b>. Belum ada yang tersimpan.',{ok:()=>!!document.querySelector('[data-a=impok]')}),
  lihat(jdl('1 baris'),'Baris yang salah tidak ikut, dan alasannya tertulis di sini.'),
  klik('[data-a=impok]','Sudah cocok? Tekan <b>Impor</b>.',{siap:()=>{LAT.nm=S.members.length},ok:()=>S.members.length>LAT.nm}),
  lihat('[data-a=impbatal]','Salah berkas? Semuanya bisa ditarik lagi dari sini.')],()=>Impor.tab('form')],
 ['kartu','cards','Mencetak kartu member','Satu lembar A4 memuat 10 kartu',()=>[
  klik('.content input[type=checkbox]','Beri centang member yang kartunya ingin dicetak.',{h:'cards'}),
  lihat(B('Cetak A4'),'<b>Cetak A4</b> mengirimnya ke printer. Pilih skala 100% supaya ukurannya pas.'),
  pura(B('Simpan PDF A4'),'Atau tekan <b>Simpan PDF A4</b> untuk dicetak di tempat lain.','Latihan: di aplikasi asli, berkas PDF tersimpan.')]]]],
['Check-in',[
 ['checkin','checkin','Check-in dengan nama','Cukup ketik beberapa huruf',()=>[
  isi('#ciq','Andi Saputra','Ketik nama atau kode member.',{h:'dashboard'}),
  klik('.fl [type=submit],.fl .btn','Tekan <b>Check-in</b>.',{ok:()=>!!document.getElementById('ci')}),
  lihat('#ci','Warna hijau berarti boleh masuk. Kunjungannya sudah tercatat.'),
  klik('#ci .ci-f [data-a=ciclose]','Tekan <b>Langsung masuk</b>.')]],
 ['scan','checkin','Check-in dengan scan QR','Pakai kamera atau alat scanner',()=>[
  klik('.fl [data-a=scanpanel],#scbtn','Tekan ikon scan.',{h:'dashboard',ok:()=>!!document.getElementById('scpanel')}),
  lihat(B('Nyalakan kamera','#modal'),'Di sini Anda menyalakan kamera. Alat scanner USB atau Bluetooth langsung bisa dipakai tanpa diatur.'),
  {m:'aksi',t:'Sekarang kita coba. Anggap seorang member menempelkan kartunya.',b:'Scan kartu contoh',lakukan:()=>{modal('');doScan((m('Bima Pratama')||S.members[1]).code,'camera')},ok:()=>!!document.getElementById('ci')},
  lihat('#ci','Hasilnya muncul sendiri, di menu mana pun Anda berada.'),
  klik('#ci .ci-x','Tutup pemberitahuannya.')]],
 ['habis','checkin','Kalau masa aktifnya habis','Member ditolak, lalu diperpanjang',()=>[
  isi('#ciq','Eko Wijaya','Ketik nama member yang masa aktifnya sudah habis.',{h:'dashboard'}),
  klik('.fl [type=submit],.fl .btn','Tekan <b>Check-in</b>.',{ok:()=>!!document.getElementById('ci')}),
  lihat('#ci','Warna merah berarti belum boleh masuk.'),
  klik('#ci [data-a=cipos]','Tekan <b>Perpanjang di POS</b>.',{ok:()=>S.page==='pos'}),
  bukaPesanan,bayar,struk('Sudah dibayar. Sekarang member bisa check-in lagi.'),tutupStruk]]]],
['Kasir',[
 ['bukashift','shifts','Membuka shift','Dikerjakan sebelum mulai berjualan',()=>[
  isi(C+'input','200000','Hitung uang di laci, lalu ketik jumlahnya sebagai modal awal.',{h:'shifts'}),
  klik(B('Buka Shift'),'Tekan <b>Buka Shift</b>.',{ok:()=>shiftOpen()}),
  lihat('.content .card h2,.content .card h3','Shift sudah terbuka. Sekarang Anda bisa berjualan.')],()=>{S.shifts=[]}],
 ['jual','pos','Menjual barang','Pilih barang, bayar, beri struk',()=>[
  klik('.tile:not(:disabled)','Tekan barang yang dibeli.',{h:'pos',ok:()=>cartCount()>0}),
  klik('.tile.on','Beli dua? Tekan sekali lagi.',{ok:()=>cartCount()>1}),
  bukaPesanan,
  lihat('#modal .cl .st,.dok .cl .st','Jumlahnya juga bisa diubah dengan + dan −.'),
  lihat('#modal .car,.dok .car','Pilih tunai atau non-tunai. Untuk QRIS, pastikan uangnya sudah masuk.'),
  bayar,struk('Struk siap dicetak. Stok barang berkurang sendiri.'),tutupStruk]],
 ['jualpaket','pos','Menjual paket di Kasir','Paket dan barang dalam satu struk',()=>[
  klik(()=>[...document.querySelectorAll('.tile')].find(e=>tampak(e)&&/^Bulanan/.test(e.innerText.trim())),'Tekan paket <b>Bulanan</b>.',{h:'pos',ok:()=>!!S.ppk}),
  bukaPesanan,
  isi('#pq','Gita','Ketik nama member, paling sedikit 2 huruf.'),
  klik('#modal [data-a=pmset],.dok [data-a=pmset]','Tekan nama yang muncul.',{ok:()=>!!S.pmem}),
  bayar,struk('Paketnya langsung aktif, dan struknya siap dicetak.'),tutupStruk]],
 ['voucher','pos','Memakai voucher','Potongan harga dengan kode',()=>[
  klik('.tile:not(:disabled)','Tekan barang yang dibeli.',{h:'pos',ok:()=>cartCount()>0}),
  bukaPesanan,
  isi('#pvc','HEMAT10','Ketik kode voucher dari pembeli.'),
  klik('#modal [data-a=pvapply],.dok [data-a=pvapply]','Tekan <b>Terapkan</b>.',{jeda:200}),
  lihat('#modal .tt,.dok .tt','Totalnya sudah dipotong.'),bayar,struk('Potongannya tertulis di struk.'),tutupStruk],
  ()=>{S.promos=[{id:uid(),code:'HEMAT10',name:'Hemat 10%',type:'pct',val:10,min:0,exp:'',max:0,used:0,on:1}]}],
 ['ulang','reprint','Mencetak ulang struk','Struk hilang? Cetak lagi',()=>[
  klik('.content [data-a=receipt]','Cari transaksinya, lalu tekan <b>Cetak</b>.',{h:'reprint',ok:()=>!!document.querySelector('#modal .modal')}),
  struk('Struk yang sama muncul lagi.'),tutupStruk]],
 ['batal','transactions','Membatalkan transaksi','Kalau salah memasukkan penjualan',()=>[
  klik('.content [data-a=void]','Tekan <b>Batalkan</b> pada transaksi yang salah.',{h:'transactions',ok:()=>!!document.querySelector('#modal .modal')}),
  klik(B('Ya, batalkan','#modal'),'Tekan <b>Ya, batalkan</b>.'),
  lihat('.content tbody tr','Uangnya tidak dihitung lagi. Stok barangnya belum kembali, jadi betulkan lewat Hitung stok.')]],
 ['tutupshift','shifts','Menutup shift','Mencocokkan uang di laci',()=>[
  isi('.content form [name=counted]','200000','Hitung uang di laci, lalu ketik jumlahnya.',{h:'shifts'}),
  klik(B('Tutup Shift'),'Tekan <b>Tutup Shift</b>.',{ok:()=>!shiftOpen()}),
  lihat(jdl('Riwayat'),'Selisihnya tercatat di riwayat shift.')]]]],
['Stok dan promo',[
 ['produk','products','Menambah produk','Nama, harga, modal, dan stok',()=>[
  isi(C+'[name=name]','Kopi Toraja','Ketik nama produknya.',{h:'products'}),
  isi(C+'[name=price]','18000','Harga jual, angka saja tanpa titik.'),
  isi(C+'[name=cost]','8500','Harga modal, supaya keuntungan bisa dihitung.'),
  isi(C+'[name=stock]','40','Jumlah stok sekarang.'),
  isi(C+'[name=min]','10','Aplikasi memberi peringatan kalau stok tinggal segini.'),
  klik(B('Tambah Produk'),'Tekan <b>Tambah Produk</b>.',{ok:()=>S.products.some(p=>p.name!=='Air Mineral')&&S.products.length>6})]],
 ['stokmasuk','products','Barang baru datang','Menambah stok dan mengubah harga',()=>[
  klik('.content [data-a=editprod]','Tekan <b>Ubah</b> pada produknya.',{h:'products',ok:()=>!!document.querySelector('#modal form')}),
  isi('#modal [name=stock]',e=>String((+e.value||0)+24),'Tambahkan barang yang datang ke angka stok yang ada. Contoh: ada 96, datang 24, tulis 120.'),
  klik(B('Simpan','#modal'),'Tekan <b>Simpan</b>.')]],
 ['opname','opname','Menghitung stok di rak','Menyamakan aplikasi dengan kenyataan',()=>[
  isi('.content input[type=number]','50','Hitung barang di rak, lalu ketik jumlahnya. Yang tidak dihitung biarkan kosong.',{h:'opname'}),
  klik(B('Terapkan opname'),'Tekan <b>Terapkan opname</b>. Selisihnya tercatat di riwayat.',{jeda:200}),
  klik('#modal #cfyes','Tekan untuk menyetujui perubahannya.',{jika:()=>!!document.querySelector('#modal #cfyes')})]],
 ['promo','promos','Membuat voucher','Potongan persen atau rupiah',()=>[
  isi(C+'[name=code]','AGUSTUS','Buat kode yang mudah diingat.',{h:'promos'}),
  isi(C+'[name=name]','Promo Agustus','Beri nama promonya.'),
  isi(C+'[name=type]',e=>e.value,'Pilih potongan persen atau rupiah.'),
  isi(C+'[name=val]','10','Ketik besarnya potongan.'),
  klik(B('Simpan Promo'),'Tekan <b>Simpan Promo</b>. Kodenya langsung bisa dipakai di Kasir.',{ok:()=>S.promos.length>0})]]]],
['WhatsApp dan laporan',[
 ['wa','whatsapp','Mengirim pengingat','Pesannya sudah disusun aplikasi',()=>[
  lihat(jdl('Antrean'),'Aplikasi menyusun siapa yang perlu dihubungi: member baru, hampir habis, dan baru habis.',{h:'whatsapp'}),
  pura('.content [data-a=wanext]','Tekan <b>Kirim berikutnya</b>.','Latihan: di aplikasi asli, WhatsApp terbuka dan pesannya sudah terisi. Tinggal tekan kirim.'),
  lihat('.content [data-a=qskip]','Tekan <b>Lewati</b> kalau orangnya tidak perlu dikirimi.')]],
 ['siaran','whatsapp','Mengirim ke banyak orang','Pengumuman libur atau promo',()=>[
  isi('.content [data-ch=wag]',e=>e.value,'Pilih kelompok penerimanya.',{h:'whatsapp'}),
  lihat('#tplbody','Tulis atau ubah pesannya di sini. {nama} diganti sendiri dengan nama member.'),
  pura('.content [data-a=wbstart]','Tekan untuk mengirim satu per satu.','Latihan: di aplikasi asli, WhatsApp terbuka untuk member pertama.')]],
 ['laporan','reports','Membaca laporan','Penjualan, keuntungan, dan barang laku',()=>[
  lihat('.lapo .card','Penjualan tujuh hari terakhir. Batang hijau adalah hari ini.',{h:'reports'}),
  lihat(kotak('Paling laku'),'Barang dan paket yang paling banyak menghasilkan.'),
  lihat(jdl('Total'),'Total hari ini, minggu ini, bulan ini, dan tahun ini, lengkap dengan keuntungannya.')]],
 ['excel','transactions','Mengunduh ke Excel','Untuk pembukuan',()=>[
  isi('.content [data-ch=xm]',e=>e.value,'Pilih waktunya.',{h:'transactions'}),
  pura('.content [data-a=xexport]','Tekan <b>Unduh Excel</b>.','Latihan: di aplikasi asli, berkas Excel tersimpan.')]]]],
['Tim',[
 ['akun','users','Membuat akun kasir','Setiap orang punya akun sendiri',()=>[
  isi(C+'[name=name]','Siti Rahayu','Ketik nama lengkapnya.',{h:'users'}),
  isi(C+'[name=username]','siti','Buat username pendek tanpa spasi.'),
  isi(C+'[name=password]','latihan123','Buat password, paling sedikit 6 karakter.'),
  isi(C+'[name=role]',()=>'kasir','Pilih <b>Kasir</b>.',{ok:e=>e.value==='kasir'}),
  klik(B('Tambah User'),'Tekan <b>Tambah User</b>.',{ok:()=>S.users.length>LAT.nu,jeda:250})],()=>{LAT.nu=S.users.length}],
 ['hak','permissions','Mengatur hak akses','Contoh: kasir boleh memberi diskon',()=>[
  isi('.content select',()=>'kasir','Pilih role yang ingin diatur.',{h:'permissions',ok:e=>e.value==='kasir'}),
  klik('[data-perm="pos.discount"]','Beri centang <b>Diskon manual di POS</b>. Langsung tersimpan.')],()=>{S.permRole='kasir';S.rolePerms.kasir.delete('pos.discount')}],
 ['trainer','trainers','Mendaftarkan trainer','Gaji pokok dan bagian per sesi',()=>[
  isi(C+'[name=name]','Dedi Kurnia','Ketik nama trainer.',{h:'trainers'}),
  isi(C+'[name=base]','1500000','Gaji pokok per bulan. Isi 0 kalau tidak ada.'),
  isi(C+'[name=pct]','30','Bagian trainer dari nilai sesi, dalam persen.'),
  klik(B('Tambah Trainer'),'Tekan <b>Tambah Trainer</b>.',{ok:()=>S.trainers.length>0})]],
 ['gaji','payroll','Menghitung gaji','Gaji pokok, sesi, bonus, dan potongan',()=>[
  klik('.content [data-a=payadj]','Tekan <b>Bonus/Potongan</b> untuk lembur atau kasbon.',{h:'payroll',ok:()=>!!document.querySelector('#modal form')}),
  lihat('#modal .modal','Isi jenis, jumlah, dan keterangannya di sini, lalu Simpan.'),
  klik('#modal [data-a=mclose]:not(.ov)','Tutup dulu.'),
  pura('.content [data-a=payprint]','Slip gaji bisa dicetak, disimpan sebagai PDF, atau dikirim ke WhatsApp. Coba tekan <b>Cetak</b>.','Latihan: di aplikasi asli, slip gaji dicetak.')],
  ()=>{S.trainers=[{id:uid(),name:'Dedi Kurnia',phone:'081200000077',base:1500000,pct:30,rate:0,on:1}]}]]],
['Pengaturan',[
 ['paket','packages','Membuat paket membership','Nama, lama, dan harga',()=>[
  isi(C+'[name=name]','Bulanan Pelajar','Ketik nama paketnya.',{h:'packages'}),
  isi(C+'[name=days]','30','Lamanya dalam hari. Satu bulan = 30.'),
  isi(C+'[name=price]','200000','Harganya, angka saja.'),
  klik(B('Tambah Paket'),'Tekan <b>Tambah Paket</b>.',{ok:()=>PKG.length>4})]],
 ['profil','gym','Mengisi profil gym','Tampil di struk dan kartu member',()=>[
  isi('[name=gym_name]','Gym Latihan','Ketik nama gym.',{h:'gym'}),
  isi('[name=gym_address]','Jl. Contoh No. 1','Ketik alamatnya.'),
  isi('[name=gym_phone]','081200000000','Ketik nomor teleponnya.'),
  klik(B('Simpan'),'Tekan <b>Simpan</b>.'),
  lihat(()=>{const e=document.getElementById('logofile');return e?e.closest('label'):null},'Logo gym dipasang dari sini.')]],
 ['tema','theme','Mengganti tema warna','Pilih warna dan mode layar',()=>[
  klik(()=>[...document.querySelectorAll('.tema:not(.on)')].find(tampak),'Tekan salah satu warna.',{h:'theme'}),
  lihat(kotak('Mode layar'),'Di sini Anda memilih tampilan gelap atau terang.')]],
 ['suara','suara','Mengatur suara check-in','Suara robot, sebut nama, atau rekaman',()=>[
  lihat('.content .natp','Pilih jenis suaranya di daftar ini.',{h:'suara'}),
  klik('.content [data-a=srcoba]','Tekan <b>Dengar</b> untuk mencobanya.')]],
 ['printer','system','Menyambungkan printer','Bluetooth, USB, atau printer Windows',()=>[
  klik('.content [data-a=prnpanel]','Tekan <b>Atur printer &amp; kertas</b>.',{h:'system',ok:()=>!!document.getElementById('prpanel')}),
  lihat('#modal .modal','Nyalakan printer, pilih namanya, lalu tekan <b>Cetak uji</b>. Pilih juga ukuran kertasnya.'),
  klik(B('Tutup','#modal'),'Tekan <b>Tutup</b>.')]],
 ['backup','backup','Membuat cadangan','Lakukan seminggu sekali',()=>[
  pura('.content [data-a=export]','Tekan <b>Unduh Backup</b>, lalu simpan berkasnya di Google Drive atau flashdisk.','Latihan: di aplikasi asli, berkas backup tersimpan.',{h:'backup'}),
  lihat('.content [data-a=import]','Untuk mengembalikan data, pilih berkasnya lalu tekan <b>Pulihkan</b>. Semua data di perangkat itu diganti.'),
  lihat('.content form[data-f=samcfg]','Punya lebih dari satu perangkat? Tempel <b>kode sambung</b> di sini supaya datanya sama.')]]]]];
const SEMUA=GRUP.flatMap(g=>g[1]),boleh=l=>allowed(l[1])&&(l[0]!=='batal'||can('pos.cancel'))&&(l[0]!=='ubah'||can('member.edit'))&&(l[0]!=='beku'||can('membership.freeze'))&&(l[0]!=='jualpaket'||can('member.extend'))&&(l[0]!=='produk'&&l[0]!=='stokmasuk'||can('product.manage'))&&(l[0]!=='paket'||can('package.manage'))&&(l[0]!=='trainer'||can('trainer.manage'))&&(l[0]!=='excel'||can('transaction.export'));

async function latih(id){const l=SEMUA.find(x=>x[0]===id);if(!l||!boleh(l))return;if(!await mulaiData(l[5]))return;renderView();
 jalan({judul:l[2],L:l[4](),batal:()=>{akhirData();go('panduan');toast('Latihan ditutup. Data gym tidak berubah.')},habis:()=>{setTimeout(()=>{akhirData();tulis(d=>{if(!d.sel.includes(id))d.sel.push(id)});go('panduan');selesai(l)},350)}})}
function selesai(l){const ada=SEMUA.filter(boleh),s=baca().d.sel,b=ada.slice(ada.indexOf(l)+1).concat(ada).find(x=>!s.includes(x[0]));
 modal(`<div class="tsl"><span class="tsc">${ico('check')}</span><h2>${b?'Latihan selesai':'Semua latihan selesai'}</h2><p class="mut">${esc(l[2])} sudah bisa. Data gym Anda tidak berubah.</p><p class="mut">${s.filter(x=>ada.some(a=>a[0]===x)).length} dari ${ada.length} latihan selesai</p>${l[1]==='impor'?`<button class="btn besar" data-a="impmulai">Masukkan member sekarang</button>`:''}${b?`<button class="btn${l[1]==='impor'?' ghost':''} besar" data-a="latih" data-v="${b[0]}">Lanjut: ${esc(b[2])}</button>`:''}<button class="btn ghost besar" data-a="mclose">${b?'Nanti saja':'Tutup'}</button></div>`)}

/* ---------- tur singkat ---------- */
const TUR=()=>[
 lihat('.fl','Member datang? Ketik namanya di sini, lalu tekan <b>Check-in</b>.',{h:'dashboard',jika:()=>can('attendance.checkin')}),
 lihat('.kir .seg','Di bawah ini ada member yang hampir habis masa aktifnya dan yang sudah datang hari ini.',{h:'dashboard',jika:()=>can('member.view')}),
 lihat('.uang','Uang yang masuk hari ini.',{h:'dashboard'}),
 lihat(NAV('pos'),'<b>Kasir</b> untuk menjual barang dan paket.',{h:'dashboard',jika:()=>allowed('pos')}),
 lihat(NAV('members'),'<b>Member</b> untuk mendaftarkan, mencari, dan memperpanjang.',{jika:()=>allowed('members')}),
 lihat(NAV('reports'),'<b>Laporan</b> untuk melihat penjualan dan keuntungan.',{jika:()=>allowed('reports')&&!!NAV('reports')()}),
 lihat(NAV('lain'),'<b>Lainnya</b> berisi semua menu lain: produk, shift, trainer, backup, dan pengaturan.',{jika:()=>!!NAV('lain')()}),
 lihat(()=>cari('.ikon [data-v=panduan],.side [data-v=panduan]'),SEMUA.some(boleh)?'Bingung? Buka <b>Panduan</b>. Semua fitur bisa dilatih langsung di sana, dengan data contoh.':'Tur ini bisa diulang kapan saja dari <b>Panduan</b>.',{siap:()=>{if(!lebarL())go('lain')}})];
const tur=()=>{modal('');tulis(d=>{d.tur=1});const L=TUR(),tm=()=>{go('panduan')};jalan({judul:'Tur aplikasi',tur:1,L,batal:()=>{if(S.page==='lain')go('dashboard')},habis:tm})};

/* ---------- langkah memulai (data sungguhan) ---------- */
/* hanya kalau SEMUA member masih data contoh; begitu ada member asli, langkah ini tidak pernah ditawarkan */
const contohAda=()=>S.members.length>5&&S.members.every(x=>NAMES.includes(x.name)&&/^GYM00\d\d$/.test(x.code));
const MULAI=[
 ['sandi','Ganti password admin','Supaya orang lain tidak bisa masuk','users',()=>!S.users.some(u=>u.role==='admin'&&u.def),()=>[klik('.content [data-a=pwuser]','Tekan <b>Password</b> pada akun admin.',{h:'users',ok:()=>!!document.querySelector('#modal form')}),isi('#modal input[type=password]',null,'Ketik password baru yang tidak mudah ditebak.',{ok:e=>e.value.length>=6}),klik(B('Simpan','#modal'),'Tekan <b>Simpan</b>.')]],
 ['pin','Pasang PIN pemulihan','Dipakai kalau admin lupa password','users',()=>!!S.settings.rec_ph,()=>[isi('form[data-f=recpin] [name=pin]',null,'Ketik PIN, paling sedikit 6 karakter. Catat di tempat aman.',{h:'users',ok:e=>e.value.length>=6}),klik(B('Simpan PIN'),'Tekan <b>Simpan PIN</b>.')]],
 ['profil','Isi nama dan logo gym','Tampil di struk dan kartu member','gym',()=>!!S.settings.gym_name&&S.settings.gym_name!=='PinaGym',()=>[isi('[name=gym_name]',null,'Ketik nama gym Anda.',{h:'gym'}),isi('[name=gym_address]',null,'Ketik alamatnya.'),isi('[name=gym_phone]',null,'Ketik nomor teleponnya.'),klik(B('Simpan'),'Tekan <b>Simpan</b>.'),lihat(()=>{const e=document.getElementById('logofile');return e?e.closest('label'):null},'Punya logo? Pasang dari sini. Boleh juga nanti.')]],
 ['kosong','Hapus data contoh','Member dan transaksi contoh dibersihkan','system',()=>!contohAda(),()=>[klik('.content [data-a=wipe]','Tekan tombol ini, lalu setujui. Member, transaksi, dan produk contoh akan dihapus. Akun dan paket tetap ada.',{h:'system',jeda:200})]],
 ['paket','Atur paket dan harganya','Sesuaikan dengan harga gym Anda','packages',()=>JSON.stringify(PKG.map(p=>[p.name,p.price]))!=='[["Harian",25000],["Bulanan",250000],["3 Bulan",650000],["Tahunan",2200000]]',()=>[klik('.content [data-a=editpkg]','Tekan <b>Ubah harga</b> pada paket yang harganya berbeda. Paket baru ditambah lewat formulir di atas.',{h:'packages',ok:()=>!!document.querySelector('#modal form')}),lihat('#modal .modal','Ganti harganya, lalu tekan Simpan. Setelah panduan ini ditutup, Anda bisa langsung mengisinya.')]],
 ['pindah','Pindahkan member lama','Boleh dilewati kalau gym baru mulai','impor',()=>S.members.some(x=>x.imp),()=>[lihat('.imtab','Member sedikit? Pakai <b>Isi form</b>. Kalau banyak, pilih <b>Dari berkas</b> dan isi templatenya.',{h:'impor',siap:()=>{Impor.tab('form');renderView()}}),lihat(()=>cari('#impm')&&cari('#impm').closest('label'),'Yang penting tanggal daftarnya benar, karena sisa hari dihitung dari sini.')]],
 ['produk','Masukkan produk','Kopi, minuman, dan perlengkapan','products',()=>S.products.some(p=>!DEFPROD.some(d=>d[0]===p.name)),()=>[isi(C+'[name=name]',null,'Ketik nama produk pertama.',{h:'products'}),isi(C+'[name=price]',null,'Harga jual, angka saja.'),isi(C+'[name=cost]',null,'Harga modal.'),isi(C+'[name=stock]',null,'Jumlah stok sekarang.'),klik(B('Tambah Produk'),'Tekan <b>Tambah Produk</b>. Ulangi untuk produk lainnya.')]],
 ['akun','Buat akun kasir','Setiap orang punya akun sendiri','users',()=>S.users.some(u=>u.role==='kasir'&&u.on&&!u.def),()=>[isi(C+'[name=name]',null,'Ketik nama kasirnya.',{h:'users'}),isi(C+'[name=username]',null,'Buat username pendek tanpa spasi.'),isi(C+'[name=password]',null,'Buat password, paling sedikit 6 karakter.',{ok:e=>e.value.length>=6}),isi(C+'[name=role]',null,'Pilih <b>Kasir</b>.'),klik(B('Tambah User'),'Tekan <b>Tambah User</b>.')]],
 ['printer','Sambungkan printer struk','Boleh dilewati kalau tidak memakai printer','system',()=>{try{return!!(JSON.parse(localStorage.getItem('pinagym.prn')||'{}')||{}).name}catch(e){return false}},()=>[klik('.content [data-a=prnpanel]','Tekan <b>Atur printer &amp; kertas</b>.',{h:'system',ok:()=>!!document.getElementById('prpanel')}),lihat('#modal .modal','Pilih printernya, lalu tekan <b>Cetak uji</b>.')]],
 ['sambung','Amankan data ke server','Boleh dilewati. Supaya data aman dan bisa dibuka di perangkat lain','backup',()=>{try{return SB.viaCode()}catch(e){return false}},()=>[lihat('.content form[data-f=samcfg]','Tempel kode sambung di sini, lalu tekan tombol sesuai keadaan perangkat ini. Kodenya didapat dari penjual aplikasi.',{h:'backup'})]]];
const beres=x=>x[4]()||baca().d.tandai.includes(x[0]),bolehMulai=()=>S.user&&S.user.role==='admin';
function kerjakan(id){const x=MULAI.find(y=>y[0]===id);if(!x)return;modal('');jalan({judul:x[1],nyata:1,L:x[5](),batal:()=>{},habis:()=>setTimeout(()=>{if(beres(x)&&!document.querySelector('#modal .modal')){go('panduan');toast(x[1]+': selesai.')}},700)})}

/* ---------- halaman Panduan ---------- */
MENU.push(['panduan','Panduan',null,'buku','Pengaturan']);
P.panduan=()=>{const{d}=baca(),ad=bolehMulai(),n=MULAI.filter(beres).length,bk=MULAI.find(x=>!beres(x)),ada=SEMUA.filter(boleh),sl=ada.filter(l=>d.sel.includes(l[0])).length;
 return`<div class="pnd"><button type="button" class="tawal" data-a="turmulai"><span><b>Tur aplikasi</b><small>Mengenal menu utama, kira-kira satu menit</small></span>${ico('next')}</button>
 ${ad?`<div class="card"><div class="jd"><h2>Langkah memulai</h2><span class="mut">${n} dari ${MULAI.length} selesai</span></div>${MULAI.map((x,i)=>{const ok=beres(x);return`<div class="lm${ok?' ok':''}${x===bk?' kini':''}"><span class="no">${ok?ico('check'):i+1}</span><span class="nm"><b>${x[1]}</b><small>${x[2]}</small></span>${ok?'':`<span class="pill"><button type="button" class="btn sm ghost" data-a="mltandai" data-v="${x[0]}">Lewati</button><button type="button" class="btn sm${x===bk?'':' ghost'}" data-a="mlkerja" data-v="${x[0]}">Kerjakan</button></span>`}</div>`}).join('')}</div>`:''}
 ${ada.length?`<div class="card"><div class="jd"><h2>Latihan langsung</h2><span class="mut">${sl} dari ${ada.length} selesai</span></div><p class="mut" style="margin:10px 0 0">Anda mencoba di halaman aslinya, dipandu langkah demi langkah. Semua memakai data contoh, jadi data gym tidak berubah.</p>
 ${GRUP.map(([g,L])=>[g,L.filter(boleh)]).filter(g=>g[1].length).map(([g,L])=>`<h3 class="lg">${g}</h3><div class="ltg">${L.map(l=>`<button type="button" class="br lt" data-a="latih" data-v="${l[0]}"><span class="nm"><b>${l[2]}</b><small>${l[3]}</small></span>${d.sel.includes(l[0])?`<span class="lok">${ico('check')}Selesai</span>`:'<span class="lco">Coba</span>'}</button>`).join('')}</div>`).join('')}</div>`:''}</div>`};
/* kartu kecil di Hari ini selama langkah memulai belum selesai */
{const _d=P.dashboard;P.dashboard=()=>{const h=_d();if(LAT.on||!bolehMulai()||baca().d.tutup)return h;const n=MULAI.filter(beres).length,bk=MULAI.find(x=>!beres(x));if(!bk)return h;
 return`<div class="lmk"><span class="nm"><b>Langkah memulai</b><small>${n} dari ${MULAI.length} selesai. Berikutnya: ${bk[1]}</small></span><button type="button" class="btn sm" data-a="go" data-v="panduan">Lanjutkan</button><button type="button" class="hb" data-a="mltutup" aria-label="Sembunyikan">×</button></div>`+h}}
{const _x=extraClick;extraClick=function(a,v){
 if(a==='turmulai'){tur();return true}
 if(a==='latih'){modal('');latih(v);return true}
 if(a==='mlkerja'){kerjakan(v);return true}
 if(a==='mltandai'){tulis(d=>{d.tandai.push(v)});renderView();return true}
 if(a==='mltutup'){tulis(d=>{d.tutup=1});renderView();toast('Bisa dibuka lagi di Lainnya, Panduan.');return true}
 if(a==='impmulai'){modal('');Impor.tab('form');go('impor');return true}
 if(a==='kabarnanti'){modal('');toast('Latihannya ada di Lainnya, Panduan.');return true}
 if(a==='turnanti'){tulis(d=>{d.tur=1});modal('');return true}
 if(a==='turpanduan'){tulis(d=>{d.tur=1});modal('');go('panduan');return true}
 return _x.apply(this,arguments)}}
/* kabar fitur baru sesudah update: sekali per akun, langsung ditawari latihannya. Akun yang belum berizin tidak melihatnya. */
const KABAR={id:'impor63',latihan:'pindah1',judul:'Pindahkan member lama',isi:'Member dari aplikasi sebelumnya bisa dimasukkan ke sini, lengkap dengan sisa harinya. Coba dulu dengan data contoh, kira-kira satu menit.'};
const perluKabar=()=>{const{d}=baca(),l=SEMUA.find(x=>x[0]===KABAR.latihan);return d.baru!==KABAR.id&&!!l&&boleh(l)&&!d.sel.includes(l[0])};
function kabar(){tulis(d=>{d.baru=KABAR.id});modal(`<div class="tsl"><span class="tsc">${ico('impor')}</span><h2>${KABAR.judul}</h2><p class="mut">${KABAR.isi}</p><button class="btn besar" data-a="latih" data-v="${KABAR.latihan}">Coba sekarang</button><button class="btn ghost besar" data-a="kabarnanti">Nanti saja</button></div>`)}
function sambut(){if(!S.user||LAT.on||R)return;const lama=baca().d.tur;if(lama&&!perluKabar())return;const sbk=document.activeElement;if(document.querySelector('#modal .modal,#ci')||cartCount()||sbk&&sbk.closest&&sbk.closest('.content')&&/^(INPUT|SELECT|TEXTAREA)$/.test(sbk.tagName)){setTimeout(sambut,3000);return}if(lama){kabar();return}const ad=bolehMulai();tulis(d=>{d.tur=1;d.baru=KABAR.id});
 modal(`<div class="tsl"><span class="tlg">${PGM()}</span><h2>Selamat datang, ${esc(String(S.user.name).split(' ')[0])}</h2><p class="mut">Baru pertama memakai PinaGym? Mari kenalan dulu, kira-kira satu menit.</p><button class="btn besar" data-a="turmulai">Mulai tur</button><button class="btn ghost besar" data-a="turpanduan">${ad?'Langsung ke langkah memulai':SEMUA.some(boleh)?'Lihat latihan':'Buka Panduan'}</button><button class="hps lewat" data-a="turnanti">Lewati</button></div>`)}
{const _al=afterLogin;afterLogin=function(){_al.apply(this,arguments);setTimeout(sambut,500)}}
/* setelah update halaman dimuat ulang dan sesi lama dilanjutkan tanpa login, jadi diperiksa juga di sini */
addEventListener('DOMContentLoaded',()=>setTimeout(sambut,2000));
return{latih,tur,sambut,kerjakan,SEMUA,MULAI,GRUP,berjalan:()=>R,boleh,baca}})();
