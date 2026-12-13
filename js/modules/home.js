/* Início: boas-vindas, fala rápida, chamar atenção, mais usadas
   e ferramentas ordenadas pelo Modo Camaleão. */

import { $, el, icon, on, emit, pictogram } from '../core/dom.js';
import { store, getSettings, updateSettings } from '../core/storage.js';
import { say, speak } from '../core/tts.js';
import { beep, vibrate, flash } from '../core/haptics.js';
import { QUICK, ATTENTION_TEXT } from '../data/phrases.js';
import { PROFILES, rankModules, RECOMMENDED_MIN, profileDefaults } from '../data/profiles.js';

export const getProfiles = () => store.get('perfis', []);

export function setProfiles(list) {
  store.set('perfis', list);
  emit('profiles', list);
}

/** Chips de perfil (usados nas boas-vindas e em Ajustes). */
export function renderProfileChips(container, selected, onChange) {
  container.replaceChildren(...PROFILES.map((profile) => {
    const pressed = selected.includes(profile.id);
    return el('button', {
      type: 'button', class: 'chip', text: profile.label, 'aria-pressed': String(pressed),
      onclick: () => {
        const next = pressed ? selected.filter((p) => p !== profile.id) : [...selected, profile.id];
        onChange(next);
      },
    });
  }));
}

/** Sinal para quem está perto: tom de 880 Hz, cor, vibração e voz. */
export function callAttention() {
  beep(880, 0.4);
  vibrate([300, 100, 300]);
  flash('Com licença!', '#FFD400', { textColor: '#000000', detail: 'Preciso de ajuda para me comunicar.' });
  setTimeout(() => speak(ATTENTION_TEXT), 450);
}

/* ---------- Desenho da tela ---------- */
function renderGreeting() {
  const { name } = getSettings();
  $('#h-inicio').textContent = name ? `Olá, ${name}!` : 'Olá!';
}

function renderQuick() {
  $('#quick-grid').replaceChildren(...QUICK.map((item) => el('button', {
    type: 'button', class: `pic c-${item.cls || 'plain'} quick-key`, 'aria-label': `${item.label}: ${item.text}`,
    onclick: () => say(item.text),
  }, pictogram(item), el('span', { class: 'label', text: item.label }))));
}

function renderRecent() {
  const usage = store.get('uso', {});
  const top = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([text]) => text);
  $('#recent-wrap').hidden = top.length === 0;
  $('#recent-list').replaceChildren(...top.map((text) => el('button', {
    type: 'button', class: 'list-row say-row', onclick: () => say(text),
  }, icon('speaker'), el('span', { class: 'grow', text }))));
}

function renderModules() {
  const profiles = getProfiles();
  const ranked = rankModules(profiles);
  $('#module-list').replaceChildren(...ranked.map((module) => {
    const recommended = profiles.length > 0 && module.points >= RECOMMENDED_MIN;
    return el('a', { href: `#${module.id}`, class: 'list-row tool-row', style: `--accent:${module.color}` },
      el('span', { class: 'tool-icon' }, icon(module.icon)),
      el('span', { class: 'grow' },
        el('b', { text: module.title }),
        el('span', { class: 'tool-desc', text: module.description }),
        recommended ? el('span', { class: 'tool-tag', text: 'Sugerido para o seu perfil' }) : null),
      icon('next'));
  }));
}

/* ---------- Boas-vindas (primeiro uso) ---------- */
function setupOnboarding() {
  const form = $('#onboarding');
  let chosen = [];
  const draw = () => {
    renderProfileChips($('#onb-profiles'), chosen, (next) => { chosen = next; draw(); });
    $('#onb-libras').hidden = !chosen.includes('surdo');
  };
  const show = () => {
    form.hidden = store.get('onboarded', false);
    chosen = getProfiles();
    $('#onb-name').value = getSettings().name;
    draw();
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    updateSettings({ name: $('#onb-name').value.trim(), ...profileDefaults(chosen) });
    setProfiles(chosen);
    store.set('onboarded', true);
    form.hidden = true;
    renderAll();
  });
  $('#onb-skip').addEventListener('click', () => {
    store.set('onboarded', true);
    form.hidden = true;
  });
  return show;
}

function renderAll() {
  renderGreeting();
  renderRecent();
  renderModules();
}

export function initHome() {
  renderQuick();
  const showOnboarding = setupOnboarding();
  showOnboarding();
  renderAll();
  $('#btn-attention').addEventListener('click', callAttention);
  on('usage', renderRecent);
  on('profiles', renderModules);
  on('settings', renderGreeting);
  on('data-reset', () => { showOnboarding(); renderAll(); });
}
