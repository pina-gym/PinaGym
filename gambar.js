/* gambar.js: lingkaran inisial member, warnanya tetap untuk nama yang sama */
const Gbr=(()=>{
const hue=['#d2553f','#3f78b5','#dca32b','#4b9158','#7d62ad','#2f8c86','#9a6640','#77807a'];
const avatar=n=>{const p=String(n).trim().split(/\s+/),h=[...String(n)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);return`<i class="av" aria-hidden="true" style="--w:${hue[h%hue.length]}">${esc((p[0]||'?')[0]+(p[1]?p[1][0]:'')).toUpperCase()}</i>`};
return{avatar}})();
