/* Salinan harian data gym (14 hari terakhir), satu file per hari.
 * Bisa dipulihkan dari menu Backup di aplikasi. Tidak bergantung pada Electron supaya bisa diuji dengan node biasa. */
'use strict';
const fs = require('fs');
const path = require('path');
const KEEP = 14;

function createBackup(dir, now = () => new Date()) {
  const pad = n => String(n).padStart(2, '0');
  const list = () => { try { return fs.readdirSync(dir).filter(f => /^pinagym-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort(); } catch (e) { return []; } };
  return {
    dir, list,
    save(text) {
      try {
        const j = JSON.parse(text);
        if (!j || !Array.isArray(j.users) || !Array.isArray(j.members)) { throw new Error('Data tidak valid.'); }
        fs.mkdirSync(dir, { recursive: true });
        const d = now(), file = path.join(dir, 'pinagym-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json');
        fs.writeFileSync(file + '.tmp', text, 'utf8');
        fs.renameSync(file + '.tmp', file);
        list().slice(0, -KEEP).forEach(f => { try { fs.unlinkSync(path.join(dir, f)); } catch (e) {} });
        return { ok: true, file };
      } catch (e) { return { ok: false, error: e.message }; }
    }
  };
}
module.exports = { createBackup };
