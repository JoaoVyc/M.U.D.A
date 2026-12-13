/* Ajusta o projeto Android gerado pelo Capacitor (rode depois de "npx cap add android"):
   - permissões: microfone (legenda e radar), localização (SOS), vibração;
   - consultas de pacote para o motor de voz e o reconhecedor de fala (Android 11+);
   - ícones do app a partir de assets/icon.svg e assets/icon-maskable.svg;
   - tela cheia só na vertical não é forçada (tablet e celular deitado funcionam). */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const res = path.join(root, 'android/app/src/main/res');
const manifestPath = path.join(root, 'android/app/src/main/AndroidManifest.xml');

/* ---------- Manifesto ---------- */
let manifest = await readFile(manifestPath, 'utf8');
const PERMISSIONS = [
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.VIBRATE',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
];
const missing = PERMISSIONS.filter((p) => !manifest.includes(`"${p}"`));
const QUERIES = `
    <queries>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="https" /></intent>
        <intent><action android:name="android.intent.action.DIAL" /></intent>
    </queries>`;
const additions = missing.map((p) => `    <uses-permission android:name="${p}" />`).join('\n')
  + (manifest.includes('<queries>') ? '' : QUERIES);
manifest = manifest.replace(/<\/manifest>\s*$/, `${additions}\n</manifest>\n`);
await writeFile(manifestPath, manifest);
console.log(`Manifesto: ${missing.length} permissões adicionadas.`);

/* ---------- Ícones ---------- */
const sharp = (await import('sharp')).default;
const icon = await readFile(path.join(root, 'assets/icon.svg'));
const maskable = await readFile(path.join(root, 'assets/icon-maskable.svg'));
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [name, scale] of Object.entries(DENSITIES)) {
  const dir = path.join(res, `mipmap-${name}`);
  await mkdir(dir, { recursive: true });
  const legacy = Math.round(48 * scale);
  const adaptive = Math.round(108 * scale);
  await sharp(icon, { density: 512 }).resize(legacy, legacy).png().toFile(path.join(dir, 'ic_launcher.png'));
  await sharp(icon, { density: 512 }).resize(legacy, legacy).png().toFile(path.join(dir, 'ic_launcher_round.png'));
  // Primeiro plano do ícone adaptável: símbolo dentro da zona segura (66 de 108 dp)
  await sharp(maskable, { density: 512 }).resize(adaptive, adaptive).png().toFile(path.join(dir, 'ic_launcher_foreground.png'));
}
const colorFile = path.join(res, 'values/ic_launcher_background.xml');
await writeFile(colorFile, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFD400</color>\n</resources>\n');
console.log('Ícones do Android gerados.');

/* ---------- Tela de abertura: azul-marinho com o símbolo do MUDA ---------- */
const NAVY = { r: 13, g: 27, b: 61, alpha: 1 };
for (const dir of (await readdir(res)).filter((d) => d.startsWith('drawable'))) {
  const file = path.join(res, dir, 'splash.png');
  let meta;
  try { meta = await sharp(file).metadata(); } catch { continue; }
  const logo = Math.round(Math.min(meta.width, meta.height) * 0.28);
  const mark = await sharp(icon, { density: 512 }).resize(logo, logo).png().toBuffer();
  const canvas = await sharp({ create: { width: meta.width, height: meta.height, channels: 4, background: NAVY } })
    .composite([{ input: mark, gravity: 'center' }]).png().toBuffer();
  await writeFile(file, canvas);
}
const stylesPath = path.join(res, 'values/styles.xml');
let styles = await readFile(stylesPath, 'utf8');
if (!styles.includes('windowSplashScreenBackground')) {
  styles = styles.replace(
    '<item name="android:background">@drawable/splash</item>',
    `<item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">#0D1B3D</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>`,
  );
  await writeFile(stylesPath, styles);
}
const colorsPath = path.join(res, 'values/colors.xml');
try {
  let colors = await readFile(colorsPath, 'utf8');
  colors = colors.replace(/(name="colorPrimary">)[^<]+/, '$1#0D1B3D').replace(/(name="colorPrimaryDark">)[^<]+/, '$1#0D1B3D').replace(/(name="colorAccent">)[^<]+/, '$1#FFD400');
  await writeFile(colorsPath, colors);
} catch { /* sem colors.xml */ }
console.log('Tela de abertura ajustada.');
