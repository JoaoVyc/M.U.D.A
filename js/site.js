/* MUDA Hub · site de apresentação: cenas guiadas pela rolagem,
   números que contam, carrossel com arrasto e a prancha "Experimente".
   Para editar a trajetória e os prêmios, mude as listas logo abaixo. */

import { BOARD, buildSentence } from './data/pictograms.js';

/* ---------- Trajetória e prêmios (edite aqui) ---------- */
const MARCOS = [
  { quando: '2025', titulo: 'Prova de conceito', texto: 'No MIT App Inventor, em blocos: um botão que faz o celular falar o texto digitado.' },
  { quando: '2025', titulo: 'MUDA v1', texto: 'App Android em Kotlin, com frases prontas e frases salvas. Ajudava quem não fala, mas não quem não ouve.' },
  { quando: '2026', titulo: 'Diagnóstico', texto: 'Pesquisa, leis e nove soluções comparadas. Faltavam legenda, figuras, avisos de som e SOS.' },
  { quando: '2026', titulo: 'MUDA Hub', texto: 'Hub modular que se adapta a cada perfil, com artigo científico no formato da ABNT.' },
  { quando: '2026', titulo: 'Inova UniSenaiPR', texto: 'Pitch do projeto na feira de inovação do UniSenaiPR.' },
  { quando: 'Dez. 2026', titulo: 'Versão 2.0', texto: 'App Android que funciona sem internet, visual novo, pictogramas próprios e perfil de baixa visão.', agora: true },
];

/* Prêmios: a seção só aparece quando houver pelo menos um item.
   Exemplo: { titulo: '1º lugar', evento: 'Feira X 2026', detalhe: 'Categoria Inclusão' } */
const PREMIOS = [];

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Cenas presas na tela: progresso 0 a 1 em --p ---------- */
const scenes = $$('[data-scene]');
const track = $('.tour-track');

function measure() {
  if (track) {
    const travel = Math.max(0, track.scrollWidth - window.innerWidth);
    track.style.setProperty('--travel', `${travel}px`);
  }
}

function update() {
  for (const scene of scenes) {
    if (reduceMotion) { scene.style.setProperty('--p', scene.dataset.scene === 'converge' ? 1 : 0); continue; }
    const rect = scene.getBoundingClientRect();
    const span = rect.height - window.innerHeight;
    const p = span > 0 ? clamp(-rect.top / span, 0, 1) : 0;
    scene.style.setProperty('--p', p.toFixed(4));
  }
  $('.site-nav').classList.toggle('is-solid', window.scrollY > 40);
}

let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { update(); ticking = false; });
}, { passive: true });
window.addEventListener('resize', () => { measure(); update(); });
measure();
update();

/* ---------- Revelar ao entrar e contar os números ---------- */
function countUp(el) {
  const target = Number(el.dataset.count);
  const decimals = Number(el.dataset.decimals || 0);
  const suffix = el.dataset.suffix || '';
  const fmt = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  if (reduceMotion) { el.textContent = fmt(target); return; }
  const start = performance.now();
  const step = (now) => {
    const t = clamp((now - start) / 1400, 0, 1);
    el.textContent = fmt(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const io = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('is-in');
    $$('[data-count]', entry.target).forEach(countUp);
    io.unobserve(entry.target);
  }
}, { threshold: 0.2 });
$$('.reveal').forEach((el) => io.observe(el));

/* ---------- Experimente: prancha de verdade, com a mesma regra do app ---------- */
const ALL = Object.values(BOARD).flat();
const PICKS = ['dor', 'forte', 'leve', 'cabeca', 'garganta', 'barriga', 'agua', 'remedio'].map((id) => ALL.find((i) => i.id === id));
let chosen = [];

function renderTry() {
  const text = buildSentence(chosen);
  const out = $('#try-text');
  out.textContent = text || 'Toque nas figuras abaixo.';
  out.classList.toggle('is-empty', !text);
}

function speakTry() {
  const text = buildSentence(chosen);
  if (!text || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR';
  const voice = speechSynthesis.getVoices().find((v) => /^pt[-_]BR$/i.test(v.lang));
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

$('#try-board').append(...PICKS.map((item) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `pic c-${item.cls}`;
  button.setAttribute('aria-label', item.label);
  const img = document.createElement('img');
  img.src = `assets/pics/${item.pic}.svg`;
  img.alt = '';
  const label = document.createElement('span');
  label.className = 'label';
  label.textContent = item.label;
  button.append(img, label);
  button.addEventListener('click', () => { chosen.push(item); renderTry(); });
  return button;
}));
$('#try-speak').addEventListener('click', speakTry);
$('#try-clear').addEventListener('click', () => { chosen = []; renderTry(); });

/* ---------- Carrossel de pessoas: setas, teclado e arrasto com mouse ---------- */
const carousel = $('.carousel');
const stepSize = () => (carousel.querySelector('.person')?.offsetWidth || 300) + 16;
$$('[data-carousel]').forEach((button) => button.addEventListener('click', () => {
  carousel.scrollBy({ left: button.dataset.carousel === 'next' ? stepSize() : -stepSize(), behavior: reduceMotion ? 'auto' : 'smooth' });
}));
carousel.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight') { event.preventDefault(); carousel.scrollBy({ left: stepSize(), behavior: 'smooth' }); }
  if (event.key === 'ArrowLeft') { event.preventDefault(); carousel.scrollBy({ left: -stepSize(), behavior: 'smooth' }); }
});
let drag = null;
carousel.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse') return;
  drag = { x: event.clientX, left: carousel.scrollLeft, moved: false };
  carousel.classList.add('is-dragging');
});
window.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const dx = event.clientX - drag.x;
  if (Math.abs(dx) > 3) drag.moved = true;
  carousel.scrollLeft = drag.left - dx;
});
window.addEventListener('pointerup', () => {
  if (!drag) return;
  drag = null;
  carousel.classList.remove('is-dragging');
  const cards = $$('.person', carousel);
  const nearest = cards.reduce((best, card) => (Math.abs(card.offsetLeft - carousel.scrollLeft - carousel.offsetLeft) < Math.abs(best.offsetLeft - carousel.scrollLeft - carousel.offsetLeft) ? card : best), cards[0]);
  carousel.scrollTo({ left: nearest.offsetLeft - parseFloat(getComputedStyle(carousel).paddingLeft), behavior: 'smooth' });
});

/* ---------- Trajetória e prêmios ---------- */
function li(children, className) {
  const item = document.createElement('li');
  if (className) item.className = className;
  item.append(...children);
  return item;
}
function tag(name, text) { const n = document.createElement(name); n.textContent = text; return n; }

$('#timeline').append(...MARCOS.map((m) => li([tag('time', m.quando), tag('h3', m.titulo), tag('p', m.texto)], m.agora ? 'is-now' : '')));
if (PREMIOS.length) {
  $('#awards').hidden = false;
  $('#awards-list').append(...PREMIOS.map((p) => li([tag('b', p.titulo), tag('span', [p.evento, p.detalhe].filter(Boolean).join(' · '))])));
}
