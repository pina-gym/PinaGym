/* Pembaruan dari dalam aplikasi: unduh installer resmi dari Releases, cocokkan sidik jarinya, lalu pasang.
 * Tidak bergantung pada Electron supaya bisa diuji dengan node biasa. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const RESMI = /^https:\/\/github\.com\/pina-gym\/PinaGym\/releases\/download\/windows-v\d+\.\d+\.\d+\/PinaGym-Setup-\d+\.\d+\.\d+\.exe$/;

async function download(url, sha256, dir, onProgress, get = fetch) {
  if (!RESMI.test(String(url))) { throw new Error('alamat unduhan tidak dikenali'); }
  if (!/^[0-9a-f]{64}$/.test(String(sha256 || ''))) { throw new Error('sidik jari berkas tidak tersedia'); }
  const r = await get(url);
  if (!r.ok || !r.body) { throw new Error('server menjawab ' + r.status); }
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, path.basename(url)), total = Number(r.headers.get('content-length')) || 0, hash = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'w');
  let done = 0, last = -1;
  try {
    for await (const chunk of r.body) {
      fs.writeSync(fd, chunk); hash.update(chunk); done += chunk.length;
      const p = total ? Math.min(99, Math.floor(done * 100 / total)) : 0;
      if (p !== last) { last = p; onProgress(p); }
    }
  } finally { fs.closeSync(fd); }
  if (hash.digest('hex') !== sha256) { fs.rmSync(file, { force: true }); throw new Error('berkas tidak utuh, coba lagi'); }
  return file;
}
function run(file) { spawn(file, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref(); }
module.exports = { download, run, RESMI };
