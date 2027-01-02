/* nilai.js: rating dan ulasan untuk situs ASKER. Hanya untuk admin, dan hanya di aplikasi terpasang (bukan di situs demo).
   Diajak 3 hari setelah data contoh diganti data gym sungguhan, lalu tiap 3 hari sampai gym ini menilai. Kasir dan trainer tidak pernah diajak.
   Kodenya sidik dari kode sambung, jadi satu gym satu rating walau memakai beberapa perangkat; tanpa kode sambung dipakai kode acak perangkat ini. */
const Nilai=(()=>{
const SERVER='https://pinapdf-donasi.reksayp.workers.dev',K='pinagym.nilai',HARI3=3*864e5,DEMO=!!window.DEMO_NILAI,ADA=!!NAT||DEMO;
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',baca=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){return{}}},tulis=o=>{try{localStorage.setItem(K,JSON.stringify({...baca(),...o}))}catch(e){}};
const bentuk=b=>{const a=[...b].slice(0,8).map(x=>ABC[x&31]).join('');return'GYMM-'+a.slice(0,4)+'-'+a.slice(4)};
async function kode(){const c=SB.cfg();if(c&&c.store)return bentuk(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('PinaGym nilai '+c.store))));
 let k=baca().kode;if(!k){k=bentuk(crypto.getRandomValues(new Uint8Array(8)));tulis({kode:k})}return k}
const boleh=()=>ADA&&S.user&&S.user.role==='admin',nanti=()=>tulis({nanti:Date.now()+HARI3});
const contoh=()=>S.members.every(x=>NAMES.includes(x.name)&&/^GYM00\d\d$/.test(x.code));
/* jangan memotong pekerjaan: hanya di halaman Hari ini, tanpa jendela lain, pesanan, tur, atau isian yang sedang diketik */
const senggang=()=>boleh()&&S.page==='dashboard'&&!document.querySelector('#modal .modal,#ci')&&!cartCount()&&!Tur.berjalan()&&!(document.activeElement&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName));
let cekLagi=0;
async function ajak(){clearTimeout(cekLagi);if(!boleh()||baca().sudah)return;const ulang=()=>{cekLagi=setTimeout(ajak,20000)};
 if(!DEMO){if(contoh())return;const n=baca().nanti;if(!n)return nanti();if(Date.now()<n)return}
 if(!senggang())return ulang();
 if(!DEMO)try{const r=await fetch(SERVER+'/sudah?kode='+await kode(),{cache:'no-store'});if(!r.ok)return;if((await r.json()).ok)return tulis({sudah:1})}catch(e){return}   /* tanpa internet: lain kali saja */
 if(!senggang())return ulang();nanti();modal(isi(1))}
const isi=pop=>`<form class="form nilai" data-f="nilai" novalidate><div><h2>Beri rating PinaGym</h2><p class="mut">Bagaimana PinaGym menurut Anda? Rating dan ulasan langsung tampil di situs ASKER.</p></div>
<fieldset class="bintang" aria-label="Jumlah bintang">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="bintang" value="${n}" aria-label="${n} dari 5 bintang"><span></span></label>`).join('')}</fieldset>
<label>Nama<input name="nama" maxlength="40" autocomplete="off"></label><label class="anon"><input type="checkbox" name="anonim"> Kirim sebagai anonim</label>
<label>Ulasan (boleh kosong)<textarea name="ulasan" rows="3" maxlength="600"></textarea></label><p class="st" role="status"></p>
<div class="by">${pop?'<button type="button" class="btn ghost" data-a="mclose">Nanti saja</button>':''}<button class="btn">Kirim</button></div></form>`;
async function kirim(f){const st=f.querySelector('.st'),kata=t=>{st.textContent=t},q=f.elements,bintang=+(q.bintang.value||0),anonim=q.anonim.checked,nama=q.nama.value.trim(),b=f.querySelector('.by .btn:last-child');
 if(!bintang)return kata('Pilih jumlah bintang dulu.');if(!anonim&&!nama){q.nama.focus();return kata('Isi nama, atau pilih kirim sebagai anonim.')}
 if(DEMO){modal('');toast('Ini demo, jadi rating tidak dikirim.');return}
 b.disabled=true;kata('Mengirim…');let r=null,j={};try{r=await fetch(SERVER+'/nilai',{method:'POST',body:JSON.stringify({perangkat:await kode(),bintang,anonim,nama:anonim?'':nama,ulasan:q.ulasan.value})});j=await r.json()}catch(e){}b.disabled=false;
 if(r&&r.ok||j.error==='sudah'){tulis({sudah:1});if(f.closest('#modal'))modal('');else renderView();toast(r.ok?'Terima kasih! Rating Anda sudah tampil di situs ASKER.':'Gym ini sudah memberi rating. Terima kasih!');return}
 kata({link:'Ulasan tidak boleh memuat link.',nama:'Nama ini tidak bisa dipakai. Ganti nama, atau pilih anonim.','terlalu sering':'Terlalu banyak rating dari jaringan ini. Coba lagi satu jam lagi.'}[j.error]||'Belum terkirim. Cek koneksi internet, lalu coba lagi.')}
if(ADA){
 MENU.push(['nilai','Beri rating','settings.manage','bintang','Pengaturan']);LAIN[3][1].push(['nilai','Beri rating','bintang']);
 P.nilai=()=>S.user.role!=='admin'?'<div class="card"><p>Rating diisi oleh admin gym.</p></div>':baca().sudah?'<div class="card"><h2>Beri rating PinaGym</h2><p class="mut">Gym ini sudah memberi rating. Terima kasih!</p></div>':`<div class="card" style="max-width:460px">${isi(0)}</div>`;
 document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('form[data-f=nilai]'))return;e.preventDefault();e.stopImmediatePropagation();kirim(f)},true);
 document.addEventListener('change',e=>{const f=e.target.closest&&e.target.closest('form[data-f=nilai]');if(!f)return;const n=+f.elements.bintang.value;f.querySelectorAll('.bintang label').forEach((l,i)=>l.classList.toggle('on',i<n));f.elements.nama.disabled=f.elements.anonim.checked;f.querySelector('.st').textContent=''},true);
 {const _al=afterLogin;afterLogin=function(){_al.apply(this,arguments);setTimeout(ajak,4000)}}
 addEventListener('DOMContentLoaded',()=>setTimeout(ajak,6000));setInterval(ajak,6*36e5);   /* aplikasi yang tidak pernah ditutup tetap diperiksa */
}
return{ajak,kode}})();
