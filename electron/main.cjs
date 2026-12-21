// Proceso principal de Electron (app de escritorio Windows)
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');
const fs = require('node:fs');

let mainWindow = null;

// En algunos Windows 10 (22H2) y Windows 11, Chromium no puede iniciar sus procesos
// aislados (sandbox): la app se cierra al instante (código 0x80000003) antes de cargar
// la interfaz. La app solo muestra contenido local propio, sin conexión externa, así
// que en Windows se arranca con --no-sandbox. El interruptor debe ir en la línea de
// comandos: en el paquete de Windows lo pone el lanzador "CAP Prof.exe"; si el proceso
// de Electron se inicia directamente sin el interruptor, se relanza una vez con él.
const relaunchedWithoutSandbox = process.argv.includes('--cap-sandbox-off');
let relaunching = false;
let quitting = false;

function relaunchArgs(extra) {
  // En la versión portable, relanzar el .exe portable (no el ejecutable temporal extraído)
  const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (portableExe) return { execPath: portableExe, args: [...process.argv.slice(1), ...extra] };
  return { args: [...process.argv.slice(1), ...extra] };
}

function relaunchWithoutSandbox(reason) {
  if (relaunching || quitting || relaunchedWithoutSandbox) return;
  relaunching = true;
  try {
    const log = path.join(app.getPath('userData'), 'inicio-sin-sandbox.txt');
    fs.appendFileSync(log, `${new Date().toISOString()} ${reason}\n`);
  } catch {
    // sin permisos para el registro: no es crítico
  }
  app.relaunch(relaunchArgs(['--no-sandbox', '--cap-sandbox-off']));
  app.exit(0);
}

// Actualización automática desde las releases de GitHub (solo versión instalada con el Setup)
let autoUpdateReady = false;
let updateWaiters = [];

function resolveUpdateWaiters(result) {
  const waiters = updateWaiters;
  updateWaiters = [];
  for (const fn of waiters) fn(result);
}

function setupAutoUpdate() {
  // La versión portable no admite actualización automática
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_FILE) return;
  autoUpdateReady = true;

  const log = (msg) => {
    try {
      fs.appendFileSync(path.join(app.getPath('userData'), 'actualizaciones.log'), `${new Date().toISOString()} ${msg}\n`);
    } catch {
      // sin permisos para el registro: no es crítico
    }
  };

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => log('buscando actualización'));
  autoUpdater.on('update-not-available', (info) => {
    log(`sin novedades (última: ${info && info.version})`);
    resolveUpdateWaiters({ status: 'not-available', version: info && info.version });
  });
  autoUpdater.on('update-available', (info) => {
    log(`nueva versión ${info.version}: descargando`);
    resolveUpdateWaiters({ status: 'available', version: info.version });
  });
  autoUpdater.on('update-downloaded', async (info) => {
    log(`versión ${info.version} descargada`);
    if (relaunching || quitting) return;
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Actualización de CAP Prof',
      message: `Ya está disponible la versión ${info.version} de CAP Prof.`,
      detail: 'Se ha descargado y se instalará al cerrar la app. También puedes reiniciar ahora para aplicarla.',
      buttons: ['Reiniciar ahora', 'Más tarde'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) {
      quitting = true;
      autoUpdater.quitAndInstall(false, true);
    }
  });
  autoUpdater.on('error', (err) => {
    const msg = err && err.message ? err.message : String(err);
    log(`error: ${msg}`);
    resolveUpdateWaiters({ status: 'error', message: msg });
  });

  // Comprobar al arrancar (con un pequeño margen para que la ventana cargue antes)
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch((err) => {
      const msg = err && err.message ? err.message : String(err);
      log(`error al buscar: ${msg}`);
      resolveUpdateWaiters({ status: 'error', message: msg });
    });
  }, 4000);
}

// Botón "Buscar actualización": comprueba ahora y responde a la interfaz
ipcMain.handle('cap:check-update', async () => {
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_FILE) {
    return { status: 'unsupported', message: 'Solo está disponible en la versión instalada de Windows.' };
  }
  if (!autoUpdateReady) {
    return { status: 'unsupported', message: 'La actualización automática no está disponible.' };
  }
  return await new Promise((resolve) => {
    const finish = (result) => {
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      updateWaiters = updateWaiters.filter((fn) => fn !== finish);
      resolve({ status: 'error', message: 'tiempo de espera agotado' });
    }, 30000);
    updateWaiters.push(finish);
    autoUpdater.checkForUpdates().catch((err) => {
      const msg = err && err.message ? err.message : String(err);
      updateWaiters = updateWaiters.filter((fn) => fn !== finish);
      finish({ status: 'error', message: msg });
    });
  });
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 880,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: '#f4f6fb',
    title: 'CAP Prof',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  // Si la interfaz no llega a cargar o se cae al inicio, reintentar sin sandbox
  let loaded = false;
  const watchdog = setTimeout(() => {
    if (!loaded) relaunchWithoutSandbox('la ventana no cargó en 15 s');
  }, 15000);
  mainWindow.webContents.once('did-finish-load', () => {
    loaded = true;
    clearTimeout(watchdog);
  });
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    clearTimeout(watchdog);
    if (quitting) return;
    if (details.reason === 'launch-failed' || details.reason === 'crashed' || details.reason === 'oom') {
      relaunchWithoutSandbox(`render-process-gone: ${details.reason} (${details.exitCode})`);
    }
  });

  // Los enlaces externos se abren en el navegador
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.on('child-process-gone', (_event, details) => {
  if (quitting) return;
  if (details.reason === 'launch-failed' || details.reason === 'crashed') {
    relaunchWithoutSandbox(`child-process-gone: ${details.type} ${details.reason}`);
  }
});

app.on('before-quit', () => {
  quitting = true;
});

app.whenReady().then(() => {
  if (process.platform === 'win32' && !process.argv.includes('--no-sandbox')) {
    relaunching = true;
    app.relaunch(relaunchArgs(['--no-sandbox']));
    app.exit(0);
    return;
  }
  createWindow();
  setupAutoUpdate();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Guarda un PDF: muestra el diálogo "Guardar como"
ipcMain.handle('cap:save-pdf', async (_event, payload) => {
  try {
    const { name, data } = payload || {};
    if (!name || !data) return { ok: false, error: 'Datos no válidos' };
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Guardar examen en PDF',
      defaultPath: path.join(app.getPath('documents'), name),
      filters: [{ name: 'Documento PDF', extensions: ['pdf'] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    fs.writeFileSync(filePath, Buffer.from(data));
    return { ok: true, path: filePath };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});

// Guarda varios PDF en una carpeta elegida por el usuario
ipcMain.handle('cap:save-many', async (_event, files) => {
  try {
    if (!Array.isArray(files) || files.length === 0) return { ok: false, error: 'Datos no válidos' };
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Elegir carpeta para guardar los PDF',
      properties: ['openDirectory', 'createDirectory'],
    });
    if (canceled || !filePaths || !filePaths[0]) return { ok: false, canceled: true };
    const dir = filePaths[0];
    const saved = [];
    for (const f of files) {
      if (!f || !f.name || !f.data) continue;
      const safe = String(f.name).replace(/[\\/:*?"<>|]/g, '-');
      const target = path.join(dir, safe);
      fs.writeFileSync(target, Buffer.from(f.data));
      saved.push(target);
    }
    return { ok: true, dir, saved };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});
