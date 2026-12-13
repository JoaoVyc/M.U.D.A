/* Monta a pasta www/ (usada pelo APK e pelo GitHub Pages) a partir do código do app.
   Também gera os ícones PNG a partir do SVG. Uso: npm run build */
import { cp, mkdir, rm, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'www');
const ENTRIES = ['index.html', 'pitch.html', 'apresentacao.html', 'manifest.json', 'sw.js', 'css', 'js', 'assets'];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const entry of ENTRIES) {
  await cp(path.join(root, entry), path.join(out, entry), { recursive: true });
}

/* Ícones PNG (o manifesto do PWA e o Android pedem PNG) */
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('sharp não instalado: ícones PNG não gerados.'); }
if (sharp) {
  const icon = await readFile(path.join(root, 'assets/icon.svg'));
  const maskable = await readFile(path.join(root, 'assets/icon-maskable.svg'));
  const png = (svg, size, file) => sharp(svg, { density: 512 }).resize(size, size).png().toFile(path.join(out, 'assets', file));
  await png(icon, 192, 'icon-192.png');
  await png(icon, 512, 'icon-512.png');
  await png(maskable, 512, 'icon-maskable-512.png');
}

console.log(`www/ pronta${existsSync(path.join(out, 'assets/icon-512.png')) ? ' (com ícones PNG)' : ''}.`);
