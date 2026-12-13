/* SOS: cartão de emergência em tela cheia (preto sobre amarelo).
   Fala a mensagem em voz alta, escuta 9 s o que dizem por perto
   (em janela separada, para não transcrever a própria voz) e repete. */

import { $, el, icon, on, emit } from '../core/dom.js';
import { store } from '../core/storage.js';
import { speak, stopSpeaking } from '../core/tts.js';
import { listen, stopListening, sttSupported, sttErrorMessage } from '../core/stt.js';
import { toast } from '../core/toast.js';
import { openExternal } from '../core/native.js';
import { SOS_DEFAULT_MESSAGE } from '../data/phrases.js';

const LISTEN_MS = 9000;
const FIELDS = [
  ['nome', 'Nome'],
  ['condicao', 'Condição'],
  ['sangue', 'Tipo sanguíneo'],
  ['alergias', 'Alergias'],
  ['medicamentos', 'Medicamentos'],
  ['contato', 'Contato de emergência'],
  ['obs', 'Observações'],
];
const EMERGENCY = [['192', 'SAMU'], ['190', 'Polícia'], ['193', 'Bombeiros']];
const DEMO_HEARD = 'Calma, eu entendi. Já estou ligando para o SAMU.';

let active = false;
let turn = 0;
let timer = null;
let heardTimer = null;
let returnFocus = null;

export const getSosData = () => store.get('sos', {});

/** Só dígitos, com DDI 55 quando faltar. */
function phoneDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
}

function renderCard(data) {
  $('#sos-message').textContent = data.mensagem || SOS_DEFAULT_MESSAGE;
  const rows = FIELDS
    .map(([key, label]) => {
      let value = data[key];
      if (key === 'contato' && data.telefone) value = [data.contato, data.telefone].filter(Boolean).join(' · ');
      return value ? el('div', {}, el('dt', { text: label }), el('dd', { text: value })) : null;
    })
    .filter(Boolean);
  $('#sos-data').replaceChildren(...(rows.length ? rows
    : [el('div', {}, el('dt', { text: 'Dados' }), el('dd', { text: 'Preencha seu cartão em Ajustes.' }))]));

  const phone = phoneDigits(data.telefone);
  const actions = [];
  if (phone) {
    actions.push(el('a', { class: 'key', href: `tel:+${phone}` }, icon('phone'), `Ligar para ${data.contato || 'meu contato'}`));
    actions.push(el('button', { type: 'button', class: 'key', onclick: () => sendLocation(data, phone) }, icon('pin'), 'Enviar localização no WhatsApp'));
  }
  for (const [number, name] of EMERGENCY) {
    actions.push(el('a', { class: 'key key--sos', href: `tel:${number}` }, icon('phone'), `${number} ${name}`));
  }
  $('#sos-actions').replaceChildren(...actions);
}

/** Abre o WhatsApp com texto e link de mapa. Nada é enviado sem o toque do usuário. */
function sendLocation(data, phone) {
  if (store.isDemo()) { toast('No modo demonstração, nada é enviado.'); return; }
  const open = (position) => {
    const where = position
      ? ` Minha localização: https://maps.google.com/?q=${position.coords.latitude.toFixed(6)},${position.coords.longitude.toFixed(6)}`
      : '';
    const text = `SOS! ${data.nome || 'Uma pessoa'} precisa de ajuda.${data.condicao ? ` Condição: ${data.condicao}.` : ''}${where}`;
    openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`);
  };
  if (!navigator.geolocation) { open(null); return; }
  toast('Buscando sua localização…');
  navigator.geolocation.getCurrentPosition(open, () => { toast('Localização indisponível. Enviando sem o mapa.'); open(null); }, { timeout: 8000, enableHighAccuracy: true });
}

/* ---------- Laço: falar, escutar, repetir ---------- */
function cycle(myTurn, message) {
  if (!active || myTurn !== turn) return;
  const status = $('#sos-heard-status');
  status.textContent = 'Falando a mensagem…';
  speak(message, {
    onEnd: () => {
      if (!active || myTurn !== turn) return;
      status.textContent = 'Ouvindo por 9 segundos…';
      if (store.isDemo()) {
        clearTimeout(heardTimer);
        heardTimer = setTimeout(() => { if (active && myTurn === turn) $('#sos-heard').textContent = DEMO_HEARD; }, 2500);
      } else if (sttSupported()) {
        listen({
          onText: (text) => { if (text) $('#sos-heard').textContent = text; },
          onError: (code) => { status.textContent = sttErrorMessage(code); },
        });
      } else {
        status.textContent = 'A legenda não funciona neste navegador. Peça para a pessoa ler a tela.';
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        stopListening();
        if (store.isDemo() && !$('#sos-heard').textContent) $('#sos-heard').textContent = DEMO_HEARD;
        cycle(myTurn, message);
      }, LISTEN_MS);
    },
  });
}

export function openSos() {
  emit('stop-all');
  const data = getSosData();
  renderCard(data);
  $('#sos-heard').textContent = '';
  returnFocus = document.activeElement;
  $('#sos').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#sos-close').focus();
  active = true;
  cycle(++turn, data.mensagem || SOS_DEFAULT_MESSAGE);
}

export function closeSos() {
  if (!active && $('#sos').hidden) return;
  active = false;
  turn++;
  clearTimeout(timer);
  clearTimeout(heardTimer);
  stopSpeaking();
  stopListening();
  $('#sos').hidden = true;
  document.body.style.overflow = '';
  if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
}

export const isSosOpen = () => active;

export function initSos() {
  $('#btn-sos').addEventListener('click', openSos);
  $('#sos-close').addEventListener('click', closeSos);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && active) { event.preventDefault(); closeSos(); }
  });
  // Mantém o foco do teclado dentro do cartão
  $('#sos').addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...$('#sos').querySelectorAll('a[href], button:not([disabled])')];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  on('data-reset', closeSos);
}
