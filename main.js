const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

// Persistent storage: one JSON file in the app's userData folder
// (e.g. ~/Library/Application Support/Better Chinese Flashcards/data.json).
// This survives profile/browser-profile wipes, is inspectable and back-up-able,
// and avoids localStorage's opaque, capped, profile-bound storage. Writes are
// atomic (tmp file + rename) and the previous file is kept as data.json.bak,
// so a crash mid-save cannot corrupt the last good state. No database needed:
// the app keeps a single state object, and a JSON file preserves its shape
// exactly, including for the existing backup export/import.
function dataFile() { return path.join(app.getPath('userData'), 'data.json'); }

ipcMain.on('store:load', (event) => {
  event.returnValue = null;
  try {
    const file = dataFile();
    if (fs.existsSync(file)) event.returnValue = fs.readFileSync(file, 'utf8');
  } catch (e) {
    // Expected, not logged: on first run there is no data file yet, and
    // an unreadable file likewise falls back to the renderer seeding.
    // Logging this would report every first launch as an error.
  }
});

ipcMain.on('store:save', (event, payload) => {
  event.returnValue = false;
  if (typeof payload !== 'string') return;
  try { JSON.parse(payload); } catch (e) { console.error('store:save rejected invalid JSON payload:', e); return; } // never write invalid JSON
  try {
    const file = dataFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (fs.existsSync(file)) { try { fs.copyFileSync(file, file + '.bak'); } catch (e) { console.error('store:save failed to copy previous file to .bak:', e); } }
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, file);
    event.returnValue = true;
  } catch (e) { console.error('store:save failed:', e); /* renderer falls back to its secondary store */ }
});

ipcMain.on('store:backupCorrupt', (event, raw) => {
  event.returnValue = false;
  if (typeof raw !== 'string') return;
  try {
    fs.writeFileSync(dataFile() + '.corrupt-' + Date.now() + '.json', raw, 'utf8');
    event.returnValue = true;
  } catch (e) { console.error('store:backupCorrupt failed:', e); /* returnValue stays false */ }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 820,
    minWidth: 640,
    minHeight: 520,
    title: 'Better Chinese Flashcards',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      // Page has no Node access; the preload bridge (window.store) is the
      // only storage channel, talking to the main process over IPC.
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('closed', () => { if (app) app.quit(); });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
