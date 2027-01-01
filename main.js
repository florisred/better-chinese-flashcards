const { app, BrowserWindow, ipcMain, dialog } = require('electron');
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

// True only after a load found an existing data file it could not read.
// Saves are refused while this is set, so starter-deck state cannot
// overwrite the unreadable file. Reset on a later successful load.
let loadFailed = false;

ipcMain.on('store:load', (event) => {
  let result = null;
  try {
    const file = dataFile();
    if (fs.existsSync(file)) {
      result = fs.readFileSync(file, 'utf8');
      loadFailed = false;
    }
  } catch (e) {
    // A missing file is handled above by existsSync, so this catch only
    // runs when a data file exists but cannot be read. That is not a
    // first launch: log it, warn the user, and refuse later saves
    // instead of letting the renderer seed and overwrite the real data.
    console.error('store:load failed to read saved data:', e);
    loadFailed = true;
    dialog.showErrorBox(
      'Saved progress could not be read',
      'Your saved progress could not be read. It has not been changed. Close the app and try again.'
    );
  } finally {
    event.returnValue = result;
  }
});

ipcMain.on('store:save', (event, payload) => {
  let result = false;
  try {
    if (loadFailed) return; // Do not write, copy, or rename any file.
    if (typeof payload !== 'string') return;
    try { JSON.parse(payload); } catch (e) { console.error('store:save rejected invalid JSON payload:', e); return; } // never write invalid JSON
    const file = dataFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (fs.existsSync(file)) { try { fs.copyFileSync(file, file + '.bak'); } catch (e) { console.error('store:save failed to copy previous file to .bak:', e); } }
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, file);
    result = true;
  } catch (e) { console.error('store:save failed:', e); /* renderer falls back to its secondary store */ }
  finally {
    event.returnValue = result;
  }
});

ipcMain.on('store:backupCorrupt', (event, raw) => {
  let result = false;
  try {
    if (typeof raw !== 'string') return;
    fs.writeFileSync(dataFile() + '.corrupt-' + Date.now() + '.json', raw, 'utf8');
    result = true;
  } catch (e) { console.error('store:backupCorrupt failed:', e); /* result stays false */ }
  finally {
    event.returnValue = result;
  }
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
