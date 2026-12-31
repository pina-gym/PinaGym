/* nativ.js: penghubung ke aplikasi Android (window.PinaGymAndroid) dan Windows (window.PinaDesktop).
   Di browser biasa berkas ini tidak mengubah apa pun. */
const NAT=window.PinaGymAndroid?'android':window.PinaDesktop?'windows':'';
const NatApp=(()=>{
 if(!NAT)return null;
 const A=window.PinaGymAndroid,D=window.PinaDesktop,ver=()=>{try{return String(NAT==='android'?A.version():D.version)}catch(e){return''}};
 const b64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
 const bytes64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};

 /* ---- Android: unduhan, bagikan, cetak halaman ---- */
 if(NAT==='android'){
  const klik=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){
   if(this.download&&/^blob:/.test(this.href)){const n=this.download;fetch(this.href).then(r=>r.blob()).then(async b=>A.saveB64(n,b.type||'application/octet-stream',await b64(b))).catch(e=>toast('Gagal menyimpan: '+(e.message||e)));return}
   return klik.apply(this,arguments)};
  window.pgSaved=(ok,m)=>toast(ok?'Tersimpan di '+m:m);
  const def=(k,v)=>{try{Object.defineProperty(navigator,k,{value:v,configurable:true})}catch(e){}};
  def('canShare',d=>!!(d&&d.files&&d.files.length===1));
  def('share',async d=>{const f=d.files&&d.files[0];if(f)A.shareB64(f.name,f.type||'application/octet-stream',await b64(f),String(d.text||''));else A.shareText(String(d.text||d.url||''))});
  window.print=()=>A.print(S.settings.gym_name||'PinaGym');
  window.pgPrinted=()=>dispatchEvent(new Event('afterprint'))}
 else window.pgDownloaded=(ok,p)=>toast(ok?'Tersimpan di '+p:'Berkas gagal disimpan.');

 /* ---- printer struk: Bluetooth yang sudah dipasangkan, port COM, dan printer Windows ---- */
 let tunggu=null;window.pgBt=(ok,m)=>{const t=tunggu;tunggu=null;if(t)ok?t.res():t.rej(new Error(m))};
 const btKirim=(addr,b)=>new Promise((res,rej)=>{if(tunggu)return rej(new Error('Printer masih mencetak. Tunggu sebentar.'));
  const tm=setTimeout(()=>{tunggu=null;rej(new Error('Printer tidak merespons.'))},45000);tunggu={res:()=>{clearTimeout(tm);res()},rej:e=>{clearTimeout(tm);rej(e)}};A.btPrint(addr,bytes64(b))});
 const hasil=async p=>{const r=await p;if(!r||!r.ok)throw new Error(r&&r.error||'printer tidak merespons')};
 const kirim={btk:id=>b=>btKirim(id,b),com:id=>b=>hasil(D.btSend(id,bytes64(b))),win:id=>b=>hasil(D.rawPrint(id,bytes64(b)))};
 const pilih=(t,id,nama)=>{Prn.pakai(t,nama,kirim[t](id));Prn.set({nid:id})};
 Prn.ext.re=async s=>{if(!kirim[s.type]||!s.nid)return false;Prn.pakai(s.type,s.name,kirim[s.type](s.nid));return true};
 let daftar=null;
 async function muat(){daftar={isi:[],pesan:''};
  if(NAT==='android'){let r;try{r=JSON.parse(A.btDevices())}catch(e){r={ok:false,err:String(e)}}
   if(r.ok){daftar.isi=r.list.map(x=>['btk',x.addr,x.name]);if(!r.list.length)daftar.pesan='Belum ada perangkat Bluetooth yang dipasangkan. Buka Setelan Bluetooth, pasangkan printer, lalu muat ulang.'}
   else daftar.pesan={nobt:'Perangkat ini tidak punya Bluetooth.',off:'Bluetooth belum menyala.',perm:'Izinkan akses "Perangkat di sekitar", lalu muat ulang.'}[r.err]||'Bluetooth: '+r.err}
  else{const[p,c]=await Promise.all([D.printers().catch(()=>[]),D.btPorts().catch(()=>({list:[]}))]);
   daftar.isi=[...p.map(x=>['win',x.name,x.label]),...(c.list||[]).map(x=>['com',x.port,x.label])];if(!daftar.isi.length)daftar.pesan='Belum ada printer yang terpasang di Windows.'}}
 window.pgBtPerm=async ok=>{if(!ok){toast('Izin Bluetooth ditolak.');return}await muat();if(document.getElementById('prpanel'))showPrinterPanel()};
 const SUMBER={btk:'Bluetooth',com:'Port COM / Bluetooth',win:'Printer Windows'};
 {const _sp=showPrinterPanel;showPrinterPanel=function(msg){_sp.apply(this,arguments);const p=document.getElementById('prpanel');if(!p)return;const b=p.querySelector('.pill');if(!b)return;
   if(!daftar){daftar={isi:[],pesan:'Memuat daftar printer…'};muat().then(()=>{if(document.getElementById('prpanel'))showPrinterPanel(msg)})}
   ['prnbt','prnusb','prnser',...(NAT==='windows'?['prnraw']:[])].forEach(a=>{const x=b.querySelector(`[data-a=${a}]`);if(x)x.remove()});const n=b.nextElementSibling;if(n&&n.matches('p.mut'))n.remove();
   const bd=p.querySelector('[data-ch=prnbaud]');if(bd)bd.closest('label').remove();if(!b.children.length)b.remove();
   const h=`<div id="natprn"><p style="margin:0 0 6px"><b>Pilih printer</b></p>${daftar.isi.map(([t,id,nm],i)=>`<button type="button" class="natp${Prn.st.ready&&Prn.get().nid===id?' on':''}" data-a="natprn" data-v="${i}"><b>${esc(nm)}</b><small>${SUMBER[t]}</small></button>`).join('')}${daftar.pesan?`<p class="mut" style="margin:4px 0">${esc(daftar.pesan)}</p>`:''}
    <p class="pill" style="flex-wrap:wrap;margin:8px 0"><button type="button" class="btn sm ghost" data-a="natre">Muat ulang daftar</button>${NAT==='android'?'<button type="button" class="btn sm ghost" data-a="natbt">Setelan Bluetooth</button>':''}</p></div>`;
   const st=[...p.querySelectorAll('p')].find(x=>/^Status:/.test(x.textContent));(st||p.firstElementChild).insertAdjacentHTML('afterend',h)}}

 /* ---- scanner serial di Windows ---- */
 const KS='pinagym.scport';let scst='';
 if(NAT==='windows'){window.pgScanner=e=>{if(e.type==='code'){doScan(e.code,'serial');return}const on=e.state==='connected';scst=e.state==='error'?e.error:'';if(on!==ser.on){ser.on=on;ser.name=e.port;uiRefresh()}else if(document.getElementById('scpanel'))showScanPanel()};
  serAuto=async()=>{const p=localStorage.getItem(KS);if(p&&!ser.on)D.scanStart(p)};
  serDisc=async()=>{localStorage.removeItem(KS);D.scanStop();ser={port:null,on:false,name:''};scst='';uiRefresh()};
  serConnect=async()=>{const r=await D.btPorts();const L=r.list||[];modal(`<h2 style="margin:0 0 8px">Pilih port scanner</h2>${L.length?L.map(x=>`<button type="button" class="natp" data-a="natscan" data-v="${esc(x.port)}"><b>${esc(x.label)}</b></button>`).join(''):'<p class="mut">Tidak ada port COM. Colokkan atau pasangkan scanner lebih dulu.</p>'}<p style="text-align:right;margin:8px 0 0"><button type="button" class="btn ghost" data-a="mclose">Tutup</button></p>`)};
  {const _sc=showScanPanel;showScanPanel=function(){_sc.apply(this,arguments);const b=document.querySelector('#scpanel [data-a=serconn]');if(b)b.disabled=false;const n=b&&b.closest('.card').querySelector('.mut');if(n)n.textContent=scst?'Belum tersambung: '+scst+' Dicoba lagi otomatis.':'Untuk scanner yang bukan mode keyboard.'}}}

 /* ---- pembaruan ---- */
 const lebih=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0);return false};
 const KU='pinagym.upd',ub=()=>{try{return JSON.parse(localStorage.getItem(KU)||'{}')}catch(e){return{}}},us=o=>{try{localStorage.setItem(KU,JSON.stringify({...ub(),...o}))}catch(e){}};
 let baru=null,jalan=false,persen=0,tahap='';
 /* info versi terbaru: berkas kecil di cabang "info" (tanpa batas pemakaian per alamat internet); cadangannya API GitHub */
 async function cari(){let best=null;
  const cocok=x=>x&&/^\d+\.\d+\.\d+$/.test(x.v)&&/^https:\/\/github\.com\/pina-gym\/PinaGym\/releases\/download\//.test(x.u)&&/^[0-9a-f]{64}$/.test(x.h);
  try{const r=await fetch('https://raw.githubusercontent.com/pina-gym/PinaGym/info/'+NAT+'.json?t='+Math.floor(Date.now()/3e5),{cache:'no-store'});if(r.ok){const x=await r.json();if(cocok(x))best=x}}catch(e){}
  if(!best){const pola=NAT==='android'?/^PinaGym-(\d+\.\d+\.\d+)\.apk$/:/^PinaGym-Setup-(\d+\.\d+\.\d+)\.exe$/,r=await fetch('https://api.github.com/repos/pina-gym/PinaGym/releases?per_page=30',{headers:{Accept:'application/vnd.github+json'},cache:'no-store'});if(!r.ok)throw new Error('kode '+r.status);
   (await r.json()).forEach(x=>!x.draft&&!x.prerelease&&x.assets.forEach(a=>{const m=pola.exec(a.name);if(m&&a.state!=='starter'&&(!best||lebih(m[1],best.v)))best={v:m[1],u:a.browser_download_url,mb:Math.max(1,Math.round(a.size/1048576)),h:String(a.digest||'').replace(/^sha256:/,'')}}))}
  us({t:Date.now()});baru=best&&lebih(best.v,ver())?best:null;return baru}
 const updKotak=()=>document.getElementById('updkotak');
 function tampilUpd(err){if(!baru)return;
  modal(`<div id="updkotak"><h2 style="margin:0 0 8px">${jalan?'Memperbarui PinaGym':'Versi baru tersedia'}</h2>${jalan?`<p>Versi ${esc(baru.v)}. <span id="updket">${esc(tahap)}</span></p><div class="updbar"><i id="updisi" style="width:${persen}%"></i></div><p class="mut">Data gym tidak berubah. Jangan tutup aplikasinya sampai selesai.</p>`
   :`<p>PinaGym <b>${esc(baru.v)}</b> sudah bisa dipasang. Yang terpasang sekarang ${esc(ver())}.</p>${err?`<div class="note" style="background:var(--err-bg);color:var(--err)">${esc(err)}</div>`:''}<p class="mut">Ukuran unduhan sekitar ${+baru.mb||1} MB. Data gym tetap ada. ${NAT==='windows'?'Aplikasi akan tertutup sebentar lalu terbuka lagi.':'Setelah terunduh, tekan Instal atau Update.'}</p>
   <div class="pill" style="justify-content:flex-end;flex-wrap:wrap">${err?`<button type="button" class="btn ghost" data-a="natunduh" data-v="${esc(baru.u)}">Unduh lewat browser</button>`:''}<button type="button" class="btn ghost" data-a="updnanti">Nanti</button><button type="button" class="btn" data-a="updpasang">${err?'Coba lagi':'Perbarui sekarang'}</button></div>`}</div>`)}
 function pasang(){if(!baru||jalan)return;jalan=true;persen=0;tahap='Mengunduh…';tampilUpd();
  KV.flush().then(()=>{if(NAT==='windows'){try{D.backup(KV.get(KEY)||'')}catch(e){}D.update(baru.u,baru.h)}else A.update(baru.u,baru.h)})}
 /* kabar dari aplikasi: unduh (persen), izin, pasang, gagal */
 window.pgUpd=(st,x)=>{
  if(st==='unduh'){persen=+x||0;tahap='Mengunduh… '+persen+'%';const a=document.getElementById('updisi'),b=document.getElementById('updket');if(a)a.style.width=persen+'%';if(b)b.textContent=tahap;return}
  if(st==='izin'){jalan=false;if(updKotak())modal('');toast('Izinkan PinaGym memasang aplikasi, lalu kembali ke sini. Pembaruan berlanjut sendiri.');return}
  if(st==='lanjut'){jalan=true;persen=0;tahap='Mengunduh…';if(baru)tampilUpd();return}
  if(st==='pasang'){tahap=NAT==='windows'?'Memasang. Aplikasi akan terbuka lagi sendiri…':'Terunduh. Tekan Instal atau Update di layar pemasangan.';persen=100;jalan=NAT==='windows';if(NAT==='windows')tampilUpd();else if(updKotak())modal('');return}
  if(st==='gagal'){jalan=false;tampilUpd(String(x||'Pembaruan gagal. Coba lagi.'))}};
 async function cekUpdate(){if(jalan){tampilUpd();return}try{(await cari())?tampilUpd():toast('PinaGym sudah versi terbaru ('+ver()+').')}catch(e){toast('Tidak bisa memeriksa pembaruan. Periksa internet.')}}
 /* pop-up otomatis: dicek saat dibuka lalu tiap 6 jam; tidak menyela pop-up lain atau pesanan yang sedang diisi; "Nanti" menunda 24 jam */
 const sibuk=()=>jalan||turSibuk()||!!document.querySelector('#modal .modal')||!!document.getElementById('ci')||(S.cart&&Object.keys(S.cart).length>0);
 async function otomatis(){if(!navigator.onLine||jalan)return;try{if(!baru||Date.now()-(ub().t||0)>6*36e5)await cari()}catch(e){return}
  if(baru&&!(ub().v===baru.v&&Date.now()<(ub().s||0))&&!sibuk())tampilUpd()}
 addEventListener('DOMContentLoaded',()=>{setTimeout(otomatis,5000);setInterval(otomatis,60000*3)});
 {const _ps=P.system;P.system=()=>_ps()+`<div class="card"><h2>Aplikasi ${NAT==='android'?'Android':'Windows'}</h2><p>PinaGym ${esc(ver())} <span class="mut">(${APPV})</span></p><p class="mut">Data tersimpan di aplikasi ini dan terpisah dari versi browser. Untuk memakai data yang sama, sambungkan dengan kode sambung di menu Backup.</p><p class="pill" style="flex-wrap:wrap"><button class="btn" data-a="natcek">Periksa pembaruan</button>${NAT==='windows'?'<button class="btn ghost" data-a="natfolder">Buka folder salinan data</button>':''}</p></div>`}

 {const _ec=extraClick;extraClick=function(a,v,el){
  if(a==='natprn'){const x=daftar&&daftar.isi[+v];if(x){pilih(x[0],x[1],x[2]);toast('Printer dipilih: '+x[2]+'. Tekan Cetak uji untuk memastikan.');showPrinterPanel()}return true}
  if(a==='natre'){daftar=null;showPrinterPanel();return true}
  if(a==='natbt'){A.btSettings();return true}
  if(a==='natscan'){localStorage.setItem(KS,v);D.scanStart(v);showScanPanel();return true}
  if(a==='natcek'){cekUpdate();return true}
  if(a==='natunduh'){modal('');openWa(v);return true}
  if(a==='updpasang'){pasang();return true}
  if(a==='updnanti'){if(baru)us({v:baru.v,s:Date.now()+864e5});modal('');return true}
  if(a==='natfolder'){D.openDataFolder();return true}
  return _ec.apply(this,arguments)}}

 /* ---- warna bilah status Android, salinan harian Windows ---- */
 {const _rv=renderView;let lama='';renderView=function(){const r=_rv.apply(this,arguments);if(NAT==='android'){const m=document.querySelector('meta[name=theme-color]'),h=m&&m.content;if(h&&h!==lama){lama=h;A.bar(h)}}return r}}
 if(NAT==='windows'){const salin=()=>{try{const t=KV.get(KEY);if(t)D.backup(t)}catch(e){}};setTimeout(salin,8000);setInterval(salin,30*60000)}
 return{ver,cekUpdate,otomatis,muat}})();
