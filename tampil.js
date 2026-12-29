/* tampil.js: tampilan v45. Menu utama, halaman Hari ini, kartu member, kasir, menu Lainnya, dan tema warna.
   Hanya mengatur tampilan; aturan member, transaksi, check-in dan sinkron tetap di berkas lain. */
Object.assign(IC,{next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',adduser:'M10 12a4 4 0 100-8 4 4 0 000 8zM3 20c1-3.500 3.700-5 7-5 1.500 0 2.900.3 4 .9M18 14v6M15 17h6',idcard:'M3 6h18v12H3zM6 14c.4-1.500 1.400-2 2.500-2s2.100.5 2.500 2M8.500 11.500a1.300 1.300 0 100-2.600 1.300 1.300 0 000 2.600zM14 10h4M14 14h4',visit:'M5 6h14v14H5zM5 10h14M9 3.500v4M15 3.500v4M9 15l2 2 4-4',bottle:'M9 3h6v3l2 3v11a1 1 0 01-1 1H8a1 1 0 01-1-1V9l2-3zM7 13h10',clip:'M6 5h12v16H6zM9 3h6v4H9zM9 12l1 1 2-2M9 17l1 1 2-2M14.500 12h1M14.500 17h1',tag:'M4 4h8l8 8-8 8-8-8zM8.500 8.500h.01',cash:'M3 7h18v11H3zM12 15a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM6 10v.01M18 15v.01',lock:'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3M12 14.500v2',team:'M9 11.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2.500 20c.9-3.300 3.400-5 6.500-5s5.600 1.700 6.500 5M16 5a3.500 3.500 0 010 6.500M18 15.500c1.700.7 2.900 2.200 3.500 4.500',cloud:'M7 18a4 4 0 01-.5-8A6 6 0 0118 9.500a4.300 4.300 0 01-.5 8.500M12 20v-8M9 14.500l3-3 3 3',gymhome:'M4 20V9l8-5 8 5v11zM9 20v-6h6v6',palet:'M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2-.6-1.300.2-2.500 1.700-2.500H18a3 3 0 003-3C21 7 17 3 12 3zM7.500 11h.01M10 7h.01M14.500 7h.01M17.500 10.500h.01',bar:'M9 12h6M7 8v8M4.500 10v4M17 8v8M19.500 10v4',rows:'M4 6h16M4 12h16M4 18h16'});
MENU.find(x=>x[0]==='dashboard')[1]='Hari ini';MENU.find(x=>x[0]==='pos')[1]='Kasir';
MENU.push(['theme','Tema Warna','settings.manage','palet','Sistem'],['lain','Lainnya',null,'grid','Utama']);

/* ---------- menu utama (paling banyak 5) ---------- */
function mainTabs(){const all={dashboard:['dashboard','Hari ini','home'],pos:['pos','Kasir','cart'],members:['members','Member','user'],reports:['reports','Laporan','chart'],transactions:['transactions','Transaksi','receipt'],trainers:['trainers','Trainer','dumb'],tsessions:['tsessions','Sesi','cal'],checkin:['checkin','Check-in','scan']};
 const L=['dashboard','pos','members',can('report.view')?'reports':'transactions'].filter(allowed);
 for(const k of['checkin','trainers','tsessions'])if(L.length<4&&allowed(k))L.push(k);
 return[...L,'lain'].map(k=>all[k]||['lain','Lainnya','grid'])}

/* ---------- potongan bersama ---------- */
const BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const tglP=s=>{const[y,m,d]=s.split('-');return+d+' '+BLN[m-1]+(y!==T0.slice(0,4)&&Math.abs(new Date(s)-TODAY)>3e10?' '+y.slice(2):'')};
const sisaM=m=>{const d=daysLeft(m);return m.freeze?['Dibekukan','b-gray']:d<0?['Habis '+-d+' hari lalu','b-err']:d===0?['Habis hari ini','b-warn']:['Sisa '+d+' hari',d<=+S.settings.expiring_days?'b-warn':'b-ok']};
function lintasan(m){const pj=Math.max(1,+(PKG.find(p=>p.id===m.pkg)||{days:30}).days||30),d=daysLeft(m),st=iso(addD(new Date(m.end+'T00:00:00'),-pj)),mulai=st>T0?T0:st,tot=Math.max(1,Math.round((new Date(m.end)-new Date(mulai))/864e5)),pc=Math.max(0,Math.min(100,Math.round(100*(tot-d)/tot)));
 return`<span class="lt${d<0?' habis':''}"><span><small>Mulai</small><b>${tglP(mulai)}</b></span><span class="lj" aria-hidden="true"><i style="left:${pc}%">${ico('bar')}</i></span><span class="lr"><small>Berakhir</small><b>${tglP(m.end)}</b></span></span>`}
const bolehPos=()=>can('pos.access')&&can('member.extend');
const chips=(a,cur,L)=>`<div class="seg">${L.map(([v,l])=>`<button type="button" class="${cur===v?'on':''}" aria-pressed="${cur===v}" data-a="${a}" data-v="${v}">${l}</button>`).join('')}</div>`;
const judul=(a,b='')=>`<div class="jd"><h2>${a}</h2><span class="mut">${b}</span></div>`;

/* ---------- Hari ini ---------- */
const baris=(t,k)=>`<button type="button" class="br" data-a="go" data-v="${k}"><span>${t}</span>${ico('next')}</button>`;
const ciCari=()=>{const q=String(S.ciq||'').trim().toLowerCase();if(q.length<2)return'';const L=S.members.filter(m=>m.name.toLowerCase().includes(q)||m.code.toLowerCase().includes(q)).slice(0,6);
 return`<div class="card daf">${L.length?L.map(m=>{const s=sisaM(m);return`<button type="button" class="br" data-a="cinow" data-v="${esc(m.code)}"><b>${esc(m.name)}</b>${badge(s)}</button>`}).join(''):'<p class="mut">Tidak ada member dengan nama atau kode itu.</p>'}</div>`};
function kartuIngat(m){const s=sisaM(m),d=daysLeft(m);return`<div class="card tk"><div class="r1"><b>${esc(m.name)}</b>${badge(s)}</div>${lintasan(m)}<div class="r2"><span class="mut">Paket ${esc(pkgName(m.pkg))}</span><span class="pill">${canWa()&&m.phone?`<button class="btn sm ghost" data-a="wasend" data-v="${m.id}" data-t="${esc((d<0?tplBy('Membership Habis'):tplBy('Pengingat Expired')).id)}">Kirim WA</button>`:''}${bolehPos()?`<button class="btn sm" data-a="cipos" data-x="1" data-v="${m.id}">Perpanjang</button>`:''}</span></div></div>`}
const perluIngat=()=>S.members.filter(m=>!m.freeze&&!isDaily(m.pkg)&&daysLeft(m)<=+S.settings.expiring_days&&daysLeft(m)>=-14).sort((a,b)=>a.end<b.end?-1:1);
{const _lama=P.dashboard;P.dashboard=()=>{if(S.user.role==='trainer'||!can('member.view')&&!can('pos.access'))return _lama();
 const adm=can('report.view'),tx=S.tx.filter(t=>t.date===T0&&!t.voided&&(adm||t.by===S.user.id)),sm=f=>tx.filter(f).reduce((a,t)=>a+t.total,0),cash=sm(t=>t.method==='cash'),non=sm(t=>t.method!=='cash');
 const ing=can('member.view')?perluIngat():[],dt=can('attendance.view')?S.checkins.filter(c=>c.date===T0).sort((a,b)=>a.time<b.time?1:-1):[],lh=S.lihat||(ing.length?'ingat':'datang'),nq=canWa()?queue().length:0;
 const tipis=can('product.view')?S.products.filter(p=>p.stock<=(p.min==null?10:p.min)):[];
 const ci=can('attendance.checkin')?`<form class="fl" data-f="checkin"><input name="code" id="ciq" placeholder="Nama atau kode" aria-label="Nama atau kode member" autocomplete="off" value="${esc(S.ciq||'')}" required><button type="button" class="hb" data-a="scanpanel" aria-label="Atur scanner dan kamera">${ico('scan')}</button><button class="btn">Check-in</button></form><div id="cires">${ciCari()}</div>`:'';
 const uang=`<div class="card uang"><div class="r1"><span class="mut">${adm?'Uang masuk hari ini':'Penjualan saya hari ini'}</span><span class="mut">${tx.length} transaksi</span></div><p class="gede">${rp(cash+non)}</p><div class="kv"><span>Tunai</span><b>${rp(cash)}</b></div><div class="kv"><span>Non-tunai / QRIS</span><b>${rp(non)}</b></div>${can('shift.own')?`<div class="kv"><span>Shift saya</span><b>${shiftOpen()?'Terbuka sejak '+esc(curShift().time):'<button class="btn sm" data-a="go" data-v="shifts">Buka shift</button>'}</b></div>`:''}</div>`;
 const info=[S.users.some(u=>u.def&&u.on)&&can('user.manage')?baris('Ada akun yang masih memakai password awal','users'):'',nq?baris(nq+' pesan WhatsApp menunggu dikirim','whatsapp'):'',tipis.length?baris('Stok menipis: '+tipis.slice(0,3).map(p=>`${esc(p.name)} (${p.stock})`).join(', ')+(tipis.length>3?' dan '+(tipis.length-3)+' lagi':''),'products'):''].join('');
 const dft=lh==='ingat'?judul('Perlu diingatkan',ing.length+' member')+(ing.length?`<div class="tks">${ing.slice(0,30).map(kartuIngat).join('')}</div>`:'<div class="card"><p class="mut">Tidak ada membership yang hampir habis.</p></div>')
  :judul('Sudah datang',new Set(dt.map(c=>c.m)).size+' orang')+`<div class="card daf">${dt.length?dt.slice(0,40).map(c=>{const m=M(c.m);return`<div class="br"><span class="jm">${esc(c.time)}</span><b>${esc(m.name)}</b>${m.end?badge(sisaM(m)):''}</div>`}).join(''):'<p class="mut">Belum ada yang check-in hari ini.</p>'}</div>`;
 const pil=[...(can('member.view')?[['ingat','Perlu diingatkan']]:[]),...(can('attendance.view')?[['datang','Sudah datang']]:[])];
 return`${ci}<div class="dua"><div>${pil.length?chips('lihat',lh,pil)+dft:''}</div><div>${uang}${info?`<div class="card daf cek">${info}</div>`:''}</div></div>`}}

/* statistik dan grafik yang dulu di Dashboard sekarang di Laporan */
{const _r=P.reports;P.reports=()=>{const soon=iso(addD(TODAY,+S.settings.expiring_days)),d=days7(),lb=d.map(x=>x.slice(8)+'/'+x.slice(5,7));
 return _r()+`<div class="grid2"><div class="card"><h2>Pendapatan 7 hari</h2>${bars(lb,d.map(x=>sumTx(t=>t.date===x)),1)}</div><div class="card"><h2>Pengunjung 7 hari</h2>${bars(lb,d.map(x=>new Set(S.checkins.filter(c=>c.date===x).map(c=>c.m)).size))}</div></div>
 <div class="grid">${stat('Total member',S.members.length)}${stat('Aktif',S.members.filter(m=>!m.freeze&&m.end>=T0).length,'','ok')}${stat('Hampir habis',S.members.filter(m=>!m.freeze&&m.end>=T0&&m.end<=soon).length,'dalam '+S.settings.expiring_days+' hari','warn')}${stat('Habis',S.members.filter(m=>m.end<T0).length,'','err')}${stat('Member baru',S.members.filter(m=>m.joined>=iso(addD(TODAY,-7))).length,'7 hari terakhir','info')}</div>`}}

/* ---------- Member ---------- */
const mRingkas=()=>{try{return localStorage.getItem('pinagym.mringkas')==='1'}catch(e){return false}};
{const _m=P.members;P.members=()=>{const ty=S.mtype||'monthly',n=x=>S.members.filter(m=>x==='all'||(x==='daily')===isDaily(m.pkg)).length;
 if(ty==='daily')return _m();
 const del=can('member.delete'),pilih=del&&S.mpilih,rk=mRingkas(),L=memList(),lim=LIM('members'),V=L.slice(0,lim);
 const item=m=>{const ck=pilih?`<input type="checkbox" data-sel="members" data-id="${esc(m.id)}" aria-label="Pilih ${esc(m.name)}"${S.sel.members.has(m.id)?' checked':''}>`:'';
  const isi=rk?`<button type="button" class="br" data-a="mdet" data-v="${m.id}"><span class="nm"><b>${esc(m.name)}</b><small class="mut">${esc(m.code)}, paket ${esc(pkgName(m.pkg))}</small></span>${badge(sisaM(m))}</button>`
   :`<button type="button" class="card tk" data-a="mdet" data-v="${m.id}"><span class="r1"><b>${esc(m.name)}</b><small class="mut">${esc(m.code)}</small></span>${lintasan(m)}<span class="r2"><span class="mut">Paket ${esc(pkgName(m.pkg))}</span>${badge(sisaM(m))}</span></button>`;
  return pilih?`<div class="pl">${ck}${isi}</div>`:isi};
 return`<div class="fl"><input id="q" type="search" placeholder="Cari nama atau kode" aria-label="Cari member" autocomplete="off" value="${esc(S.q)}">${can('member.create')?`<button class="btn" data-a="go" data-v="register">${ico('plus')}Daftar</button>`:''}</div>
 ${chips('mtype',ty,[['monthly','Bulanan ('+n('monthly')+')'],['daily','Harian ('+n('daily')+')'],['all','Semua ('+n('all')+')']])}
 ${chips('mfil',S.filter||'',[['','Semua status'],['Aktif','Aktif'],['Akan Expired','Hampir habis'],['Expired','Habis'],['Freeze','Dibekukan']])}
 <div class="jd"><h2>${L.length} member</h2><span class="pill"><button class="btn sm ghost" data-a="mringkas">${rk?'Tampilan kartu':'Tampilan ringkas'}</button>${allowed('cards')?'<button class="btn sm ghost" data-a="go" data-v="cards">Cetak kartu</button>':''}${del?`<button class="btn sm ghost" data-a="mpilih">${pilih?'Selesai memilih':'Pilih'}</button>`:''}</span></div>
 <div id="mlist">${pilih?selBar('members',L.map(m=>m.id),true):''}${V.length?`<div class="${rk?'card daf':'tks'}">${V.map(item).join('')}</div>`:'<div class="card"><p class="mut">Tidak ada member yang cocok.</p></div>'}${V.length<L.length?`<p class="tgh"><button class="btn ghost" data-a="limmore" data-v="members">Tampilkan lebih banyak (${L.length-V.length} lagi)</button></p>`:''}</div>`}}
function detailM(id){const m=S.members.find(x=>x.id===id);if(!m||!can('member.view'))return;S.mdet=id;const d=daysLeft(m),tr=m.tid&&S.trainers.find(t=>t.id===m.tid),kv=(a,b)=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`,akhir=S.checkins.filter(c=>c.m===m.id).sort((a,b)=>(a.date+a.time)<(b.date+b.time)?1:-1)[0];
 const B=[can('member.view')&&['mcard','Lihat kartu'],canCW()&&m.phone&&['mwacard','Kirim kartu'],canWa()&&m.phone&&['wasend','Kirim WA',(d<0?tplBy('Membership Habis'):tplBy('Pengingat Expired')).id],can('member.edit')&&['editmember','Ubah data'],can('membership.freeze')&&['freeze',m.freeze?'Aktifkan lagi':'Bekukan']].filter(Boolean);
 modal(`<div class="mdet"><div class="r1"><div><h2>${esc(m.name)}</h2><span class="mut">${esc(m.code)}, paket ${esc(pkgName(m.pkg))}</span></div><button class="hb" data-a="mclose" aria-label="Tutup">×</button></div>
 <div class="sisa ${sisaM(m)[1]}"><b>${m.freeze?'–':Math.abs(d)}</b><span>${m.freeze?'membership dibekukan':d<0?'hari sudah lewat':d===0?'habis hari ini':'hari tersisa'}</span></div>${lintasan(m)}
 ${bolehPos()?`<button class="btn besar" data-a="cipos" data-x="1" data-v="${m.id}">Perpanjang</button>`:''}
 <div class="kvs">${can('member.contact')?kv('No. HP',esc(m.phone||'-'))+(m.addr?kv('Alamat',esc(m.addr)):''):''}${tr?kv('Trainer',esc(tr.name)):''}${kv('Terdaftar',m.joined?tglP(m.joined):'-')}${can('attendance.view')?kv('Terakhir datang',akhir?tglP(akhir.date)+', '+esc(akhir.time):'Belum pernah'):''}</div>
 <div class="aksi">${B.map(b=>`<button class="btn ghost" data-a="${b[0]}" data-v="${m.id}"${b[2]?` data-t="${esc(b[2])}"`:''}>${b[1]}</button>`).join('')}</div>
 ${can('member.delete')?`<p class="tgh"><button class="hps" data-a="delmember" data-v="${m.id}">Hapus member</button></p>`:''}</div>`)}

/* ---------- Kasir ---------- */
P.pos=()=>{const n=cartCount(),tab=S.ptab||'all',pm=S.pmem&&S.members.find(x=>x.id===S.pmem);
 return`<div class="fl"><input id="pfq" type="search" placeholder="Cari atau scan barang" aria-label="Cari atau scan barang" value="${esc(S.pf||'')}" autocomplete="off"><button type="button" class="hb" data-a="scanpanel" aria-label="Atur scanner dan kamera">${ico('scan')}</button></div>
 ${shiftOpen()?'':`<div class="note warn"><span>Shift belum dibuka. Buka shift dulu sebelum menerima pembayaran.</span>${allowed('shifts')?'<button class="btn sm ghost" data-a="go" data-v="shifts">Buka shift</button>':''}</div>`}
 ${pm?`<div class="note"><span>Pelanggan: <b>${esc(pm.name)}</b> ${esc(pm.code)}</span><button class="btn sm ghost" data-a="pmclear">Lepas</button></div>`:''}
 ${chips('ptab',tab,[['all','Semua'],['prod','Produk'],['pkg','Paket']])}
 <div id="ptiles" class="tiles">${posTiles()}</div><div class="padgap"></div>
 <div class="paybar${n?'':' kosong'}"><div><small>${n?n+' barang':'Keranjang kosong'}</small><b id="posTotal">${rp(posTotal())}</b></div><button class="btn" data-a="cartopen"${n?'':' disabled'}>Lihat pesanan</button></div>`};

/* ---------- Lainnya: grid ikon, hanya menu yang diizinkan ---------- */
const LAIN=[['Member',[['register','Daftar baru','adduser'],['extend','Perpanjang','refresh'],['checkin','Check-in','scan'],['visits','Kunjungan','visit'],['packages','Paket','box'],['cards','Cetak kartu','idcard'],['members','Member','user'],['whatsapp','WhatsApp','chat']]],
 ['Penjualan',[['pos','Kasir','cart'],['products','Produk','bottle'],['opname','Hitung stok','clip'],['promos','Promo','tag'],['transactions','Transaksi','receipt'],['reprint','Cetak ulang','print'],['shifts','Shift kasir','clock'],['reports','Laporan','chart']]],
 ['Tim',[['trainers','Trainer','bar'],['tsessions','Sesi trainer','cal'],['payroll','Gaji','cash'],['users','Pengguna','team'],['permissions','Hak akses','lock']]],
 ['Pengaturan',[['gym','Profil gym','gymhome'],['theme','Tema warna','palet'],['system','Sistem','cog'],['backup','Backup','cloud'],['activity','Aktivitas','list'],['security','Uji akses','shield']]]];
const menuGrup=()=>{const ada=new Set(LAIN.flatMap(g=>g[1].map(x=>x[0]))),sisa=MENU.filter(m=>!ada.has(m[0])&&!['dashboard','lain'].includes(m[0])).map(m=>[m[0],m[1],m[3]]);return[...LAIN,['Menu lain',sisa]]};
/* laptop, EXE, dan jendela lebar: daftar menu di samping. Android dan layar sempit: menu bawah + grid ikon */
const lebarL=()=>!document.documentElement.classList.contains('droid')&&matchMedia('(min-width:640px)').matches;
/* layar diputar atau jendela diubah lebarnya: tata letak menu disesuaikan saat itu juga */
try{matchMedia('(min-width:640px)').addEventListener('change',()=>{if(S.user&&!document.querySelector('#modal .modal'))render()})}catch(e){}
function sisiMenu(k){const b=x=>`<button class="nv${x[0]===k?' on':''}" data-a="go" data-v="${x[0]}"${x[0]===k?' aria-current="page"':''}>${ico(x[2])}<span>${esc(x[1])}</span></button>`,ut=mainTabs().filter(t=>t[0]!=='lain');
 return`<aside class="side"><div class="sbr">${LG()?`<span class="lgt"><img src="${LG()}" alt=""></span>`:`<span class="lgt tnd">${PGM()}</span>`}<b>${esc(S.settings.gym_name)}</b></div><nav aria-label="Menu">${ut.map(b).join('')}${menuGrup().map(([j,L])=>[j,L.filter(x=>allowed(x[0])&&!ut.some(u=>u[0]===x[0]))]).filter(g=>g[1].length).map(([j,L])=>`<div class="grp">${j}</div>${L.map(b).join('')}`).join('')}<p class="mut vr">PinaGym ${APPV}</p></nav></aside>`}
P.lain=()=>{const tb=mainTabs().map(t=>t[0]);
 return`<div class="fl akun"><div><b>${esc(S.user.name)}</b><small class="mut">${ROLES[S.user.role]}, PinaGym ${APPV}</small></div><button class="btn ghost" data-a="logout">Keluar</button></div><div class="grup">`+
 menuGrup().map(([j,L])=>[j,L.filter(x=>allowed(x[0])&&!tb.includes(x[0]))]).filter(g=>g[1].length).map(([j,L])=>`<section>${judul(j)}<div class="card ikon">${L.map(x=>`<button type="button" data-a="go" data-v="${x[0]}"><i>${ico(x[2])}</i><span>${esc(x[1])}</span></button>`).join('')}</div></section>`).join('')+'</div>'};

/* ---------- Tema warna ---------- */
P.theme=()=>{const h=themeHex(),bebas=!Object.values(PRESET).some(p=>p[1]===h);
 return`<div class="card"><h2>Pilih tema</h2><p class="mut">Berlaku untuk semua perangkat gym ini setelah tersinkron. Warna tulisan menyesuaikan sendiri supaya tetap terbaca.</p>${['Sesuai logo','Solid','Kalem'].map(g=>`<h3 class="gt">${g}</h3><div class="temas">${Object.entries(PRESET).filter(x=>x[1][2]===g).map(([k,[n,c]])=>{const on=h===c,p=hex2(c);return`<button type="button" class="tema${on?' on':''}" data-a="theme" data-v="${k}" aria-pressed="${on}"><span class="cth ${k}" style="background:${toHex(mixc(p,[255,255,255],.95))}"><i style="background:${c}"></i><em></em><u style="background:${c}"></u></span><b>${n}</b></button>`}).join('')}</div>`).join('')}
 <label class="bebas"><span><b>Warna bebas</b><small class="mut">${bebas?'Sedang dipakai':'Pilih warna sendiri'}, <code id="tcode">${h}</code></small></span><input type="color" id="tcol" value="${h}"></label></div>
 <div class="card"><h2>Mode layar</h2><p class="mut">Hanya untuk perangkat ini.</p>${chips('tmode',getMode(),[['light','Terang'],['dark','Gelap'],['auto','Ikut perangkat']])}</div>`};

/* ---------- aksi ---------- */
{const _ec=extraClick;extraClick=function(a,v,el,e){
 if(a==='lihat'){S.lihat=v;renderView();return true}
 if(a==='cinow'){S.ciq='';doScan(v,'manual');renderView();return true}
 if(a==='mfil'){S.filter=v;S.lim={...S.lim,members:0};renderView();return true}
 if(a==='mringkas'){try{localStorage.setItem('pinagym.mringkas',mRingkas()?'0':'1')}catch(x){}renderView();return true}
 if(a==='mpilih'){S.mpilih=!S.mpilih;S.sel.members.clear();renderView();return true}
 if(a==='mdet'){detailM(v);return true}
 if(a==='freeze'&&document.querySelector('#modal .mdet'))setTimeout(()=>detailM(v),0);
 if(a==='cipos')modal('');
 return _ec.apply(this,arguments)}}
{const _es=extraSubmit;extraSubmit=function(k,d,f){
 if(k==='checkin'&&f.querySelector('#ciq')){const q=String(d.code||'').trim().toLowerCase(),L=S.members.filter(m=>m.code.toLowerCase()===q),N=L.length?L:S.members.filter(m=>m.name.toLowerCase().includes(q)||m.code.toLowerCase().includes(q));
  if(N.length===1){S.ciq='';_es.call(this,k,{...d,code:N[0].code},f);renderView();const i=document.getElementById('ciq');if(i)i.focus();return true}
  if(N.length>1){toast('Ada '+N.length+' member yang cocok. Pilih salah satu.');return true}}
 return _es.apply(this,arguments)}}
document.addEventListener('input',e=>{if(e.target.id==='ciq'){S.ciq=e.target.value;const b=document.getElementById('cires');if(b)b.innerHTML=ciCari()}});
