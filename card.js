/* Kartu member: tampilan, cetak, PDF (dibuat langsung di browser, tanpa library), kirim ke WhatsApp. */
const Card=(()=>{
const W=856,H=540; // piksel; rasio kartu CR80 85,6 x 54 mm
const lat=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\x20-\x7e]/g,'?');
const xe=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const LOGO=()=>typeof S!=='undefined'&&S.settings&&S.settings.logo||'';
const BOX=()=>!!(S.settings&&S.settings.logo_box);
const LOGOP=()=>{const s=S.settings;return BOX()?(s.logo_j||s.logo):(s.logo_c||s.logo_j||s.logo)}; // versi JPEG untuk PDF
function jpg(u){try{const b=atob(String(u).split(',')[1]||'');let i=2,w=0,h=0,c=3;while(i<b.length){if(b.charCodeAt(i)!==255){i++;continue}const mk=b.charCodeAt(i+1);if(mk>=0xc0&&mk<=0xc2){h=b.charCodeAt(i+5)*256+b.charCodeAt(i+6);w=b.charCodeAt(i+7)*256+b.charCodeAt(i+8);c=b.charCodeAt(i+9);break}i+=2+b.charCodeAt(i+2)*256+b.charCodeAt(i+3)}return w&&h?{bin:b,w,h,c}:null}catch(e){return null}}
const LB={x:W-56-132,y:34,s:132}; // kotak putih logo di kartu
function svg(m,o){ // o: {gym,pkg,end,status}
 const q=QR.matrix(m.code,'M'),n=q.length,cell=Math.floor(250/(n+2)),qs=cell*(n+2),qx=W-qs-56,qy=H-qs-56;
 let mods='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q[r][c])mods+=`M${qx+(c+1)*cell} ${qy+(r+1)*cell}h${cell}v${cell}h-${cell}z`;
 const nm=xe(m.name.length>26?m.name.slice(0,25)+'…':m.name);
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="mcard" role="img" aria-label="Kartu member ${xe(m.name)}">
<defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#1e3a5f"/></linearGradient></defs>
<rect width="${W}" height="${H}" rx="34" fill="url(#cg)"/><rect x="0" y="0" width="14" height="${H}" fill="#f59e0b"/>
<text x="56" y="92" font-family="Arial,Helvetica,sans-serif" font-size="46" font-weight="700" fill="#fff">${xe(o.gym)}</text>
<text x="56" y="132" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="#94a3b8" letter-spacing="3">KARTU MEMBER</text>
<text x="56" y="268" font-family="Arial,Helvetica,sans-serif" font-size="44" font-weight="700" fill="#fff">${nm}</text>
<text x="56" y="${H-30}" font-family="Arial,Helvetica,sans-serif" font-size="17" fill="#64748b">Powered by PinaPOS</text>
<text x="56" y="318" font-family="Courier New,monospace" font-size="38" font-weight="700" fill="#f59e0b">${xe(m.code)}</text>
<text x="56" y="400" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="#94a3b8">PAKET</text><text x="56" y="432" font-family="Arial,Helvetica,sans-serif" font-size="30" fill="#fff">${xe(o.pkg)}</text>
<text x="300" y="400" font-family="Arial,Helvetica,sans-serif" font-size="22" fill="#94a3b8">BERLAKU S/D</text><text x="300" y="432" font-family="Arial,Helvetica,sans-serif" font-size="30" fill="#fff">${xe(o.end)}</text>
<rect x="${qx}" y="${qy}" width="${qs}" height="${qs}" rx="12" fill="#fff"/><path d="${mods}" fill="#0f172a"/>${LOGO()?`${BOX()?`<rect x="${LB.x}" y="${LB.y}" width="${LB.s}" height="${LB.s}" rx="16" fill="#fff"/>`:''}<image href="${LOGO()}" x="${LB.x+8}" y="${LB.y+8}" width="${LB.s-16}" height="${LB.s-16}" preserveAspectRatio="xMidYMid meet"/>`:''}</svg>`}

/* isi halaman kartu (satuan poin, titik asal kiri-bawah kartu 85,6 x 54 mm) */
const PK=72/25.4,CPW=85.6*PK,CPH=54*PK;
function pcontent(m,o){
 const pw=CPW,ph=CPH,s=pw/W;
 const X=x=>(x*s).toFixed(2),Y=y=>((H-y)*s).toFixed(2),L=v=>(v*s).toFixed(2);
 const q=QR.matrix(m.code,'M'),n=q.length,cell=Math.floor(250/(n+2)),qs=cell*(n+2),qx=W-qs-56,qy=H-qs-56;
 let c='';
 c+=`0.059 0.090 0.165 rg 0 0 ${pw.toFixed(2)} ${ph.toFixed(2)} re f\n0.961 0.620 0.043 rg 0 0 ${L(14)} ${ph.toFixed(2)} re f\n`;
 const T=(x,y,size,font,rgb,t)=>`BT /${font} ${(size*s).toFixed(2)} Tf ${rgb} rg ${X(x)} ${Y(y)} Td (${lat(t).replace(/[\\()]/g,'\\$&')}) Tj ET\n`;
 const nm=m.name.length>26?m.name.slice(0,25):m.name;
 c+=T(56,92,46,'F2','1 1 1',o.gym)+T(56,132,22,'F1','0.58 0.64 0.72','KARTU MEMBER')+T(56,268,44,'F2','1 1 1',nm)+T(56,318,38,'F2','0.961 0.620 0.043',m.code)
  +T(56,400,22,'F1','0.58 0.64 0.72','PAKET')+T(56,432,30,'F1','1 1 1',o.pkg)+T(56,H-30,17,'F1','0.39 0.45 0.55','Powered by PinaPOS')+T(300,400,22,'F1','0.58 0.64 0.72','BERLAKU S/D')+T(300,432,30,'F1','1 1 1',o.end);
 c+=`1 1 1 rg ${X(qx)} ${Y(qy+qs)} ${L(qs)} ${L(qs)} re f\n0.059 0.090 0.165 rg\n`;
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

/* Kirim PDF: lembar bagikan perangkat (pilih WhatsApp lalu kontak). Di komputer: unduh PDF dan buka chat nomor member. */
async function share(m,o,text,waUrl){
 const b=pdf(m,o),name='Kartu-'+m.code+'.pdf',f=new File([b],name,{type:'application/pdf'});
 try{if(/Android|iPhone|iPad/i.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text,title:'Kartu Member '+o.gym});return'shared'}}
 catch(e){if(e&&e.name==='AbortError')return'cancel'}
 download(b,name);if(waUrl)openWa(waUrl);return'download'}

return{svg,pdf,sheetPdf,print,download,share,jpg,SHEET}})();
