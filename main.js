// Acte — procesul principal (fereastra, fișiere, curs BNR, actualizări)
const { app, BrowserWindow, ipcMain, shell, Menu, dialog, net } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const REPO = 'SergiuGabriel/rbktoujmo1j';
// aplicația deschide contul tău de pe site: aceleași date pe Mac, iPhone și browser, mereu ultima versiune
const SITE = 'https://afterwedd.com/acte/';
const inSite = (u) => { try { const x = new URL(u); return x.origin === new URL(SITE).origin && x.pathname.startsWith('/acte/'); } catch { return false; } };

app.setName('Acte');
const DATA = () => path.join(app.getPath('userData'), 'date');
const DOCS = () => path.join(app.getPath('documents'), 'Acte');
const safe = (s) => String(s || '').normalize('NFC').replace(/[\/\\:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);

function readJSON(key) {
  try { return JSON.parse(fs.readFileSync(path.join(DATA(), key + '.json'), 'utf8')); } catch { return null; }
}
function writeJSON(key, val) {
  fs.mkdirSync(DATA(), { recursive: true });
  const f = path.join(DATA(), key + '.json');
  const tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(val));
  fs.renameSync(tmp, f); // scriere atomică
  return true;
}

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 600,
    title: 'Acte',
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#F3F4F6',
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  win.loadURL(SITE);
  win.once('ready-to-show', () => win.show());
  setTimeout(() => { if (win && !win.isVisible()) win.show(); }, 4000);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!inSite(url) && !url.startsWith('file:')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  // fără internet: o pagină simplă cu „Reîncearcă”
  win.webContents.on('did-fail-load', (_e, code, _d, url, main) => { if (main && code !== -3) win.loadFile(path.join(__dirname, 'offline.html')); });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const tpl = [
    ...(isMac ? [{ label: 'Acte', submenu: [
      { role: 'about', label: 'Despre Acte' },
      { label: 'Caută actualizări…', click: () => checkUpdate(true) },
      { type: 'separator' },
      { label: 'Setări…', accelerator: 'Cmd+,', click: () => win?.webContents.send('menu', 'setari') },
      { type: 'separator' }, { role: 'hide', label: 'Ascunde Acte' }, { role: 'hideOthers', label: 'Ascunde celelalte' }, { role: 'unhide', label: 'Arată tot' },
      { type: 'separator' }, { role: 'quit', label: 'Închide Acte' }] }] : []),
    { label: 'Fișier', submenu: [
      { label: 'Client nou', accelerator: 'CmdOrCtrl+N', click: () => win?.webContents.send('menu', 'nou') },
      { label: 'Descarcă PDF', accelerator: 'CmdOrCtrl+S', click: () => win?.webContents.send('menu', 'pdf') },
      { type: 'separator' },
      { label: 'Deschide folderul cu documente', click: () => { fs.mkdirSync(DOCS(), { recursive: true }); shell.openPath(DOCS()); } },
      { type: 'separator' },
      { label: 'Exportă backup…', click: () => win?.webContents.send('menu', 'export') },
      { label: 'Importă backup…', click: () => win?.webContents.send('menu', 'import') },
      ...(isMac ? [] : [{ type: 'separator' }, { role: 'quit', label: 'Ieșire' }]) ] },
    { label: 'Editare', submenu: [
      { role: 'undo', label: 'Anulează' }, { role: 'redo', label: 'Refă' }, { type: 'separator' },
      { role: 'cut', label: 'Taie' }, { role: 'copy', label: 'Copiază' }, { role: 'paste', label: 'Lipește' }, { role: 'selectAll', label: 'Selectează tot' }] },
    { label: 'Vizualizare', submenu: [
      { role: 'resetZoom', label: 'Mărime normală' }, { role: 'zoomIn', label: 'Mărește' }, { role: 'zoomOut', label: 'Micșorează' },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'Ecran complet' }] },
    { role: 'windowMenu', label: 'Fereastră' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

// ---------- actualizări automate (în fundal, fără nicio pagină externă) ----------
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
const appPath = () => path.resolve(process.execPath, '..', '..', '..'); // …/Acte.app
let ready = null, busy = false, swapped = false;
async function checkUpdate(manual) {
  if (busy) return;
  if (ready) { if (manual) dialog.showMessageBox(win, { message: 'Versiunea ' + ready.version + ' e pregătită', detail: 'Se instalează când închizi aplicația.' }); return; }
  busy = true;
  try {
    const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Acte' }, cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const rel = await r.json();
    const v = String(rel.tag_name || '').replace(/^v/, '');
    const key = process.arch === 'arm64' ? 'M1' : 'Intel';
    const asset = (rel.assets || []).find((a) => a.name.endsWith('.zip') && a.name.includes(key));
    if (!(v && asset && newer(v, app.getVersion()))) { if (manual) dialog.showMessageBox(win, { message: 'Ai ultima versiune', detail: 'Acte ' + app.getVersion() + ' este la zi.' }); return; }
    if (process.platform !== 'darwin' || !app.isPackaged) return;
    try { fs.accessSync(path.dirname(appPath()), fs.constants.W_OK); } catch {
      win?.webContents.send('update-error', 'Există o versiune nouă, dar Acte nu se poate actualiza singură de aici. Mut-o în folderul Aplicații și deschide-o de acolo.');
      return;
    }
    // descarcă în fundal
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'acte-upd-'));
    const zip = path.join(tmp, 'a.zip');
    const d = await net.fetch(asset.browser_download_url, { headers: { 'User-Agent': 'Acte' } });
    if (!d.ok) throw new Error(String(d.status));
    fs.writeFileSync(zip, Buffer.from(await d.arrayBuffer()));
    const ex = path.join(tmp, 'x'); fs.mkdirSync(ex);
    await new Promise((res, rej) => execFile('/usr/bin/ditto', ['-x', '-k', zip, ex], (e) => (e ? rej(e) : res())));
    fs.rmSync(zip, { force: true });
    const neu = fs.readdirSync(ex).find((n) => n.endsWith('.app'));
    if (!neu) throw new Error('arhivă');
    ready = { version: v, src: path.join(ex, neu), tmp };
    win?.webContents.send('update-ready', { version: v });
  } catch (e) {
    if (manual) dialog.showMessageBox(win, { type: 'warning', message: 'Nu am putut verifica actualizările', detail: 'Verifică internetul și încearcă din nou.' });
  } finally { busy = false; }
}
// înlocuiește aplicația după ce se închide (și o redeschide, dacă s-a cerut)
function swap(reopen) {
  if (!ready || swapped) return false;
  swapped = true;
  const sh = path.join(ready.tmp, 's.sh');
  fs.writeFileSync(sh, `#!/bin/sh
while kill -0 ${process.pid} 2>/dev/null; do sleep 0.3; done
rm -rf "$2.old"; mv "$2" "$2.old" && /usr/bin/ditto "$1" "$2" && rm -rf "$2.old" || { rm -rf "$2"; mv "$2.old" "$2"; }
/usr/bin/xattr -cr "$2" 2>/dev/null
${reopen ? 'open "$2"' : ''}
rm -rf "$3"
`);
  fs.chmodSync(sh, 0o755);
  spawn('/bin/sh', [sh, ready.src, appPath(), ready.tmp], { detached: true, stdio: 'ignore' }).unref();
  return true;
}
ipcMain.handle('update:install', async () => {
  if (!ready) throw new Error('Nu e nicio versiune nouă pregătită.');
  swap(true); setTimeout(() => app.quit(), 200); return 'ok';
});
app.on('before-quit', () => { swap(false); });

// ---------- IPC ----------
ipcMain.handle('version', () => app.getVersion());
ipcMain.handle('retry', () => win?.loadURL(SITE));
// datele vechi din aplicația de Mac (de dinainte de cont): se mută o singură dată în cont
ipcMain.handle('local:data', () => { if (readJSON('mutat')) return null; return { setari: readJSON('setari'), clienti: readJSON('clienti') }; });
ipcMain.handle('local:done', () => writeJSON('mutat', { la: new Date().toISOString() }));
ipcMain.handle('store:get', (_e, key) => (/^[a-z]+$/.test(key) ? readJSON(key) : null));
ipcMain.handle('store:set', (_e, key, val) => (/^[a-z]+$/.test(key) ? writeJSON(key, val) : false));

ipcMain.handle('pdf:save', async (_e, { name, folder, bytes }) => {
  const dir = path.join(DOCS(), folder === 'Facturi' ? 'Facturi' : 'Contracte');
  fs.mkdirSync(dir, { recursive: true });
  let file = safe(name);
  if (!file.toLowerCase().endsWith('.pdf')) file += '.pdf';
  const full = path.join(dir, file);
  fs.writeFileSync(full, Buffer.from(bytes));
  shell.showItemInFolder(full);
  return { path: full, folder: path.join('Documente', 'Acte', path.basename(dir)) };
});

ipcMain.handle('bnr', async () => {
  const r = await net.fetch('https://www.bnr.ro/nbrfxrates.xml', { cache: 'no-store' });
  if (!r.ok) throw new Error('BNR ' + r.status);
  const x = await r.text();
  const m = /<Cube date="(\d{4}-\d{2}-\d{2})"[\s\S]*?<Rate currency="EUR">([\d.]+)<\/Rate>/.exec(x);
  if (!m) throw new Error('format');
  return { date: m[1], eur: parseFloat(m[2]) };
});

ipcMain.handle('backup:export', async (_e, data) => {
  const d = new Date(); const stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const r = await dialog.showSaveDialog(win, { title: 'Exportă backup', defaultPath: path.join(app.getPath('documents'), `Acte backup ${stamp}.json`), filters: [{ name: 'Backup Acte', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, JSON.stringify(data, null, 1));
  return r.filePath;
});
ipcMain.handle('backup:import', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Importă backup', properties: ['openFile'], filters: [{ name: 'Backup Acte', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  return JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
});
ipcMain.handle('open:docs', () => { fs.mkdirSync(DOCS(), { recursive: true }); return shell.openPath(DOCS()); });

app.setAboutPanelOptions({ applicationName: 'Acte', applicationVersion: app.getVersion(), copyright: 'Contracte și facturi completate automat' });
app.whenReady().then(() => {
  buildMenu(); createWindow();
  win.webContents.once('did-finish-load', () => setTimeout(() => checkUpdate(false), 2500));
  setInterval(() => checkUpdate(false), 6 * 3600 * 1000);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
