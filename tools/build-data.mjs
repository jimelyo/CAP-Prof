// Parsea los TXT oficiales del CAP (carpeta fuentes/) y genera src/data/questions.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fuentes = path.join(root, 'fuentes');

function parseFile(file) {
  let text = fs.readFileSync(file, 'utf8');
  text = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const blocks = text.split(/^COD:\s*/gm).slice(1);
  const out = [];
  for (const block of blocks) {
    const paras = block.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    if (!paras.length) continue;
    const cod = paras[0].split('\n')[0].trim();
    // restaurar saltos de línea internos dentro de cada párrafo
    const body = paras.slice(1).map((p) => p.replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim());
    const respIdx = body.findIndex((p) => /^RESPUESTA\s*:/i.test(p));
    if (respIdx < 0) { console.warn('Sin respuesta', file, cod); continue; }
    const before = body.slice(0, respIdx);
    // Opciones: últimas 4 entradas que empiezan por A, B, C, D
    let opts = [];
    let qParts = before;
    if (before.length >= 5) {
      const cand = before.slice(-4);
      if (/^A[\s.]/.test(cand[0]) && /^B[\s.]/.test(cand[1]) && /^C[\s.]/.test(cand[2]) && /^D[\s.]/.test(cand[3])) {
        opts = cand.map((c) => c.replace(/^[A-D][\s.]+/, '').trim());
        qParts = before.slice(0, -4);
      }
    }
    if (opts.length !== 4) { console.warn('Opciones raras', file, cod, before.length); continue; }
    const ansM = body[respIdx].match(/^RESPUESTA\s*:\s*([A-D])/i);
    const answer = ansM ? 'ABCD'.indexOf(ansM[1].toUpperCase()) : -1;
    if (answer < 0) { console.warn('Respuesta rara', file, cod); continue; }
    const norma = (body.find((p) => /^NORMA\s*:/i.test(p)) || '').replace(/^NORMA\s*:\s*/i, '').trim();
    const ref = (body.find((p) => /^REFERENCIA DOCTRINAL\s*:/i.test(p)) || '').replace(/^REFERENCIA DOCTRINAL\s*:\s*/i, '').trim();
    out.push({ cod, q: qParts.join(' '), opts, answer, norma, ref });
  }
  return out;
}

const files = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.toLowerCase().endsWith('.txt')) files.push(p);
  }
}
walk(fuentes);
files.sort();

const rows = [];
for (const f of files) {
  const rel = path.relative(fuentes, f).split(path.sep).join('/');
  const qs = parseFile(f);
  console.log(rel, qs.length);
  for (const q of qs) rows.push({ ...q, f: rel });
}
fs.mkdirSync(path.join(root, 'src/data'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/data/questions.json'), JSON.stringify(rows));
console.log('TOTAL', rows.length);
