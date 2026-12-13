/* Quadro de figuras (CAA): construtor de frases, figuras próprias
   e varredura de um botão para quem tem mobilidade reduzida. */

import { $, $$, el, on, pictogram } from '../core/dom.js';
import { store, getSettings } from '../core/storage.js';
import { say } from '../core/tts.js';
import { toast, formDialog, confirmDialog } from '../core/toast.js';
import { BOARD, CUSTOM_CATEGORY, WORD_CLASSES, buildSentence } from '../data/pictograms.js';

let selected = [];
let category = Object.keys(BOARD)[0];
let scanTimer = null;
let scanIndex = -1;

const customItems = () => store.get('figuras', []);
const categories = () => [...Object.keys(BOARD), CUSTOM_CATEGORY];
const itemsOf = (name) => (name === CUSTOM_CATEGORY ? customItems() : BOARD[name] || []);

/* ---------- Desenho ---------- */
function renderCategories() {
  $('#board-cats').replaceChildren(...categories().map((name) => el('button', {
    type: 'button', class: 'chip', text: name, 'aria-pressed': String(name === category),
    onclick: () => showCategory(name),
  })));
}

function renderGrid() {
  const items = itemsOf(category);
  $('#custom-actions').hidden = category !== CUSTOM_CATEGORY;
  if (!items.length) {
    $('#board-grid').replaceChildren(el('p', { class: 'muted', text: 'Você ainda não criou figuras. Toque em Nova figura.' }));
    return;
  }
  $('#board-grid').replaceChildren(...items.map((item) => el('button', {
    type: 'button', class: `pic c-${item.cls || 'plain'}`, dataset: { id: item.id },
    'aria-label': item.text ? `${item.label}: ${item.text}` : item.label,
    onclick: () => addItem(item),
  }, pictogram(item), el('span', { class: 'label', text: item.label }))));
}

function renderLegend() {
  $('#board-legend').replaceChildren(...Object.entries(WORD_CLASSES)
    .filter(([key]) => key !== 'pessoa')
    .map(([key, label]) => el('span', { class: `c-${key}`, text: label })));
}

function renderSentence() {
  const sentence = buildSentence(selected);
  const tokens = selected.map((item, index) => el('button', {
    type: 'button', class: 'token', 'aria-label': `Remover ${item.label}`,
    onclick: () => { selected.splice(index, 1); renderSentence(); },
  }, pictogram(item), item.label));
  const text = el('p', {
    class: `sentence-text${sentence ? '' : ' is-empty'}`,
    text: sentence || 'Toque nas figuras para montar a frase.',
  });
  $('#sentence').replaceChildren(...tokens, text);
}

/* ---------- Ações (exportadas para o modo demonstração) ---------- */
export function showCategory(name) {
  category = name;
  renderCategories();
  renderGrid();
}
export function addItem(item) {
  selected.push(item);
  renderSentence();
}
export function pickById(id) {
  const item = Object.values(BOARD).flat().find((i) => i.id === id) || customItems().find((i) => i.id === id);
  if (item) addItem(item);
}
export function clearSentence() {
  selected = [];
  renderSentence();
}
export function speakSentence() {
  const sentence = buildSentence(selected);
  if (!sentence) { toast('Escolha ao menos uma figura.'); return; }
  say(sentence);
}

/* ---------- Figuras próprias ---------- */
async function newPicture() {
  const values = await formDialog({
    title: 'Nova figura',
    fields: [
      { name: 'emoji', label: 'Símbolo (um emoji)', value: '', required: true, maxlength: 8, hint: 'Exemplo: 🐶' },
      { name: 'label', label: 'Nome curto', value: '', required: true, maxlength: 20, hint: 'Exemplo: Cachorro' },
      { name: 'text', label: 'O que o app deve falar', value: '', required: true, maxlength: 160, hint: 'Exemplo: Quero ver o cachorro.' },
    ],
    submitLabel: 'Criar figura',
  });
  if (!values || !values.emoji || !values.label || !values.text) return;
  const item = { id: `minha-${Date.now()}`, emoji: values.emoji, label: values.label, text: values.text };
  store.set('figuras', [...customItems(), item]);
  showCategory(CUSTOM_CATEGORY);
  toast('Figura criada.');
}

async function deletePicture() {
  const items = customItems();
  if (!items.length) { toast('Não há figuras suas para apagar.'); return; }
  const values = await formDialog({
    title: 'Apagar figura',
    fields: [{ name: 'id', label: 'Qual figura?', value: items[items.length - 1].id, options: items.map((i) => ({ value: i.id, label: `${i.emoji || ''} ${i.label}`.trim() })) }],
    submitLabel: 'Continuar',
  });
  if (!values) return;
  const target = items.find((i) => i.id === values.id);
  if (!target) return;
  const ok = await confirmDialog({ title: `Apagar “${target.label}”?`, message: 'A figura sai do quadro. Isso não pode ser desfeito.', confirmLabel: 'Apagar', danger: true });
  if (!ok) return;
  store.set('figuras', items.filter((i) => i.id !== target.id));
  renderGrid();
  toast('Figura apagada.');
}

/* ---------- Varredura de um botão ----------
   Destaca, em sequência: categorias, figuras, Falar frase, Apagar última
   e o próprio botão Varredura (para parar). Um toque em qualquer lugar,
   Espaço ou Enter escolhe o item destacado. */
const scanTargets = () => [
  ...$$('#board-cats .chip'),
  ...$$('#board-grid .pic'),
  $('#board-speak'),
  $('#board-undo'),
  $('#board-scan'),
];

function highlight() {
  $$('.is-scanned').forEach((node) => node.classList.remove('is-scanned'));
  const targets = scanTargets();
  scanIndex = (scanIndex + 1) % targets.length;
  const target = targets[scanIndex];
  target.classList.add('is-scanned');
  target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function choose() {
  const target = $('.is-scanned');
  if (!target) return;
  if (target.id === 'board-scan') { stopScan(); return; }
  target.click();
  scanIndex = -1;            // recomeça do início após cada escolha
  restartTimer();
}

function restartTimer() {
  clearInterval(scanTimer);
  scanTimer = setInterval(highlight, getSettings().scanInterval * 1000);
}

export function startScan() {
  scanIndex = -1;
  $('#board-scan').setAttribute('aria-pressed', 'true');
  $('#scan-layer').hidden = false;
  highlight();
  restartTimer();
}

export function stopScan() {
  clearInterval(scanTimer);
  scanTimer = null;
  $$('.is-scanned').forEach((node) => node.classList.remove('is-scanned'));
  $('#board-scan').setAttribute('aria-pressed', 'false');
  $('#scan-layer').hidden = true;
}

export function initBoard() {
  renderCategories();
  renderGrid();
  renderSentence();
  renderLegend();

  $('#board-speak').addEventListener('click', speakSentence);
  $('#board-undo').addEventListener('click', () => { selected.pop(); renderSentence(); });
  $('#board-clear').addEventListener('click', clearSentence);
  $('#board-scan').addEventListener('click', () => (scanTimer ? stopScan() : startScan()));
  $('#btn-new-pic').addEventListener('click', newPicture);
  $('#btn-del-pic').addEventListener('click', deletePicture);
  $('#scan-layer').addEventListener('click', choose);

  document.addEventListener('keydown', (event) => {
    if (!scanTimer) return;
    if (event.key === 'Escape') { event.preventDefault(); stopScan(); return; }
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
      event.preventDefault();
      choose();
    }
  });

  on('settings', () => { if (scanTimer) restartTimer(); });
  on('stop-all', stopScan);
  on('data-reset', () => { stopScan(); clearSentence(); showCategory(Object.keys(BOARD)[0]); });
}
