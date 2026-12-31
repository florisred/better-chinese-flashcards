// Preload bridge: the only Node access the page gets. Exposes window.store
// (synchronous, via sendSync) so js/core.js can keep its synchronous load()/save()
// without nodeIntegration. Main process owns the actual file I/O.
// With contextIsolation: true, direct window assignments run in the preload's
// own window and are invisible to the page, so expose via contextBridge.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('store', {
  load() {
    try { return ipcRenderer.sendSync('store:load'); } catch (e) { console.error('store.load failed:', e); return null; }
  },
  save(payload) {
    try { return ipcRenderer.sendSync('store:save', payload) === true; } catch (e) { console.error('store.save failed:', e); return false; }
  },
  backupCorrupt(raw) {
    try { ipcRenderer.sendSync('store:backupCorrupt', raw); } catch (e) { console.error('store.backupCorrupt failed:', e); }
  },
});
