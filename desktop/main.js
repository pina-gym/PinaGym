/*
 * PinaGym untuk Windows. Powered by PinaPOS.
 *
 * Menjalankan aplikasi web PinaGym dari dalam program, tanpa server.
 * Data tersimpan di penyimpanan program (IndexedDB) dengan salinan harian berbentuk file (lihat backup.js).
 */
'use strict';
const { app, BrowserWindow, Menu, ipcMain, protocol, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { createBackup } = require('./backup');
const serial = require('./serial');
const updater = require('./updater');

const HOST = 'pinagym';
const ORIGIN = 'app://' + HOST;
const HOME = ORIGIN + '/index.html';
const ROOT = path.join(__dirname, 'app');
const arg = name => { const a = process.argv.find(x => x.startsWith('--' + name + '=')); return a ? a.slice(name.length + 3) : ''; };
const SMOKE = arg('smoke-test');   // uji otomatis saat build; memakai folder data terpisah

if (SMOKE) { app.setPath('userData', path.join(SMOKE, 'profile')); }
app.setAppUserModelId('id.pinagym.desktop');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

let win = null, backup = null, chain = Promise.resolve();
const js = code => { if (win && !win.isDestroyed()) { win.webContents.executeJavaScript(code).catch(() => {}); } };
const scanner = serial.createReader(ev => js('window.pgScanner && window.pgScanner(' + JSON.stringify(ev) + ')'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };

async function serve(request) {
  const u = new URL(request.url);
  if (u.host !== HOST) { return new Response('', { status: 404 }); }
  const file = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
  if (!file.startsWith(ROOT + path.sep)) { return new Response('', { status: 403 }); }
  try { return new Response(await fs.promises.readFile(file), { headers: { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' } }); }
  catch (e) { return new Response('', { status: 404 }); }
}

const external = url => { if (/^(https?|mailto):/i.test(String(url))) { shell.openExternal(String(url)); } };
const fromApp = e => !!e.senderFrame && e.senderFrame.url.startsWith(ORIGIN + '/');
/* pengiriman ke printer berurutan: port COM tidak bisa dibuka dua kali sekaligus */
const queue = job => { const run = chain.then(job); chain = run.catch(() => {}); return run; };
const denied = { ok: false, error: 'ditolak', list: [] };

function wireIpc() {
  ipcMain.on('version', e => { e.returnValue = app.getVersion(); });
  ipcMain.handle('printers', async e => (fromApp(e) ? (await e.sender.getPrintersAsync()).map(p => ({ name: p.name, label: p.displayName || p.name })) : []));
  ipcMain.handle('btPorts', e => (fromApp(e) ? serial.list() : denied));
  ipcMain.handle('btSend', (e, port, data) => (fromApp(e) ? queue(() => serial.send(port, data)) : denied));
  ipcMain.handle('rawPrint', (e, name, data) => (fromApp(e) ? queue(() => serial.raw(name, data)) : denied));
  ipcMain.handle('scanStart', (e, port) => (fromApp(e) ? scanner.start(port) : false));
  ipcMain.handle('scanStop', e => { if (fromApp(e)) { scanner.stop(); } });
  ipcMain.handle('backup', (e, text) => (fromApp(e) ? backup.save(text) : denied));
  ipcMain.handle('update', async (e, url, sha256) => {
    if (!fromApp(e)) { return; }
    const kabar = (st, x) => js('window.pgUpd && window.pgUpd(' + JSON.stringify(st) + ',' + JSON.stringify(x === undefined ? '' : x) + ')');
    try {
      const file = await updater.download(url, sha256, path.join(app.getPath('temp'), 'PinaGym-pembaruan'), p => kabar('unduh', p));
      kabar('pasang');
      setTimeout(() => runInstaller(file), 1200);
    } catch (x) { kabar('gagal', 'Pembaruan gagal: ' + x.message); }
  });
  ipcMain.handle('openDataFolder', e => { if (!fromApp(e)) { return ''; } fs.mkdirSync(backup.dir, { recursive: true }); return shell.openPath(backup.dir); });
}

/* pasang diam-diam di atas versi sekarang, lalu program dibuka lagi oleh installer */
function runInstaller(file) { updater.run(file); if (win && !win.isDestroyed()) { win.close(); } else { app.quit(); } }

const taken = new Set();
function wireSession() {
  const allowed = new Set(['media', 'clipboard-sanitized-write', 'persistent-storage']);   // kamera scan QR, salin teks, penyimpanan tetap
  const s = session.defaultSession;
  s.setPermissionRequestHandler((wc, perm, cb, d) => cb(allowed.has(perm) && String(d.requestingUrl || '').startsWith(ORIGIN)));
  s.setPermissionCheckHandler((wc, perm, origin) => allowed.has(perm) && String(origin).startsWith(ORIGIN));
  // Unduhan (kartu PDF, Excel, backup) disimpan ke Downloads\PinaGym tanpa dialog.
  s.on('will-download', (event, item) => {
    let target = '';
    try {
      const dir = path.join(SMOKE || app.getPath('downloads'), 'PinaGym');
      fs.mkdirSync(dir, { recursive: true });
      const n = path.parse(item.getFilename().replace(/[<>:"/\\|?*\x00-\x1f]/g, '_'));
      target = path.join(dir, n.name + n.ext);
      for (let i = 2; fs.existsSync(target) || taken.has(target); i++) { target = path.join(dir, n.name + ' (' + i + ')' + n.ext); }
      taken.add(target);
      item.setSavePath(target);
    } catch (e) { console.error(e); return; }
    item.once('done', (ev, state) => { taken.delete(target); js('window.pgDownloaded && window.pgDownloaded(' + (state === 'completed') + ',' + JSON.stringify(target) + ')'); });
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 380, minHeight: 560, show: false, title: 'PinaGym', backgroundColor: '#111314',
    icon: path.join(ROOT, 'icons', 'icon-512.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  win.on('page-title-updated', e => e.preventDefault());
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // kadang jendela belum tampil (mis. dibuka kembali oleh installer): periksa beberapa kali dan tampilkan paksa
  [2000, 4000, 7000, 12000, 20000].forEach(ms => setTimeout(() => {
    if (win && !win.isDestroyed() && !win.isVisible() && !win.isMinimized()) { win.maximize(); win.show(); win.focus(); }
  }, ms));
  win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN + '/')) { e.preventDefault(); external(url); } });
  // F11 layar penuh; Ctrl + / - / 0 memperbesar tampilan
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown') { return; }
    const z = win.webContents.getZoomLevel();
    if (k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (k.control && (k.key === '=' || k.key === '+')) { win.webContents.setZoomLevel(Math.min(z + 0.5, 4)); e.preventDefault(); }
    else if (k.control && k.key === '-') { win.webContents.setZoomLevel(Math.max(z - 0.5, -3)); e.preventDefault(); }
    else if (k.control && k.key === '0') { win.webContents.setZoomLevel(0); e.preventDefault(); }
  });
  // sebelum ditutup, tunggu perubahan terakhir selesai ditulis (paling lama 3 detik)
  let closing = false;
  win.on('close', e => {
    if (closing) { return; }
    e.preventDefault(); closing = true;
    const end = () => { if (win && !win.isDestroyed()) { win.close(); } };
    const t = setTimeout(end, 3000);
    win.webContents.executeJavaScript('window.KV ? KV.flush().then(() => 1) : 1').catch(() => {}).then(() => { clearTimeout(t); end(); });
  });
  win.on('closed', () => { win = null; scanner.stop(); app.quit(); });
  win.loadURL(HOME);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();   // satu jendela saja, supaya data tidak ditulis dua program sekaligus
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) { win.restore(); } win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    backup = createBackup(path.join(app.getPath('userData'), 'salinan-harian'));
    protocol.handle('app', serve);
    wireIpc();
    wireSession();
    createWindow();
    if (SMOKE) { require('./smoke').run(win, backup, SMOKE, arg('smoke-phase') || '1', arg('smoke-printer'), arg('smoke-installer'), runInstaller); }
  });
  app.on('will-quit', () => scanner.stop());
  app.on('window-all-closed', () => {});   // keluar diatur oleh penutupan jendela utama
}
