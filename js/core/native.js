/* Ponte com o aplicativo Android (Capacitor).
   No navegador nada disto roda: o app usa as APIs da web.
   No APK, a WebView do Android não tem voz nem reconhecimento de fala
   (a Web Speech API não funciona dentro dela), então usamos plugins nativos:
   TextToSpeech, SpeechRecognition, Haptics, KeepAwake, Filesystem, Share e App. */

/** true quando o app roda dentro do APK. */
export function isNative() {
  const cap = window.Capacitor;
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') return cap.isNativePlatform();
  return typeof cap.getPlatform === 'function' && cap.getPlatform() !== 'web';
}

let core = null;
const cache = {};

/** Devolve o plugin nativo pelo nome registrado, ou null no navegador. */
export async function plugin(name) {
  if (!isNative()) return null;
  if (cache[name]) return cache[name];
  core = core || import('../vendor/capacitor-core.js');
  const { registerPlugin } = await core;
  const proxy = registerPlugin(name);
  // O proxy do Capacitor responde a qualquer método, inclusive "then": se fosse
  // devolvido direto por esta função async, o JavaScript o trataria como promessa.
  cache[name] = new Proxy({}, { get: (_, key) => (key === 'then' ? undefined : proxy[key]) });
  return cache[name];
}

/** Salva um arquivo de texto e abre o menu de compartilhar do Android. */
export async function shareTextFile(filename, content) {
  const fs = await plugin('Filesystem');
  const share = await plugin('Share');
  const { uri } = await fs.writeFile({ path: filename, data: content, directory: 'CACHE', encoding: 'utf8' });
  await share.share({ title: filename, files: [uri], dialogTitle: 'Salvar ou enviar' });
}

/** Abre um endereço externo (WhatsApp, telefone) fora do app. */
export function openExternal(url) {
  if (isNative()) { window.location.href = url; return; }
  if (!window.open(url, '_blank', 'noopener')) window.location.href = url;
}

/** Mantém a tela acesa (radar ligado). */
export async function keepAwake(on) {
  const awake = await plugin('KeepAwake');
  if (!awake) return false;
  try { await (on ? awake.keepAwake() : awake.allowSleep()); return true; } catch { return false; }
}
