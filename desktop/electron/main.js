// Desktop shell: runs the Next.js app inside Electron, keeps the data on this computer,
// and shows the daily reminders. Code runs with the compilers installed on this computer.
const { app, BrowserWindow, Notification, dialog, ipcMain, session, shell } = require('electron');
const http = require('http');
const path = require('path');

// A fixed port keeps the browser storage origin stable between launches.
const PORT = 47831;
let mainWindow = null;
let timers = [];

// Apps opened from Finder get a short PATH, so add the usual compiler folders.
const EXTRA_PATH = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'];
process.env.PATH = EXTRA_PATH.concat((process.env.PATH || '').split(path.delimiter)).join(path.delimiter);

async function startServer() {
  process.env.LLD_DATA_DIR = app.getPath('userData');
  const next = require('next');
  const nextApp = next({ dev: false, dir: path.join(__dirname, '..') });
  await nextApp.prepare();
  const handler = nextApp.getRequestHandler();
  const server = http.createServer((req, res) => handler(req, res));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, '127.0.0.1', resolve);
  });
}

function showWindow() {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
    return;
  }
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    backgroundColor: '#0d1117',
    title: 'LLD Daily',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  mainWindow.loadURL('http://127.0.0.1:' + PORT);
}

// The page sends the full list of upcoming reminders. We replace all timers each time.
function scheduleReminders(list) {
  for (const timer of timers) clearTimeout(timer);
  timers = [];
  const now = Date.now();
  for (const item of list) {
    const wait = item.at - now;
    if (wait <= 0) continue;
    timers.push(setTimeout(() => {
      const notification = new Notification({ title: item.title, body: item.body });
      notification.on('click', showWindow);
      notification.show();
    }, wait));
  }
}

app.whenReady().then(async () => {
  // allow the microphone for voice teach-backs
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(permission === 'media');
  });
  ipcMain.on('lld:schedule', (event, list) => scheduleReminders(list));
  ipcMain.on('lld:login', (event, on) => app.setLoginItemSettings({ openAtLogin: !!on }));
  try {
    await startServer();
  } catch (e) {
    dialog.showErrorBox('LLD Daily could not start', 'Port ' + PORT + ' is busy or the server failed: ' + e.message);
    app.quit();
    return;
  }
  showWindow();
});

app.on('activate', showWindow);
// On macOS the app stays alive after the window closes so reminders keep firing.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
