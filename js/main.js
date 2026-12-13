/* MUDA Hub · ponto de entrada.
   Liga os módulos, controla as telas pelo endereço (#inicio, #falar…),
   aplica os ajustes e registra o service worker (PWA offline). */

import { $, $$, emit } from './core/dom.js';
import { getSettings, updateSettings } from './core/storage.js';
import { initHome } from './modules/home.js';
import { initTalk } from './modules/talk.js';
import { initBoard } from './modules/board.js';
import { initRadar } from './modules/radar.js';
import { initSos } from './modules/sos.js';
import { initSettings, applySettings, resolveTheme } from './modules/settings.js';
import { enableLibras } from './modules/libras.js';
import { initDemo } from './modules/demo.js';
import { isNative, plugin } from './core/native.js';
import { isSosOpen, closeSos } from './modules/sos.js';

export const APP_VERSION = '2.0.0';

const VIEWS = {
  inicio: 'Início',
  falar: 'Falar e ouvir',
  figuras: 'Quadro de figuras',
  radar: 'Radar sonoro',
  ajustes: 'Ajustes',
};
let currentView = null;

/** Mostra a tela pedida no endereço. */
function route() {
  const requested = location.hash.slice(1);
  const view = requested in VIEWS ? requested : 'inicio';
  if (view === currentView) return;
  const firstLoad = currentView === null;
  currentView = view;

  emit('stop-all');
  $$('.view').forEach((section) => section.classList.toggle('is-active', section.id === `view-${view}`));
  $$('.tab').forEach((tab) => {
    if (tab.dataset.tab === view) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  document.title = view === 'inicio' ? 'MUDA Hub' : `${VIEWS[view]} · MUDA Hub`;
  emit('route', view);

  if (!firstLoad) {
    window.scrollTo(0, 0);
    $('#main').focus({ preventScroll: true });
  }
}

function registerServiceWorker() {
  if (isNative()) return;   // no APK os arquivos já estão dentro do app
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  navigator.serviceWorker.register('sw.js').catch(() => { /* sem modo offline */ });
}

/** Altura da barra fixa do topo, usada pelo visor de frases (que também fica fixo). */
function trackChromeHeight() {
  const chrome = $('.chrome');
  const set = () => document.documentElement.style.setProperty('--chrome-h', `${chrome.offsetHeight}px`);
  set();
  if ('ResizeObserver' in window) new ResizeObserver(set).observe(chrome);
}

/** Integração com o Android: botão voltar e cor dos ícones das barras do sistema. */
async function setupNative() {
  document.documentElement.classList.add('is-native');
  const app = await plugin('App');
  app.addListener('backButton', ({ canGoBack }) => {
    const dialog = $('#dialog');
    if (isSosOpen()) closeSos();
    else if (dialog.open) dialog.close();
    else if (!$('#flash').hidden) $('#flash').hidden = true;
    else if (canGoBack && location.hash && location.hash !== '#inicio') history.back();
    else app.minimizeApp().catch(() => app.exitApp());
  });
  const { SystemBars } = await import('./vendor/capacitor-core.js');
  const paint = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    SystemBars.setStyle({ style: dark ? 'DARK' : 'LIGHT', bar: 'StatusBar' }).catch(() => {});
    SystemBars.setStyle({ style: dark ? 'DARK' : 'LIGHT', bar: 'NavigationBar' }).catch(() => {});
  };
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

function start() {
  applySettings();
  initHome();
  initTalk();
  initBoard();
  initRadar();
  initSos();
  initSettings();
  initDemo();

  $('#btn-theme').addEventListener('click', () => {
    updateSettings({ theme: resolveTheme(getSettings().theme) === 'dark' ? 'light' : 'dark' });
  });

  window.addEventListener('hashchange', route);
  route();
  trackChromeHeight();
  const version = $('#app-version');
  if (version) version.textContent = `${APP_VERSION}${isNative() ? ' (Android)' : ''}`;
  if (isNative()) setupNative().catch(() => {});

  if (getSettings().libras) enableLibras();
  registerServiceWorker();
}

start();
