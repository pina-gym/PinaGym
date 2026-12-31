/* Kartu member: tampilan, cetak, PDF (dibuat langsung di browser, tanpa library), kirim ke WhatsApp. */
const Card=(()=>{
const W=856,H=540; // piksel; rasio kartu CR80 85,6 x 54 mm
const lat=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\x20-\x7e]/g,'?');
const xe=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const LOGO=()=>typeof S!=='undefined'&&S.settings&&S.settings.logo||'';
const BOX=()=>!!(S.settings&&S.settings.logo_box);
/* warna kartu mengikuti tema aplikasi: a,b latar (selalu gelap supaya tulisan putih terbaca), x aksen, m tulisan redup */
function warna(){const h=typeof themeHex==='function'?themeHex():'#465a6c';if(typeof temaPina==='function'&&temaPina())return{a:'#131417',b:'#2c3238',x:'#c3ea2b',m:'#a9b0b6'};
 const c=hex2(h),K=[10,13,19],W3=[255,255,255];let a=mixc(c,K,.8),b=mixc(c,K,.55);for(let i=0;i<12&&kontras(b,W3)<8;i++)b=mixc(b,K,.12);
 let x=c;for(let i=0;i<24&&kontras(x,b)<4.6;i++)x=mixc(x,W3,.12);let m=mixc(W3,b,.42);for(let i=0;i<12&&kontras(m,b)<4.6;i++)m=mixc(m,W3,.12);
 return{a:toHex(a),b:toHex(b),x:toHex(x),m:toHex(m)}}
const rg=h=>hex2(h).map(v=>(v/255).toFixed(3)).join(' ');
/* logo JPEG untuk PDF, latarnya disamakan dengan warna kartu; disiapkan lebih dulu karena memuat gambar tidak seketika */
let LP={k:'',d:''};
function siapkan(){const u=LOGO();if(!u||BOX())return;const a=warna().a,k=a+u.length+u.slice(-40);if(LP.k===k)return;LP={k,d:''};
 const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.fillStyle=a;g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0);if(LP.k===k)LP.d=c.toDataURL('image/jpeg',.92)}catch(e){}};im.src=u}
const LOGOP=()=>{const s=S.settings;return BOX()?(s.logo_j||s.logo):(LP.d||s.logo_c||s.logo_j||s.logo)}; // versi JPEG untuk PDF
function jpg(u){try{const b=atob(String(u).split(',')[1]||'');let i=2,w=0,h=0,c=3;while(i<b.length){if(b.charCodeAt(i)!==255){i++;continue}const mk=b.charCodeAt(i+1);if(mk>=0xc0&&mk<=0xc2){h=b.charCodeAt(i+5)*256+b.charCodeAt(i+6);w=b.charCodeAt(i+7)*256+b.charCodeAt(i+8);c=b.charCodeAt(i+9);break}i+=2+b.charCodeAt(i+2)*256+b.charCodeAt(i+3)}return w&&h?{bin:b,w,h,c}:null}catch(e){return null}}
const LB={x:W-56-132,y:34,s:132}; // kotak putih logo di kartu
/* lebar huruf Helvetica/Arial (per 1000) supaya teks panjang bisa diukur sama persis di layar dan PDF */
const LBR={b:[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584],r:[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584]};
const lebar=(t,z,k)=>[...lat(t)].reduce((a,c)=>a+(LBR[k][c.charCodeAt(0)-32]||600),0)*z/1000;
const potong=(t,z,k,mx)=>{if(lebar(t,z,k)<=mx)return t;let a=[...t];while(a.length&&lebar(a.join('')+'...',z,k)>mx)a.pop();return a.join('').trimEnd()+'...'};
/* satu baris dikecilkan dari z1 sampai z2; kalau tetap tidak muat dan boleh dua baris, dipecah di spasi yang paling seimbang */
function muat(t,mx,k,z1,z2,d1,d2){t=String(t==null?'':t).trim().replace(/\s+/g,' ');
 for(let z=z1;z>=z2;z--)if(lebar(t,z,k)<=mx)return{z,b:[t]};
 if(!d1)return{z:z2,b:[potong(t,z2,k,mx)]};
 const w=t.split(' ');let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),l=Math.max(lebar(a,1,k),lebar(b,1,k));if(!best||l<best.l)best={l,b:[a,b]}}
 if(!best)return{z:d2,b:[potong(t,d2,k,mx)]};
 const z=Math.max(d2,Math.min(d1,Math.floor(mx/best.l)));if(best.l*z<=mx)return{z,b:best.b};
 let a='',i=0;while(i<w.length&&lebar(a?a+' '+w[i]:w[i],z,k)<=mx){a=a?a+' '+w[i]:w[i];i++}
 return a?{z,b:[a,potong(w.slice(i).join(' '),z,k,mx)]}:{z,b:[potong(t,z,k,mx)]}}
/* posisi semua teks yang panjangnya bisa berubah: [x,y,ukuran,tebal,isi] */
function tata(m,o,qx){
 const g=muat(o.gym,(LOGO()?LB.x-20:W-56)-56,'b',46,36,40,24),n=muat(m.name,qx-28-56,'b',44,34,38,24),p=muat(o.pkg,230,'r',30,19),e=muat(o.end,qx-28-300,'r',30,19);
 const g2=g.b.length>1,gy=g2?[44+g.z*.8,44+g.z*1.92]:[92],n2=n.b.length>1,ny=n2?[266-n.z*1.12,266]:[268];
 return{gym:g.b.map((t,i)=>[56,Math.round(gy[i]),g.z,t]),sub:g2?Math.round(gy[1]+38):132,nama:n.b.map((t,i)=>[56,Math.round(ny[i]),n.z,t]),pkg:[56,432,p.z,p.b[0]],end:[300,432,e.z,e.b[0]]}}
function svg(m,o){ // o: {gym,pkg,end,status}
 const q=QR.matrix(m.code,'M'),n=q.length,cell=Math.floor(250/(n+2)),qs=cell*(n+2),qx=W-qs-56,qy=H-qs-56;
 let mods='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q[r][c])mods+=`M${qx+(c+1)*cell} ${qy+(r+1)*cell}h${cell}v${cell}h-${cell}z`;
 const C=warna(),tt=tata(m,o,qx),tx=(a,b)=>`<text x="${a[0]}" y="${a[1]}" font-family="Arial,Helvetica,sans-serif" font-size="${a[2]}"${b?' font-weight="700"':''} fill="#fff">${xe(a[3])}</text>`;
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="mcard" role="img" aria-label="Kartu member ${xe(m.name)}">
<defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.a}"/><stop offset="1" stop-color="${C.b}"/></linearGradient></defs>
<rect width="${W}" height="${H}" rx="34" fill="url(#cg)"/><rect x="0" y="0" width="14" height="${H}" fill="${C.x}"/>
${tt.gym.map(a=>tx(a,1)).join('')}
<text x="56" y="${tt.sub}" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="${C.m}" letter-spacing="3">KARTU MEMBER</text>
${tt.nama.map(a=>tx(a,1)).join('')}
<text x="56" y="${H-30}" font-family="Arial,Helvetica,sans-serif" font-size="17" fill="${C.m}">Powered by PinaPOS</text>
<text x="56" y="318" font-family="Courier New,monospace" font-size="38" font-weight="700" fill="${C.x}">${xe(m.code)}</text>
<text x="56" y="400" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="${C.m}">PAKET</text>${tx(tt.pkg)}
<text x="300" y="400" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="${C.m}">BERLAKU S/D</text>${tx(tt.end)}
<rect x="${qx}" y="${qy}" width="${qs}" height="${qs}" rx="12" fill="#fff"/><path d="${mods}" fill="${C.a}"/>${LOGO()?`${BOX()?`<rect x="${LB.x}" y="${LB.y}" width="${LB.s}" height="${LB.s}" rx="16" fill="#fff"/>`:''}<image href="${LOGO()}" x="${LB.x+8}" y="${LB.y+8}" width="${LB.s-16}" height="${LB.s-16}" preserveAspectRatio="xMidYMid meet"/>`:''}</svg>`}

/* isi halaman kartu (satuan poin, titik asal kiri-bawah kartu 85,6 x 54 mm) */
const PK=72/25.4,CPW=85.6*PK,CPH=54*PK;
function pcontent(m,o){
 const pw=CPW,ph=CPH,s=pw/W;
 const X=x=>(x*s).toFixed(2),Y=y=>((H-y)*s).toFixed(2),L=v=>(v*s).toFixed(2);
 const q=QR.matrix(m.code,'M'),n=q.length,cell=Math.floor(250/(n+2)),qs=cell*(n+2),qx=W-qs-56,qy=H-qs-56;
 const C=warna();let c='';
 c+=`${rg(C.a)} rg 0 0 ${pw.toFixed(2)} ${ph.toFixed(2)} re f\n${rg(C.x)} rg 0 0 ${L(14)} ${ph.toFixed(2)} re f\n`;
 const T=(x,y,size,font,rgb,t)=>`BT /${font} ${(size*s).toFixed(2)} Tf ${rgb} rg ${X(x)} ${Y(y)} Td (${lat(t).replace(/[\\()]/g,'\\$&')}) Tj ET\n`;
 const tt=tata(m,o,qx),tx=(a,f)=>T(a[0],a[1],a[2],f,'1 1 1',a[3]);
 c+=tt.gym.map(a=>tx(a,'F2')).join('')+T(56,tt.sub,22,'F1',rg(C.m),'KARTU MEMBER')+tt.nama.map(a=>tx(a,'F2')).join('')+T(56,318,38,'F2',rg(C.x),m.code)
  +T(56,400,22,'F1',rg(C.m),'PAKET')+tx(tt.pkg,'F1')+T(56,H-30,17,'F1',rg(C.m),'Powered by PinaPOS')+T(300,400,22,'F1',rg(C.m),'BERLAKU S/D')+tx(tt.end,'F1');
 c+=`1 1 1 rg ${X(qx)} ${Y(qy+qs)} ${L(qs)} ${L(qs)} re f\n${rg(C.a)} rg\n`;
 for(let r=0;r<n;r++)for(let cc=0;cc<n;cc++)if(q[r][cc])c+=`${X(qx+(cc+1)*cell)} ${Y(qy+(r+2)*cell)} ${L(cell)} ${L(cell)} re f\n`;
 const lg=LOGO()?jpg(LOGOP()):null;
 if(lg){const bs=LB.s-16,f=Math.min(bs/lg.w,bs/lg.h),dw=lg.w*f,dh=lg.h*f,cx=LB.x+LB.s/2,cy=LB.y+LB.s/2;
  c+=`${BOX()?`1 1 1 rg ${X(LB.x)} ${Y(LB.y+LB.s)} ${L(LB.s)} ${L(LB.s)} re f\n`:''}q ${L(dw)} 0 0 ${L(dh)} ${X(cx-dw/2)} ${Y(cy+dh/2)} cm /Im0 Do Q\n`}
 return{c,lg}}
function mkpdf(objs){let out='%PDF-1.4\n',off=[];objs.forEach((b,i)=>{off.push(out.length);out+=`${i+1} 0 obj\n${b}\nendobj\n`});
 const xr=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${objs.length+1}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;
 const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return new Blob([u],{type:'application/pdf'})}
const imgObj=lg=>`<</Type/XObject/Subtype/Image/Width ${lg.w}/Height ${lg.h}/ColorSpace/${lg.c===1?'DeviceGray':'DeviceRGB'}/BitsPerComponent 8/Filter/DCTDecode/Length ${lg.bin.length}>>\nstream\n${lg.bin}\nendstream`;
const fonts='<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',fontb='<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>';

/* PDF satu halaman 85,6 x 54 mm. Font bawaan PDF (Helvetica). */
function pdf(m,o){
 const{c,lg}=pcontent(m,o);
 const objs=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>',
  `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${CPW.toFixed(2)} ${CPH.toFixed(2)}]/Contents 4 0 R/Resources<</Font<</F1 5 0 R/F2 6 0 R>>${lg?'/XObject<</Im0 7 0 R>>':''}>>>>`,
  `<</Length ${c.length}>>\nstream\n${c}endstream`,fonts,fontb];
 if(lg)objs.push(imgObj(lg));
 return mkpdf(objs)}

/* PDF A4: banyak kartu per lembar (2 kolom x 5 baris = 10 kartu), garis potong putus-putus */
const SHEET={cols:2,rows:5,mx:17.4,my:7.5,gx:4,gy:3,per:10};
function sheetPdf(list){ // list: [{m,o}]
 const pw=595.28,ph=841.89,pages=[];let lg=null;
 for(let i=0;i<list.length;i+=SHEET.per){let c='';
  list.slice(i,i+SHEET.per).forEach((it,j)=>{const col=j%SHEET.cols,row=Math.floor(j/SHEET.cols),x=(SHEET.mx+col*(85.6+SHEET.gx))*PK,y=ph-(SHEET.my+row*(54+SHEET.gy)+54)*PK,r=pcontent(it.m,it.o);lg=lg||r.lg;
   c+=`q 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} cm\n${r.c}Q\n0.6 G 0.4 w [2 2] 0 d ${x.toFixed(2)} ${y.toFixed(2)} ${CPW.toFixed(2)} ${CPH.toFixed(2)} re S [] 0 d\n`});
  pages.push(c)}
 const objs=['<</Type/Catalog/Pages 2 0 R>>',null,fonts,fontb];if(lg)objs.push(imgObj(lg));
 const kids=[];pages.forEach(c=>{const pi=objs.length+1;kids.push(pi+' 0 R');objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Contents ${pi+1} 0 R/Resources<</Font<</F1 3 0 R/F2 4 0 R>>${lg?'/XObject<</Im0 5 0 R>>':''}>>>>`);objs.push(`<</Length ${c.length}>>\nstream\n${c}endstream`)});
 objs[1]=`<</Type/Pages/Kids[${kids.join(' ')}]/Count ${pages.length}>>`;
 return mkpdf(objs)}

function print(m,o){
 const d=document.createElement('div');d.id='printcard';d.innerHTML=svg(m,o);document.body.appendChild(d);
 const done=()=>{d.remove();removeEventListener('afterprint',done)};addEventListener('afterprint',done);
 setTimeout(()=>{try{window.print()}catch(e){done()}setTimeout(()=>{if(d.isConnected&&!/Android|iPhone|iPad/i.test(navigator.userAgent))done()},1000)},60)}

function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

/* gambar JPG 1712 x 1080: sudut kartu dibuat siku karena JPG tidak mengenal latar tembus pandang */
function gambar(m,o){return new Promise((res,rej)=>{
 const s=svg(m,o).replace('<svg ',`<svg width="${W*2}" height="${H*2}" `).replace(`height="${H}" rx="34"`,`height="${H}"`),im=new Image();
 im.onload=()=>{try{const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.fillStyle=warna().a;g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?res(b):rej(new Error('gambar kosong')),'image/jpeg',.93)}catch(e){rej(e)}};
 im.onerror=()=>rej(new Error('kartu tidak bisa digambar'));im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)})}
/* format pilihan pengguna di perangkat ini: pdf (bawaan) atau jpg */
const KF='pinagym.kartu',fmt=()=>{try{return localStorage.getItem(KF)==='jpg'?'jpg':'pdf'}catch(e){return'pdf'}},setFmt=v=>{try{localStorage.setItem(KF,v==='jpg'?'jpg':'pdf')}catch(e){}};
async function berkas(m,o){const j=fmt()==='jpg';return{b:j?await gambar(m,o):pdf(m,o),n:'Kartu-'+m.code+(j?'.jpg':'.pdf'),t:j?'image/jpeg':'application/pdf'}}

/* Kirim kartu: lembar bagikan perangkat (pilih WhatsApp lalu kontak). Di komputer: unduh berkasnya dan buka chat nomor member. */
async function share(m,o,text,waUrl){
 const{b,n:name,t}=await berkas(m,o),f=new File([b],name,{type:t});
 try{if(/Android|iPhone|iPad/i.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text,title:'Kartu Member '+o.gym});return'shared'}}
 catch(e){if(e&&e.name==='AbortError')return'cancel'}
 download(b,name);if(waUrl)openWa(waUrl);return'download'}

return{warna,siapkan,svg,pdf,gambar,berkas,fmt,setFmt,sheetPdf,print,download,share,jpg,SHEET}})();
