/* Reconhecimento de fala (voz para texto) em português do Brasil.
   Navegador: Web Speech API (no Chrome e no Edge o áudio vai ao serviço
   de voz do fabricante; o app avisa antes do primeiro uso).
   APK: reconhecedor do Android. Funciona sem internet quando o pacote
   offline de português está baixado no aparelho. */

import { isNative, plugin } from './native.js';

const Recognition = isNative() ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
let current = null;
let permissionDenied = false;

export const sttSupported = () => isNative() || !!Recognition;
export const isListening = () => current !== null;

export function stopListening() {
  if (current) current.stop();
}

/** Mensagem curta para cada erro do reconhecimento. */
export function sttErrorMessage(code) {
  const map = {
    unsupported: isNative() ? 'Este aparelho não tem reconhecimento de voz. Instale o app Google.' : 'A legenda ao vivo só funciona no Chrome ou no Edge.',
    'not-allowed': isNative() ? 'O microfone foi bloqueado. Libere em Configurações > Apps > MUDA Hub > Permissões.' : 'O microfone foi bloqueado. Libere o acesso no cadeado da barra de endereço.',
    'service-not-allowed': 'O navegador não liberou o serviço de voz.',
    network: isNative() ? 'Sem internet e sem o pacote de voz offline. Baixe o português em Configurações > Google > Reconhecimento de voz offline.' : 'A legenda ao vivo precisa de internet.',
    'audio-capture': 'Nenhum microfone foi encontrado.',
    'start-failed': 'Não foi possível ligar o microfone. Tente de novo.',
  };
  return map[code] || 'A legenda parou. Toque em Ouvir para recomeçar.';
}

/**
 * Começa a ouvir. Reinicia sozinho após silêncio, até stop() ser chamado.
 * Callbacks: onText(textoCompleto), onFinal(trechoFinal), onEnd(), onError(codigo)
 * Retorna uma sessão { stop } ou null.
 */
export function listen(callbacks = {}) {
  if (isNative()) return listenNative(callbacks);
  const { onText, onFinal, onEnd, onError } = callbacks;
  if (!Recognition) { onError?.('unsupported'); return null; }
  if (permissionDenied) { onError?.('not-allowed'); return null; }
  stopListening();

  const recognition = new Recognition();
  recognition.lang = 'pt-BR';
  recognition.continuous = true;
  recognition.interimResults = true;

  let active = true;
  let finalText = '';
  let restarts = 0;
  const session = {
    stop() {
      active = false;
      try { recognition.stop(); } catch { /* já parado */ }
    },
  };

  recognition.onresult = (event) => {
    restarts = 0;
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const piece = result[0].transcript.trim();
      if (!piece) continue;
      if (result.isFinal) {
        finalText += `${piece} `;
        onFinal?.(piece);
      } else {
        interim += `${piece} `;
      }
    }
    onText?.((finalText + interim).trim());
  };

  recognition.onerror = (event) => {
    if (event.error === 'no-speech' || event.error === 'aborted') return;
    if (event.error === 'not-allowed') permissionDenied = true;
    active = false;
    onError?.(event.error);
  };

  recognition.onend = () => {
    if (active && restarts < 50) {
      restarts++;
      try { recognition.start(); return; } catch { /* cai para o encerramento */ }
    }
    active = false;
    if (current === session) current = null;
    onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    onError?.('start-failed');
    return null;
  }
  current = session;
  return session;
}

/* ---------- APK: reconhecedor nativo do Android ---------- */
const NATIVE_ERRORS = {
  INSUFFICIENT_PERMISSIONS: 'not-allowed',
  NETWORK: 'network', NETWORK_TIMEOUT: 'network', SERVER: 'network', SERVER_DISCONNECTED: 'network',
  AUDIO: 'audio-capture', UNSUPPORTED_LOCALE: 'unsupported',
};

function listenNative({ onText, onFinal, onEnd, onError } = {}) {
  if (permissionDenied) { onError?.('not-allowed'); return null; }
  stopListening();
  let active = true;
  let restarts = 0;
  let committed = '';      // trechos já finalizados
  let live = '';           // trecho em andamento
  let accLength = 0;       // parte de "accumulated" já usada nesta sessão
  let sr = null;
  let handles = [];

  const commit = (piece) => {
    const clean = String(piece || '').trim();
    if (!clean) return;
    committed += `${clean} `;
    onFinal?.(clean);
  };
  const end = () => {
    active = false;
    handles.forEach((h) => h.remove());
    handles = [];
    if (current === session) current = null;
    onEnd?.();
  };
  const begin = async () => {
    live = '';
    accLength = 0;
    // keepListeningMs: no Android 13+ mantém a sessão entre pausas; nas versões antigas é ignorado
    // e a sessão recomeça sozinha (evento "stopped" abaixo). Falhas também passam por esse evento.
    sr.start({ language: 'pt-BR', partialResults: true, popup: false, maxResults: 1, keepListeningMs: 300000 }).catch(() => {});
  };

  const session = {
    stop() {
      active = false;
      sr?.stop().catch(() => {});
    },
  };
  current = session;

  (async () => {
    sr = await plugin('SpeechRecognition');
    try {
      const { available } = await sr.available();
      if (!available) { onError?.('unsupported'); end(); return; }
      let perm = await sr.checkPermissions();
      if (perm.speechRecognition !== 'granted') perm = await sr.requestPermissions();
      if (perm.speechRecognition !== 'granted') { permissionDenied = true; onError?.('not-allowed'); end(); return; }
    } catch { onError?.('unsupported'); end(); return; }
    if (!active) { end(); return; }

    handles.push(await sr.addListener('partialResults', (event) => {
      restarts = 0;
      if (typeof event.accumulated === 'string' && event.accumulated.length > accLength) {
        commit(event.accumulated.slice(accLength));       // segmento terminou
        accLength = event.accumulated.length;
        live = '';
      }
      if (event.matches && event.matches[0]) live = event.matches[0];
      onText?.(`${committed}${live}`.trim());
    }));
    handles.push(await sr.addListener('listeningState', (event) => {
      if (event.state !== 'stopped') return;
      commit(live);
      live = '';
      onText?.(committed.trim());
      if (active && restarts < 50) { restarts++; setTimeout(() => { if (active) begin(); }, 250); return; }
      end();
    }));
    handles.push(await sr.addListener('error', (event) => {
      const code = NATIVE_ERRORS[String(event.code)] || null;
      if (code === 'not-allowed') permissionDenied = true;
      if (code) { active = false; onError?.(code); }
      // "sem fala" e "tempo esgotado" não são erros: a sessão recomeça sozinha
    }));
    begin();
  })();

  return session;
}

/** Procura palavras-chave (ex.: o nome do usuário) no fim do texto reconhecido. */
export function findKeyword(text, keywords) {
  const tail = String(text || '').toLowerCase().slice(-80);
  return keywords.find((word) => word && new RegExp(`(^|[^\\p{L}])${escapeRegex(word)}([^\\p{L}]|$)`, 'u').test(tail)) || null;
}

/** Lista de palavras-chave a partir dos ajustes (ou do nome). */
export function keywordList(settings) {
  const source = settings.keywords.trim() || settings.name.trim();
  return source.split(',').map((w) => w.trim().toLowerCase()).filter((w) => w.length >= 2);
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
