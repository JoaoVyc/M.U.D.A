/* Síntese de fala (texto para voz) em português do Brasil.
   Sempre mostra a faixa amarela com o texto falado: assim a
   mensagem chega mesmo com o som desligado ou em sala barulhenta.
   No navegador usa a Web Speech API; no APK usa o motor de voz do
   Android (funciona sem internet se a voz em português estiver instalada). */

import { getSettings, recordUsage } from './storage.js';
import { showSpeech, hideSpeech } from './toast.js';
import { emit } from './dom.js';
import { isNative, plugin } from './native.js';

const synth = !isNative() && 'speechSynthesis' in window ? window.speechSynthesis : null;
let voices = [];          // { name, lang, index? }
let generation = 0;
let nativeReady = null;   // Promise do plugin nativo
export let ptInstalled = true;

function loadWebVoices() {
  voices = synth ? synth.getVoices().map((v) => ({ name: v.name, lang: v.lang, ref: v })) : [];
  emit('voices', voices);
}

async function loadNativeVoices() {
  const tts = await plugin('TextToSpeech');
  try {
    const { voices: list } = await tts.getSupportedVoices();
    voices = (list || []).map((v, index) => ({ name: v.name || v.voiceURI, lang: v.lang, index }));
    const { supported } = await tts.isLanguageSupported({ lang: 'pt-BR' });
    ptInstalled = !!supported;
  } catch { voices = []; }
  emit('voices', voices);
  return tts;
}

if (isNative()) nativeReady = loadNativeVoices();
else if (synth) {
  loadWebVoices();
  synth.addEventListener?.('voiceschanged', loadWebVoices);
}

export const ttsSupported = () => isNative() || !!synth;

/** Vozes em português disponíveis no aparelho. */
export function portugueseVoices() {
  return voices.filter((v) => String(v.lang).replace('_', '-').toLowerCase().startsWith('pt'));
}

function pickVoice(name) {
  return voices.find((v) => v.name === name)
    || voices.find((v) => /^pt[-_]BR$/i.test(v.lang))
    || voices.find((v) => /^pt/i.test(v.lang))
    || null;
}

/** Abre a tela do Android para instalar vozes (só no APK). */
export async function installVoices() {
  const tts = await plugin('TextToSpeech');
  if (tts) await tts.openInstall();
}

/** Tempo estimado de leitura, usado quando não há voz (ou som). */
const estimateMs = (text, rate = 1) => Math.max(1800, (text.length * 75) / rate + 900);

/**
 * Fala o texto. onEnd só é chamado se a fala terminar sem ser interrompida.
 * Retorna false se não houver texto.
 */
export function speak(text, { onEnd } = {}) {
  const clean = String(text || '').trim();
  if (!clean) return false;
  const settings = getSettings();
  const myTurn = ++generation;
  const startedAt = Date.now();
  const minVisible = estimateMs(clean, settings.rate);
  let finished = false;

  showSpeech(clean);

  const finish = (interrupted) => {
    if (finished) return;
    finished = true;
    const wait = Math.max(0, Math.min(minVisible, 6000) - (Date.now() - startedAt));
    setTimeout(() => { if (myTurn === generation) hideSpeech(); }, wait);
    if (!interrupted && myTurn === generation && typeof onEnd === 'function') onEnd();
  };

  if (nativeReady) {
    nativeReady.then((tts) => {
      if (myTurn !== generation) return;
      const voice = pickVoice(settings.voice);
      return tts.speak({
        text: clean,
        lang: 'pt-BR',
        rate: settings.rate,
        pitch: settings.pitch,
        volume: 1,
        category: 'playback',
        queueStrategy: 0,              // interrompe a fala anterior
        ...(voice && Number.isInteger(voice.index) ? { voice: voice.index } : {}),
      });
    })
      .then(() => finish(false))
      .catch(() => finish(true));
    return true;
  }

  if (!synth) {
    setTimeout(() => finish(false), minVisible);
    return true;
  }

  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = 'pt-BR';
  utterance.pitch = settings.pitch;
  utterance.rate = settings.rate;
  const voice = pickVoice(settings.voice);
  if (voice && voice.ref) utterance.voice = voice.ref;
  utterance.onend = () => finish(false);
  utterance.onerror = (event) => finish(event.error === 'interrupted' || event.error === 'canceled');
  synth.speak(utterance);

  // Rede de segurança: alguns aparelhos não disparam "onend" (sem voz instalada, aba em segundo plano).
  const check = () => {
    if (finished) return;
    if (synth.speaking && Date.now() - startedAt < 60000) { setTimeout(check, 800); return; }
    finish(false);
  };
  setTimeout(check, estimateMs(clean, settings.rate) + 2500);
  return true;
}

export function stopSpeaking() {
  generation++;
  if (nativeReady) nativeReady.then((tts) => tts.stop()).catch(() => {});
  else if (synth) synth.cancel();
  hideSpeech();
}

/** Fala uma mensagem do usuário: registra o uso e mostra na conversa. */
export function say(text, options) {
  const clean = String(text || '').trim();
  if (!clean) return false;
  speak(clean, options);
  recordUsage(clean);
  emit('said', clean);
  return true;
}
