/* Uji otomatis hasil instalasi (dijalankan GitHub Actions):
 * PinaGym.exe --smoke-test=<folder> --smoke-phase=1|2 [--smoke-printer=<nama printer uji>]
 * Tahap 3 (--smoke-installer=<berkas>): memasang pembaruan dari program yang sedang berjalan. */
'use strict';
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

exports.run = function (win, backup, dir, phase, printer, installer, runInstaller) {
  const result = { phase, checks: {}, console: [] };
  const finish = code => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'result-' + phase + '.json'), JSON.stringify(result, null, 2)); app.exit(code); };
  const fail = e => { result.error = String((e && e.stack) || e); finish(1); };
  setTimeout(() => fail('waktu habis'), 100000);
  win.webContents.on('console-message', (e, level, message) => { result.console.push(String((e && e.message) || message).slice(0, 300)); });
  const js = code => win.webContents.executeJavaScript(code);
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const check = (name, ok) => { result.checks[name] = !!ok; if (!ok) { throw new Error('gagal: ' + name); } };
  const wait = async code => { for (let i = 0; i < 100; i++) { if (await js(code).catch(() => false)) { return true; } await pause(200); } return false; };
  const shot = async n => fs.writeFileSync(path.join(dir, n + '.png'), (await win.webContents.capturePage()).toPNG());

  win.webContents.once('did-finish-load', async () => {
    try {
      fs.mkdirSync(dir, { recursive: true });
      check('jembatan', await js('!!window.PinaDesktop && !!window.PinaDesktop.version'));
      check('layarMasuk', await wait("!!document.querySelector('form[data-f=login]')"));
      await pause(500); await shot('masuk-' + phase);
      check('penyimpananTetap', await js("KV.mode === 'idb'"));
      await js("(f => { f.querySelector('[name=username]').value='admin'; f.querySelector('[name=password]').value='admin123'; f.requestSubmit(); })(document.querySelector('form[data-f=login]')); 1");
      check('bisaMasuk', await wait('!!S.user'));
      if (phase === '3') {
        await js("window.pgUpd('unduh', 40); 1");
        check('alamatAsingDitolak', await js("new Promise(r => { const f = window.pgUpd; window.pgUpd = (s, x) => { window.pgUpd = f; r(s === 'gagal' && /tidak dikenali/.test(x)); }; window.PinaDesktop.update('https://contoh.com/x.exe', 'a'.repeat(64)); })"));
        fs.writeFileSync(path.join(dir, 'result-3.json'), JSON.stringify(result, null, 2));
        runInstaller(installer); return;
      }
      if (phase === '1') {
        await js("S.settings.gym_name='Uji Gym'; S.settings.theme_color='pina'; persist(); render(); KV.flush().then(() => 1)");
      } else {
        check('dataMasihAda', await js("S.settings.gym_name === 'Uji Gym' && S.settings.theme_color === 'pina'"));
      }
      if (phase === '1') {
        check('sambutan', await wait("!!document.querySelector('#modal .tsl')"));
        await js("document.querySelector('[data-a=turmulai]').click(); 1"); await pause(600); await shot('tur');
        check('turJalan', await js("!!Tur.berjalan() && !!document.querySelector('#tur .tk')"));
        await js("document.querySelector('[data-tur=keluar]').click(); 1");
        const sebelum = await js('KV.flush().then(() => JSON.stringify(snap()))');
        await js("Tur.latih('daftar').then(() => 1)"); await pause(800); await shot('latihan');
        check('latihanTerpisah', await js("LAT.on && !!Tur.berjalan() && S.settings.gym_name === 'Uji Gym'"));
        await js("persist(); document.querySelector('[data-tur=keluar]').click(); 1"); await pause(300);
        check('dataKembali', (await js('JSON.stringify(snap())')) === sebelum && !(await js('LAT.on')));
      } else {
        check('sambutanSekali', !(await js("!!document.querySelector('#modal .tsl')")));
      }
      check('hurufLokal', await js("document.fonts.load('600 16px \"Geist\"').then(f => f.length > 0)"));
      check('pembacaQR', await js('loadJsQR()'));
      check('suaraRobot', await js("Promise.all([Suara.berkas(1), Suara.berkas(2)]).then(b => b.every((x, i) => x.duration >= Math.max(...Object.values(Suara.TAB[i + 1]).map(t => t[0] + t[1]))))"));
      result.suaraIndonesia = await js("Suara.status()");
      await js("Suara.bunyi('hampir', S.members[0], 3).then(() => 1)");
      check('kunciKode', await js("SAM.verify('PNP2.x.y').then(v => v === null)"));
      const halaman = await js("MENU.filter(m => allowed(m[0])).map(m => m[0])");
      for (const h of halaman) { await js('go(' + JSON.stringify(h) + ')'); check('halaman ' + h, await js("!/gagal dimuat/.test(document.querySelector('.content').innerText)")); }
      await js("(() => { const m = S.members[0]; Card.download(Card.pdf(m, cardOpt(m)), 'Kartu-uji.pdf'); return 1; })()");
      const pdf = path.join(dir, 'PinaGym', 'Kartu-uji.pdf');
      for (let i = 0; i < 50 && !fs.existsSync(pdf); i++) { await pause(100); }
      check('unduhKartu', fs.existsSync(pdf) && fs.statSync(pdf).size > 3000);
      await js("Card.gambar(S.members[0], cardOpt(S.members[0])).then(x => { Card.download(x, 'Kartu-uji.jpg'); return 1; })");
      const jpg = path.join(dir, 'PinaGym', 'Kartu-uji.jpg');
      for (let i = 0; i < 50 && !fs.existsSync(jpg); i++) { await pause(100); }
      await pause(300);
      check('unduhKartuJpg', fs.existsSync(jpg) && fs.statSync(jpg).size > 20000 && fs.readFileSync(jpg)[0] === 0xff);
      const b = await js('window.PinaDesktop.backup(KV.get(KEY))');
      check('salinanHarian', b.ok && backup.list().length === 1);
      check('daftarPrinter', await js('window.PinaDesktop.printers().then(l => Array.isArray(l))'));
      const ports = await js('window.PinaDesktop.btPorts()'); result.ports = ports;
      check('daftarPort', ports.ok && Array.isArray(ports.list));
      const c = await js("window.PinaDesktop.btSend('COM250', btoa('tes'))"); result.portKosong = c;
      check('portTidakAda', c.ok === false && /COM250/.test(c.error) && !/[<>]|CLIXML/.test(c.error));
      const r = await js("window.PinaDesktop.rawPrint('Printer Tidak Ada', btoa('tes'))"); result.printerKosong = r;
      check('printerTidakAda', r.ok === false && !!r.error && !/[<>]|CLIXML/.test(r.error));
      if (printer) {
        result.printer = printer;
        await js("showPrinterPanel(); 1");
        check('printerMuncul', await wait("[...document.querySelectorAll('.natp b')].some(b => b.textContent === " + JSON.stringify(printer) + ')'));
        await shot('printer-' + phase);
        await js("[...document.querySelectorAll('.natp')].find(b => b.querySelector('b').textContent === " + JSON.stringify(printer) + ').click(); 1');
        result.cetak = await js("Prn.send(rcBytes(S.tx[0])).then(() => 'ok', e => String(e.message || e))");
        check('cetakStruk', result.cetak === 'ok');
        await js("modal(''); 1");
      }
      await js("go('dashboard'); 1"); await pause(3500); await shot('hari-ini-' + phase);
      check('judulJendela', win.getTitle() === 'PinaGym');
      await js('KV.flush().then(() => 1)'); await pause(300);
      finish(0);
    } catch (e) { fail(e); }
  });
};
