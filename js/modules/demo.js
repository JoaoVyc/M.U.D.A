/* Modo demonstração (para o pitch): dados fictícios em memória,
   sem internet, sem microfone e sem tocar nos dados reais.
   Três cenas roteirizadas com um toque (ou teclas A, B e C).
   A página pitch.html controla as cenas por postMessage. */

import { $, $$, emit, sleep } from '../core/dom.js';
import { store, getSettings, DEFAULT_SETTINGS } from '../core/storage.js';
import { say, stopSpeaking } from '../core/tts.js';
import { toast } from '../core/toast.js';
import { setCaption, heardFinal, setTableMode } from './talk.js';
import { showCategory, clearSentence, speakSentence } from './board.js';
import { simulate } from './radar.js';
import { openSos, closeSos } from './sos.js';

const DEMO_NAME = 'Ana';
let token = 0;   // cada cena nova cancela a anterior

const go = (view) => { if (location.hash !== `#${view}`) location.hash = view; };
export const isDemo = () => store.isDemo();

function seed() {
  const real = getSettings();
  return {
    cfg: {
      ...DEFAULT_SETTINGS,
      theme: real.theme, fontSize: real.fontSize, enlarged: real.enlarged, calm: real.calm,
      name: DEMO_NAME, keywords: DEMO_NAME, sttNoticeSeen: true,
    },
    onboarded: true,
    perfis: ['falar', 'ouvir'],
    uso: { 'Preciso de ajuda!': 4, 'Obrigado!': 3, 'Pode repetir, por favor?': 2, 'Quanto custa?': 1 },
    historico: ['Preciso de ajuda!', 'Obrigado!', 'Pode repetir, por favor?', 'Quanto custa?'],
    figuras: [{ id: 'minha-cafe', pic: '2615', emoji: '☕', cls: 'coisa', label: 'Café', text: 'Quero um café, por favor.' }],
    sos: {
      nome: 'Ana Exemplo (dados fictícios)',
      condicao: 'Afasia após AVC',
      sangue: 'O+',
      alergias: 'Dipirona',
      medicamentos: 'Losartana 50 mg',
      contato: 'Maria (irmã)',
      telefone: '(00) 00000-0000',
      obs: 'Entendo o que você fala. Tenho dificuldade para responder.',
      mensagem: '',
    },
  };
}

function setDemoUi(onOff) {
  $('#demo-bar').hidden = !onOff;
  $('#btn-demo').setAttribute('aria-pressed', String(onOff));
  document.documentElement.classList.toggle('is-demo', onOff);
}

export function enterDemo({ quiet = false } = {}) {
  token++;
  closeSos();
  stopSpeaking();
  emit('stop-all');
  store.enterDemo(seed());
  setDemoUi(true);
  emit('data-reset');
  go('inicio');
  if (!quiet) toast('Modo demonstração: dados fictícios, sem internet e sem microfone.');
}

export function exitDemo() {
  token++;
  closeSos();
  stopSpeaking();
  emit('stop-all');
  store.exitDemo();
  setDemoUi(false);
  emit('data-reset');
  go('inicio');
  toast('Você saiu do modo demonstração. Seus dados voltaram.');
}

/* ---------- Ajudas das cenas ---------- */
async function pressAndClick(selector, t) {
  const button = $(selector);
  if (!button || t !== token) return;
  button.classList.add('is-pressed');
  await sleep(220);
  button.classList.remove('is-pressed');
  if (t === token) button.click();
}

/** Legenda palavra por palavra, como se alguém estivesse falando. */
async function typeCaption(text, t) {
  let shown = '';
  for (const word of text.split(' ')) {
    if (t !== token) return false;
    shown = shown ? `${shown} ${word}` : word;
    setCaption(shown);
    await sleep(180);
  }
  heardFinal(text);
  return true;
}

/* ---------- Cenas ---------- */
/** A: pessoa sem fala oral na farmácia monta "dor forte na cabeça". */
async function sceneA(t) {
  go('figuras');
  clearSentence();
  await sleep(700);
  for (const [category, id] of [['Sentimentos', 'dor'], ['Corpo', 'cabeca'], ['Sentimentos', 'forte']]) {
    if (t !== token) return;
    showCategory(category);
    await sleep(650);
    await pressAndClick(`#board-grid [data-id="${id}"]`, t);
    await sleep(650);
  }
  if (t === token) speakSentence();
}

/** B: pessoa surda no balcão. Legenda no modo mesa, alerta de nome e radar. */
async function sceneB(t) {
  go('falar');
  await sleep(500);
  if (t !== token) return;
  setTableMode(true);
  if (!(await typeCaption('Bom dia! Em que posso ajudar?', t))) return;
  await sleep(1500);
  if (t !== token) return;
  setTableMode(false);
  $('#compose').value = 'Quero um remédio para dor de cabeça.';
  say($('#compose').value);
  await sleep(3800);
  if (t !== token) return;
  setTableMode(true);
  if (!(await typeCaption('Certo. Vou chamar o farmacêutico.', t))) return;
  await sleep(1200);
  if (!(await typeCaption(`${DEMO_NAME}? ${DEMO_NAME}, pode vir ao balcão, por favor?`, t))) return;
  await sleep(2600);
  if (t !== token) return;
  setTableMode(false);
  go('radar');
  await sleep(900);
  if (t !== token) return;
  simulate('impacto', 'Alguém bateu na porta');
  await sleep(2600);
  if (t !== token) return;
  simulate('alarme', 'Padrão de alarme de incêndio');
}

/** C: emergência. Cartão SOS com voz em laço. */
async function sceneC() {
  go('inicio');
  await sleep(300);
  openSos();
}

export async function runScene(name) {
  if (name === 'exit') { if (isDemo()) exitDemo(); return; }
  if (name === 'reset') { enterDemo({ quiet: true }); toast('Demonstração reiniciada.'); return; }
  if (!isDemo()) enterDemo({ quiet: true });
  const t = ++token;
  closeSos();
  stopSpeaking();
  emit('stop-all');
  if (name === 'A') await sceneA(t);
  if (name === 'B') await sceneB(t);
  if (name === 'C') await sceneC(t);
}

const isTyping = (target) => target.closest?.('input, textarea, select, [contenteditable="true"]');

export function initDemo() {
  $$('#demo-bar [data-scene]').forEach((button) => button.addEventListener('click', () => runScene(button.dataset.scene)));
  $('#btn-demo').addEventListener('click', () => (isDemo() ? exitDemo() : enterDemo()));

  // Atalhos: D liga/desliga, R reinicia, A/B/C cenas, 1 a 5 trocam de tela
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
    if ($('#dialog').open || !$('#scan-layer').hidden) return;
    const key = event.key.toLowerCase();
    const views = ['inicio', 'falar', 'figuras', 'radar', 'ajustes'];
    if (key === 'd') { isDemo() ? exitDemo() : enterDemo(); }
    else if (key === 'r' && isDemo()) runScene('reset');
    else if (['a', 'b', 'c'].includes(key) && isDemo()) runScene(key.toUpperCase());
    else if (/^[1-5]$/.test(key)) go(views[Number(key) - 1]);
  });

  // Controle pela página de apresentação (mesma origem)
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || !event.data || event.data.muda !== 'scene') return;
    runScene(event.data.scene);
  });

  if (new URLSearchParams(location.search).get('demo') === '1') enterDemo({ quiet: true });
}
