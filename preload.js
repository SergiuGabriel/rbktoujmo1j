// Acte — puntea sigură dintre site (contul tău) și Mac: salvare PDF în Documente › Acte, meniu, actualizări
const { contextBridge, ipcRenderer } = require('electron');

const ok = location.protocol === 'file:' || (location.origin === 'https://afterwedd.com' && location.pathname.startsWith('/acte/'));
if (ok) {
  contextBridge.exposeInMainWorld('native', {
    version: () => ipcRenderer.invoke('version'),
    savePdf: (name, folder, bytes) => ipcRenderer.invoke('pdf:save', { name, folder, bytes }),
    exportBackup: (data) => ipcRenderer.invoke('backup:export', data),
    openDocs: () => ipcRenderer.invoke('open:docs'),
    localData: () => ipcRenderer.invoke('local:data'),
    localDone: () => ipcRenderer.invoke('local:done'),
    retry: () => ipcRenderer.invoke('retry'),
    installUpdate: () => ipcRenderer.invoke('update:install'),
    onMenu: (fn) => ipcRenderer.on('menu', (_e, cmd) => fn(cmd)),
    onUpdateReady: (fn) => ipcRenderer.on('update-ready', (_e, info) => fn(info)),
    onUpdateError: (fn) => ipcRenderer.on('update-error', (_e, msg) => fn(msg)),
  });
}
