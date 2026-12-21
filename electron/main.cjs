const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');

const DEFAULT_PORT = 8765;
let backendProcess = null;
let backendPort = DEFAULT_PORT;
let backendLogStream = null;

function log(...args) {
  console.log('[desktop]', ...args);
}

function getBackendPort() {
  const raw = process.env.SHOPMANAGEMENT_PORT;
  const n = raw ? Number(raw) : DEFAULT_PORT;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_PORT;
}

function waitForHealth(port, timeoutMs = 45000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get(
        { hostname: '127.0.0.1', port, path: '/health', timeout: 2000 },
        (res) => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            res.resume();
            resolve(true);
            return;
          }
          res.resume();
          retry();
        }
      );
      req.on('error', retry);
      req.on('timeout', () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Backend did not become healthy on port ${port} within ${timeoutMs}ms`));
        return;
      }
      setTimeout(tick, 500);
    };
    tick();
  });
}

function sqliteUrlFromPath(filePath) {
  return `sqlite:///${filePath.replace(/\\/g, '/')}`;
}

function resolveBackend(devBackendDir) {
  if (app.isPackaged) {
    const exe = path.join(process.resourcesPath, 'backend', 'shopmanagement-backend.exe');
    return { command: exe, args: [], cwd: path.dirname(exe) };
  }
  const candidates = [
    path.join(devBackendDir, '.venv-win', 'Scripts', 'python.exe'),
    path.join(devBackendDir, '.venv', 'Scripts', 'python.exe'),
  ];
  const pythonCmd = candidates.find((p) => fs.existsSync(p)) || process.env.PYTHON || 'python';
  const script = path.join(devBackendDir, 'run_desktop.py');
  return { command: pythonCmd, args: [script], cwd: devBackendDir };
}

function closeLogStream() {
  if (backendLogStream) {
    try {
      backendLogStream.end();
    } catch (_) {
      /* ignore */
    }
    backendLogStream = null;
  }
}

async function startBackend() {
  if (backendProcess) {
    return waitForHealth(backendPort, 10000);
  }

  backendPort = getBackendPort();
  process.env.SHOPMANAGEMENT_PORT = String(backendPort);
  process.env.SHOPMANAGEMENT_API_BASE = `http://127.0.0.1:${backendPort}`;

  const devBackendDir = path.resolve(__dirname, '..', '..', 'ShopManagement-backend');
  const userDataDir = app.getPath('userData');
  const dbPath = path.join(userDataDir, 'shopmanagement_local.db');
  const backend = resolveBackend(devBackendDir);

  if (!fs.existsSync(backend.command) && app.isPackaged) {
    throw new Error(`Bundled backend not found: ${backend.command}`);
  }
  if (!app.isPackaged && !fs.existsSync(path.join(devBackendDir, 'run_desktop.py'))) {
    throw new Error(`Backend launcher not found: ${path.join(devBackendDir, 'run_desktop.py')}`);
  }

  const useEnvDatabase = String(process.env.SHOPMANAGEMENT_USE_ENV_DATABASE || '').toLowerCase() === 'true';
  const env = {
    ...process.env,
    SHOPMANAGEMENT_HOST: '127.0.0.1',
    SHOPMANAGEMENT_PORT: String(backendPort),
    DATABASE_URL: useEnvDatabase
      ? (process.env.DATABASE_URL || sqliteUrlFromPath(dbPath))
      : (process.env.SHOPMANAGEMENT_DATABASE_URL || sqliteUrlFromPath(dbPath)),
    APP_ENV: process.env.APP_ENV || 'desktop',
  };

  fs.mkdirSync(userDataDir, { recursive: true });
  const logPath = path.join(userDataDir, 'backend.log');
  closeLogStream();
  backendLogStream = fs.createWriteStream(logPath, { flags: 'a' });
  backendLogStream.write(`\n--- Start ${new Date().toISOString()} (${backend.command}) port=${backendPort} ---\n`);

  log('Starting backend:', backend.command, backend.args.join(' '));
  log('Backend port:', backendPort);
  log('Database:', env.DATABASE_URL);
  log('Backend log:', logPath);

  const spawned = spawn(backend.command, backend.args, {
    cwd: backend.cwd,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
    detached: false,
  });
  backendProcess = spawned;

  let exitedEarly = null;
  spawned.stdout.on('data', (d) => {
    process.stdout.write(`[backend] ${d}`);
    if (backendLogStream) backendLogStream.write(d);
  });
  spawned.stderr.on('data', (d) => {
    process.stderr.write(`[backend] ${d}`);
    if (backendLogStream) backendLogStream.write(d);
  });
  spawned.on('error', (err) => {
    exitedEarly = err;
    if (backendLogStream) backendLogStream.write(`SPAWN ERROR: ${err.message}\n`);
  });
  spawned.on('exit', (code, signal) => {
    exitedEarly = new Error(`Backend exited early (code=${code}, signal=${signal}). See ${logPath}`);
    log(`Backend exited (code=${code}, signal=${signal})`);
    if (backendLogStream) backendLogStream.write(`EXIT code=${code} signal=${signal}\n`);
    if (backendProcess === spawned) {
      backendProcess = null;
    }
    closeLogStream();
  });

  let intervalId = null;
  let timeoutId = null;
  try {
    await Promise.race([
      waitForHealth(backendPort, 45000),
      new Promise((_, reject) => {
        intervalId = setInterval(() => {
          if (exitedEarly) {
            reject(exitedEarly);
          }
        }, 100);
        timeoutId = setTimeout(() => {
          reject(new Error(`Backend did not become healthy on port ${backendPort} within 45000ms. Log: ${logPath}`));
        }, 46000);
      }),
    ]);
  } catch (err) {
    stopBackend();
    throw err;
  } finally {
    if (intervalId) clearInterval(intervalId);
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function stopBackend() {
  const proc = backendProcess;
  backendProcess = null;
  if (proc) {
    try {
      proc.kill();
    } catch (_) {
      /* ignore */
    }
  }
  closeLogStream();
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (!app.isPackaged && devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.whenReady().then(async () => {
    try {
      await startBackend();
    } catch (err) {
      log('Backend startup failed:', err);
      dialog.showErrorBox(
        'Backend failed to start',
        `The local backend could not be started.\n\n${err.message}\n\nMake sure the backend is built (desktop packaging) or Python dependencies are installed (dev mode).`
      );
    }

    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    stopBackend();
    if (process.platform !== 'darwin') app.quit();
  });
  app.on('before-quit', stopBackend);
  app.on('quit', stopBackend);
}