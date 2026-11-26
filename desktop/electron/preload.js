const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lld', {
  schedule: list => ipcRenderer.send('lld:schedule', list),
  setLaunchAtLogin: on => ipcRenderer.send('lld:login', on),
});
