// Compila y ejecuta tools/sample-entry.ts con esbuild (para ejecutarlo en Node sin navegador).
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outfile = path.join(root, '.tmp', `samples-${Date.now()}.mjs`);

try {
  await build({
    entryPoints: [path.join(root, 'tools', 'sample-entry.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    logLevel: 'warning',
    // Permite importar imágenes con ?inline (como hace Vite) y las incrusta como data URL
    plugins: [
      {
        name: 'inline-assets',
        setup(b) {
          b.onResolve({ filter: /\?inline$/ }, (args) => ({
            path: path.resolve(args.resolveDir, args.path.replace(/\?inline$/, '')),
            namespace: 'inline-asset',
          }));
          b.onLoad({ filter: /.*/, namespace: 'inline-asset' }, (args) => {
            const ext = path.extname(args.path).slice(1);
            const mime = ext === 'png' ? 'image/png' : ext === 'svg' ? 'image/svg+xml' : 'application/octet-stream';
            const data = fs.readFileSync(args.path).toString('base64');
            return { contents: `export default ${JSON.stringify(`data:${mime};base64,${data}`)};`, loader: 'js' };
          });
        },
      },
    ],
  });
  process.chdir(root);
  await import(pathToFileURL(outfile).href);
} finally {
  fs.rmSync(outfile, { force: true });
}
