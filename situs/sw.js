/* Situs web sekarang hanya demo: pemasangan lama di browser dibersihkan. Aplikasi Android dan Windows tidak memakai berkas ini. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('pinagym-'))await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url)})()));
