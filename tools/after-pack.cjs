// Hook de electron-builder: sustituye el .exe de Electron por un lanzador que
// arranca Electron con --no-sandbox (ver tools/launcher.cs).
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const dir = context.appOutDir;
  const exeName = `${context.packager.appInfo.productFilename}.exe`;
  const current = path.join(dir, exeName);
  const real = path.join(dir, 'CAP Prof Electron.exe');
  const launcher = path.join(__dirname, '..', 'build', 'CAP-Prof-Launcher.exe');

  if (!fs.existsSync(real) && fs.existsSync(current)) {
    fs.renameSync(current, real);
  }
  if (!fs.existsSync(launcher)) {
    throw new Error(`Falta el lanzador: ${launcher}. Ejecuta tools/build-launcher.ps1`);
  }
  fs.copyFileSync(launcher, current);
};
