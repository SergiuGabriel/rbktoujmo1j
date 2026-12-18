// Acte — puntea sigură dintre interfață și sistem
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  version: () => ipcRenderer.invoke('version'),
  get: (key) => ipcRenderer.invoke('store:get', key),
  set: (key, val) => ipcRenderer.invoke('store:set', key, val),
  savePdf: (name, folder, bytes) => ipcRenderer.invoke('pdf:save', { name, folder, bytes }),
  bnr: () => ipcRenderer.invoke('bnr'),
  exportBackup: (data) => ipcRenderer.invoke('backup:export', data),
  importBackup: () => ipcRenderer.invoke('backup:import'),
  openDocs: () => ipcRenderer.invoke('open:docs'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onMenu: (fn) => ipcRenderer.on('menu', (_e, cmd) => fn(cmd)),
  onUpdate: (fn) => ipcRenderer.on('update', (_e, info) => fn(info)),
  onUpdateProgress: (fn) => ipcRenderer.on('update-progress', (_e, p) => fn(p)),
});
