// Preload bridge: the only Node access the page gets. Exposes window.store
// (synchronous, via sendSync) so js/core.js can keep its synchronous load()/save()
// without nodeIntegration. Main process owns the actual file I/O.
const { ipcRenderer } = require('electron');

window.store = {
  load() {
    try { return ipcRenderer.sendSync('store:load'); } catch (e) { return null; }
  },
  save(payload) {
    try { return ipcRenderer.sendSync('store:save', payload) === true; } catch (e) { return false; }
  },
  backupCorrupt(raw) {
    try { ipcRenderer.sendSync('store:backupCorrupt', raw); } catch (e) {}
  },
};
