const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('educode', {
  listPorts: () => ipcRenderer.invoke('ports:list'),
  upload: (code, port) => ipcRenderer.invoke('upload', { code, port }),
  saveProject: (json) => ipcRenderer.invoke('project:save', json),
  openProject: () => ipcRenderer.invoke('project:open'),
  installDriver: () => ipcRenderer.invoke('driver:install'),
  onLog: (cb) => ipcRenderer.on('log', (_e, line) => cb(line))
});
