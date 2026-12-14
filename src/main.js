const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

const FQBN = 'arduino:avr:nano:cpu=atmega328old'; // Arduino Nano, ATmega328P (stari bootloader)

let win;

function toolsDir() {
  return app.isPackaged ? path.join(process.resourcesPath, 'tools') : path.join(__dirname, '..', 'tools');
}
function cliPath() {
  const p = path.join(toolsDir(), process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli');
  return fs.existsSync(p) ? p : 'arduino-cli';
}
function cliEnv() {
  const data = path.join(toolsDir(), 'arduino-data');
  const env = { ...process.env, ARDUINO_UPDATER_ENABLE_NOTIFICATION: 'false' };
  if (fs.existsSync(data)) {
    env.ARDUINO_DIRECTORIES_DATA = data;
    env.ARDUINO_DIRECTORIES_USER = path.join(app.getPath('userData'), 'arduino-user');
    env.ARDUINO_DIRECTORIES_DOWNLOADS = path.join(os.tmpdir(), 'educode-dl');
  }
  return env;
}

function runCli(args, onLine) {
  return new Promise((resolve) => {
    let out = '';
    let child;
    try {
      child = spawn(cliPath(), args, { env: cliEnv(), windowsHide: true });
    } catch (e) {
      return resolve({ code: -1, out: String(e) });
    }
    const feed = (d) => {
      const s = d.toString();
      out += s;
      if (onLine) s.split(/\r?\n/).forEach((l) => l && onLine(l));
    };
    child.stdout.on('data', feed);
    child.stderr.on('data', feed);
    child.on('error', (e) => {
      const msg = e.code === 'ENOENT' ? 'Orodje arduino-cli ni najdeno.' : String(e);
      if (onLine) onLine(msg);
      resolve({ code: -1, out: out + msg });
    });
    child.on('close', (code) => resolve({ code, out }));
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'EduCode',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

ipcMain.handle('ports:list', async () => {
  const r = await runCli(['board', 'list', '--format', 'json']);
  if (r.code !== 0) return { ok: false, error: r.out.trim(), ports: [] };
  let data;
  try { data = JSON.parse(r.out); } catch { return { ok: false, error: 'Neveljaven odgovor arduino-cli.', ports: [] }; }
  const list = Array.isArray(data) ? data : data.detected_ports || [];
  const ports = list
    .map((e) => e.port || e)
    .filter((p) => p && (p.protocol === 'serial' || !p.protocol))
    .map((p) => ({ address: p.address, label: p.label || p.address }));
  return { ok: true, ports };
});

ipcMain.handle('upload', async (_e, { code, port }) => {
  const log = (l) => win && win.webContents.send('log', l);
  if (!/^(COM\d+|\/dev\/[\w.\-]+)$/.test(port || '')) return { ok: false, error: 'Izberi vrata (COM).' };
  const root = path.join(os.tmpdir(), 'educode-build');
  const sketchDir = path.join(root, 'educode_sketch');
  const buildDir = path.join(root, 'build');
  fs.mkdirSync(sketchDir, { recursive: true });
  fs.writeFileSync(path.join(sketchDir, 'educode_sketch.ino'), code, 'utf8');

  log('▶ Prevajam kodo …');
  const c = await runCli(['compile', '--fqbn', FQBN, '--build-path', buildDir, sketchDir], log);
  if (c.code !== 0) return { ok: false, error: 'Prevajanje ni uspelo.' };

  log('▶ Nalagam na ' + port + ' …');
  const u = await runCli(['upload', '-p', port, '--fqbn', FQBN, '--build-path', buildDir, sketchDir], log);
  if (u.code !== 0) {
    return { ok: false, error: 'Nalaganje ni uspelo. Preveri kabel, vrata in da je izbran stari bootloader.' };
  }
  return { ok: true };
});

ipcMain.handle('project:save', async (_e, json) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Shrani projekt',
    defaultPath: 'projekt.educode',
    filters: [{ name: 'EduCode projekt', extensions: ['educode'] }]
  });
  if (r.canceled || !r.filePath) return { ok: false };
  fs.writeFileSync(r.filePath, json, 'utf8');
  return { ok: true, path: r.filePath };
});

ipcMain.handle('project:open', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Odpri projekt',
    properties: ['openFile'],
    filters: [{ name: 'EduCode projekt', extensions: ['educode'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { ok: false };
  return { ok: true, json: fs.readFileSync(r.filePaths[0], 'utf8') };
});

ipcMain.handle('driver:install', async () => {
  const p = path.join(toolsDir(), 'drivers', 'CH341SER.EXE');
  if (!fs.existsSync(p)) return { ok: false, error: 'Namestitveni program gonilnika ni priložen.' };
  const err = await shell.openPath(p);
  return err ? { ok: false, error: err } : { ok: true };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
