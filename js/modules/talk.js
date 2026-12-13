/* Falar e ouvir: texto para voz, legenda ao vivo, modo mesa,
   conversa, sugestões e frases prontas por categoria. */

import { $, el, capitalize, icon, on, hora, download, formatNum } from '../core/dom.js';
import { store, getSettings, updateSettings } from '../core/storage.js';
import { say, stopSpeaking } from '../core/tts.js';
import { listen, stopListening, isListening, sttSupported, sttErrorMessage, findKeyword, keywordList } from '../core/stt.js';
import { raiseAlert } from '../core/haptics.js';
import { toast, confirmDialog, formDialog } from '../core/toast.js';
import { CATEGORIES, DEFAULT_PHRASES } from '../data/phrases.js';
import { isNative } from '../core/native.js';

let chat = [];                  // conversa da sessão (não é salva)
let currentCategory = CATEGORIES[0];
let lastKeywordAt = 0;
const newId = () => Math.random().toString(36).slice(2, 10);
const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* ---------- Frases salvas ---------- */
function getPhrases() {
  let list = store.get('frases', null);
  if (!Array.isArray(list)) {
    list = DEFAULT_PHRASES.map((p) => ({ id: newId(), ...p }));
    store.set('frases', list);
  }
  return list;
}
const savePhrases = (list) => { store.set('frases', list); renderPhrases(); renderSuggestions(); };

export function addPhrase(text, category = currentCategory) {
  const clean = text.trim();
  if (!clean) return null;
  const phrase = { id: newId(), text: clean, category };
  savePhrases([...getPhrases(), phrase]);
  return phrase;
}

function renderPhrases() {
  $('#phrase-cats').replaceChildren(...CATEGORIES.map((category) => el('button', {
    type: 'button', class: 'chip', text: category, 'aria-pressed': String(category === currentCategory),
    onclick: () => { currentCategory = category; renderPhrases(); },
  })));

  const items = getPhrases().filter((p) => p.category === currentCategory);
  const list = $('#phrase-list');
  if (!items.length) {
    list.replaceChildren(el('p', { class: 'list-row muted', text: 'Nenhuma frase aqui. Toque em Nova frase para criar.' }));
    return;
  }
  list.replaceChildren(...items.map((phrase) => el('div', { class: 'phrase-row' },
    el('button', { type: 'button', class: 'list-row phrase', onclick: () => say(phrase.text) }, icon('speaker'), el('span', { class: 'grow', text: phrase.text })),
    el('button', {
      type: 'button', class: 'key key--icon', 'aria-label': `Editar: ${phrase.text}`,
      onclick: () => editPhrase(phrase),
    }, icon('edit')),
    el('button', {
      type: 'button', class: 'key key--icon', 'aria-label': `Apagar: ${phrase.text}`,
      onclick: () => deletePhrase(phrase),
    }, icon('trash')),
  )));
}

async function editPhrase(phrase) {
  const values = await formDialog({
    title: 'Editar frase',
    fields: [
      { name: 'text', label: 'Frase', value: phrase.text, required: true, maxlength: 200 },
      { name: 'category', label: 'Categoria', value: phrase.category, options: CATEGORIES.map((c) => ({ value: c, label: c })) },
    ],
  });
  if (!values || !values.text) return;
  savePhrases(getPhrases().map((p) => (p.id === phrase.id ? { ...p, text: values.text, category: values.category } : p)));
  toast('Frase salva.');
}

function deletePhrase(phrase) {
  const before = getPhrases();
  savePhrases(before.filter((p) => p.id !== phrase.id));
  toast('Frase apagada.', { action: { label: 'Desfazer', run: () => savePhrases(before) } });
}

async function newPhrase() {
  const values = await formDialog({
    title: 'Nova frase',
    fields: [
      { name: 'text', label: 'Frase', value: '', required: true, maxlength: 200 },
      { name: 'category', label: 'Categoria', value: currentCategory, options: CATEGORIES.map((c) => ({ value: c, label: c })) },
    ],
    submitLabel: 'Criar frase',
  });
  if (!values || !values.text) return;
  currentCategory = values.category;
  addPhrase(values.text, values.category);
  toast(`Frase criada em ${values.category}.`);
}

/* ---------- Sugestões enquanto digita ---------- */
function renderSuggestions() {
  const query = normalize($('#compose').value.trim());
  const usage = store.get('uso', {});
  const pool = [...new Set([...getPhrases().map((p) => p.text), ...store.get('historico', [])])];
  const matches = (query
    ? pool.filter((text) => normalize(text).includes(query) && normalize(text) !== query)
    : pool)
    .sort((a, b) => (usage[b] || 0) - (usage[a] || 0))
    .slice(0, 6);
  $('#suggestions').replaceChildren(...matches.map((text) => el('button', {
    type: 'button', class: 'chip', text,
    onclick: () => { $('#compose').value = text; say(text); },
  })));
}

/* ---------- Conversa ---------- */
function renderChat() {
  const box = $('#chat');
  box.replaceChildren(...chat.slice(-40).map((m) => el('div', { class: `bubble${m.me ? ' bubble--me' : ''}` },
    el('small', { text: `${m.me ? 'Eu' : 'Outra pessoa'} · ${m.time}` }), m.text)));
  box.scrollTop = box.scrollHeight;
}
function addToChat(text, me) {
  chat.push({ text, me, time: hora() });
  renderChat();
}

/** Atualiza a legenda (também usada pelo modo demonstração). */
export function setCaption(text) {
  const caption = $('#caption-text');
  caption.textContent = text || 'Toque em Ouvir para ver a legenda.';
  caption.classList.toggle('is-empty', !text);
}

/** Trecho final ouvido: vai para a conversa e é verificado contra as palavras de alerta. */
export function heardFinal(text) {
  addToChat(text, false);
  checkKeyword(text);
}

export function checkKeyword(text) {
  const word = findKeyword(text, keywordList(getSettings()));
  if (word && Date.now() - lastKeywordAt > 6000) {
    lastKeywordAt = Date.now();
    raiseAlert('nome', `Disseram “${capitalize(word)}”`);
  }
}

export function setTableMode(onOff) {
  $('#view-falar').classList.toggle('table-mode', onOff);
  $('#btn-table').setAttribute('aria-pressed', String(onOff));
}

function setListeningUi(listening) {
  const button = $('#btn-listen');
  button.querySelector('span').textContent = listening ? 'Parar de ouvir' : 'Ouvir';
  button.setAttribute('aria-pressed', String(listening));
  $('#listening-dot').hidden = !listening;
}

function showSttNote(message) {
  const note = $('#stt-note');
  note.textContent = message;
  note.hidden = !message;
}

async function toggleListening() {
  if (isListening()) { stopListening(); return; }
  if (store.isDemo()) { toast('No modo demonstração, use a cena B para ver a legenda.'); return; }
  if (!sttSupported()) { showSttNote(sttErrorMessage('unsupported')); return; }
  if (!getSettings().sttNoticeSeen) {
    const ok = await confirmDialog({
      title: 'Antes de ligar a legenda',
      message: isNative()
        ? 'A legenda usa o reconhecimento de voz do Android. Sem internet, funciona se o português offline estiver baixado no aparelho; com internet, o Google pode processar o áudio. O MUDA não grava nem guarda esse áudio.'
        : 'A legenda usa o reconhecimento de voz do navegador. No Chrome e no Edge, o áudio é enviado ao serviço de voz do fabricante para virar texto e precisa de internet. O MUDA não grava nem guarda esse áudio.',
      confirmLabel: 'Entendi, ligar legenda',
    });
    if (!ok) return;
    updateSettings({ sttNoticeSeen: true });
  }
  showSttNote('');
  const session = listen({
    onText: (text) => { setCaption(text); checkKeyword(text); },
    onFinal: (piece) => addToChat(piece, false),
    onEnd: () => setListeningUi(false),
    onError: (code) => showSttNote(sttErrorMessage(code)),
  });
  setListeningUi(!!session);
}

/* ---------- Voz (tom e velocidade) ---------- */
function syncVoiceControls(settings = getSettings()) {
  $('#talk-pitch').value = settings.pitch;
  $('#talk-rate').value = settings.rate;
  $('#out-pitch').textContent = formatNum(settings.pitch);
  $('#out-rate').textContent = formatNum(settings.rate);
}

export function speakCompose() {
  say($('#compose').value);
}

export function initTalk() {
  renderPhrases();
  renderSuggestions();
  syncVoiceControls();
  setCaption('');

  $('#btn-listen').addEventListener('click', toggleListening);
  $('#btn-table').addEventListener('click', () => setTableMode(!$('#view-falar').classList.contains('table-mode')));
  $('#btn-export-chat').addEventListener('click', () => {
    if (!chat.length) { toast('A conversa está vazia.'); return; }
    const lines = chat.map((m) => `[${m.time}] ${m.me ? 'Eu' : 'Outra pessoa'}: ${m.text}`);
    download(`conversa-muda-${new Date().toISOString().slice(0, 10)}.txt`, lines.join('\n'));
  });
  $('#btn-clear-chat').addEventListener('click', () => { chat = []; renderChat(); setCaption(''); });

  const compose = $('#compose');
  compose.addEventListener('input', renderSuggestions);
  compose.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); speakCompose(); }
  });
  $('#btn-speak').addEventListener('click', speakCompose);
  $('#btn-stop').addEventListener('click', stopSpeaking);
  $('#btn-clear-compose').addEventListener('click', () => { compose.value = ''; renderSuggestions(); compose.focus(); });
  $('#btn-save-phrase').addEventListener('click', () => {
    const phrase = addPhrase(compose.value);
    if (!phrase) { toast('Escreva uma frase antes de salvar.'); return; }
    toast(`Frase salva em ${phrase.category}.`, {
      action: { label: 'Desfazer', run: () => savePhrases(getPhrases().filter((p) => p.id !== phrase.id)) },
    });
  });
  $('#btn-paste').addEventListener('click', async () => {
    try {
      compose.value += await navigator.clipboard.readText();
      renderSuggestions();
    } catch {
      toast('Não consegui colar. Toque na caixa de texto e use colar do teclado.');
    }
  });
  $('#btn-add-phrase').addEventListener('click', newPhrase);

  $('#talk-pitch').addEventListener('input', (e) => updateSettings({ pitch: Number(e.target.value) }));
  $('#talk-rate').addEventListener('input', (e) => updateSettings({ rate: Number(e.target.value) }));

  on('said', (text) => addToChat(text, true));
  on('settings', syncVoiceControls);
  on('usage', renderSuggestions);
  on('stop-all', () => { stopListening(); setTableMode(false); });
  on('data-reset', () => { chat = []; renderChat(); setCaption(''); renderPhrases(); renderSuggestions(); syncVoiceControls(); });
}
