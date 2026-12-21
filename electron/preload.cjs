// Puente seguro entre la interfaz web y Electron
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('capDesktop', {
  isDesktop: true,
  platform: process.platform,
  savePdf: (name, data) => ipcRenderer.invoke('cap:save-pdf', { name, data }),
  saveMany: (files) => ipcRenderer.invoke('cap:save-many', files),
  checkUpdate: () => ipcRenderer.invoke('cap:check-update'),
});
