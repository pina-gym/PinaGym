/* Jembatan aman antara halaman PinaGym dan program Windows (window.PinaDesktop). */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('PinaDesktop', {
  version: ipcRenderer.sendSync('version'),
  printers: () => ipcRenderer.invoke('printers'),
  btPorts: () => ipcRenderer.invoke('btPorts'),
  btSend: (port, data) => ipcRenderer.invoke('btSend', port, data),
  rawPrint: (name, data) => ipcRenderer.invoke('rawPrint', name, data),
  scanStart: port => ipcRenderer.invoke('scanStart', port),
  scanStop: () => ipcRenderer.invoke('scanStop'),
  backup: text => ipcRenderer.invoke('backup', text),
  update: (url, sha256) => ipcRenderer.invoke('update', url, sha256),
  openDataFolder: () => ipcRenderer.invoke('openDataFolder')
});
