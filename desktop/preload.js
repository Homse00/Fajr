// Bryggan mellan FAJR-sidan och Windows-appen. Sidan ser bara window.fajrDesktop
// (se src/services/desktop/desktop.ts), inget annat från Node eller Electron.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fajrDesktop', {
  isDesktop: true,
  platform: process.platform,
  showWindow: () => ipcRenderer.send('fajr:show'),
  onStopSound: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('fajr:stop-sound', handler);
    return () => ipcRenderer.removeListener('fajr:stop-sound', handler);
  },
});
