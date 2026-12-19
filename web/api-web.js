// Acte — legătura dintre interfață și server (site) sau aplicația de Mac (window.native)
(function () {
  const N = window.native || null;
  const base = new URL('.', location.href).href;
  async function call(a, body) {
    const r = await fetch(base + 'api.php?a=' + a, body === undefined ? { credentials: 'same-origin', cache: 'no-store' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Acte': '1' }, body: JSON.stringify(body) });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
    if (!r.ok) { const e = new Error((j && j.error) || ('Eroare ' + r.status)); e.status = r.status; throw e; }
    return j;
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function download(name, blob) {
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  window.api = {
    native: N,
    version: async () => (N ? await N.version() : (document.querySelector('meta[name=acte-version]')?.content || '')),
    me: () => call('me'),
    join: (invite) => call('join', { invite }),
    setup: (key, name) => call('setup', { key, name }),
    logout: () => call('logout', {}),
    get: async (k) => (k === 'setari' ? call('settings') : null),
    set: async (k, v) => (k === 'setari' ? call('settings', v) : null),
    listClients: () => call('clients'),
    putClient: (c) => call('client', c),
    delClient: (id) => call('client', { id, _delete: 1 }),
    bnr: () => call('bnr'),
    anaf: (cui) => call('anaf', { cui }),
    users: () => call('users'),
    addUser: (name) => call('user_add', { name }),
    invite: (user) => call('invite', user ? { user } : {}),
    revoke: (user, restore) => call('user_revoke', { user, restore: restore ? 1 : 0 }),
    devicesOut: () => call('devices_out', {}),
    async savePdf(name, folder, bytes) {
      if (N) return N.savePdf(name, folder, bytes);
      const blob = new Blob([bytes], { type: 'application/pdf' });
      if (isIOS && navigator.canShare) {
        const f = new File([blob], name, { type: 'application/pdf' });
        if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return { folder: 'share' }; } catch (e) { if (e.name === 'AbortError') throw new Error('anulat'); } }
      }
      download(name, blob); return { folder: 'Descărcări' };
    },
    async exportBackup(data) {
      const d = new Date(), s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (N && N.exportBackup) return N.exportBackup(data);
      const name = 'Acte backup ' + s + '.json';
      download(name, new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })); return name;
    },
    importBackup: () => new Promise((res, rej) => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = async () => { const f = i.files[0]; if (!f) return res(null); try { res(JSON.parse(await f.text())); } catch (e) { rej(e); } };
      i.click();
    }),
    openDocs: () => (N ? N.openDocs() : null),
    localData: () => (N && N.localData ? N.localData() : null),
    onMenu: (fn) => N && N.onMenu && N.onMenu(fn),
    onUpdateReady: (fn) => N && N.onUpdateReady && N.onUpdateReady(fn),
    onUpdateError: (fn) => N && N.onUpdateError && N.onUpdateError(fn),
    installUpdate: () => (N ? N.installUpdate() : null),
  };
})();
