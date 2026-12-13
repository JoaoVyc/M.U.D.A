/* Ajustes: perfil, aparência, voz, avisos, Libras, SOS,
   cópia de segurança e apagar dados (LGPD). */

import { $, el, on, download, formatNum } from '../core/dom.js';
import { store, getSettings, updateSettings } from '../core/storage.js';
import { speak, portugueseVoices, ttsSupported, ptInstalled, installVoices } from '../core/tts.js';
import { isNative } from '../core/native.js';
import { toast, confirmDialog } from '../core/toast.js';
import { canVibrate } from '../core/haptics.js';
import { getProfiles, setProfiles, renderProfileChips } from './home.js';
import { enableLibras, disableLibras } from './libras.js';

const FONT_MIN = 14;
const FONT_MAX = 30;

/* ---------- Aplicar configurações na página ---------- */
export function resolveTheme(theme) {
  if (theme === 'dark' || theme === 'light') return theme;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applySettings(settings = getSettings()) {
  const root = document.documentElement;
  const theme = resolveTheme(settings.theme);
  root.dataset.theme = theme;
  root.style.fontSize = `${settings.fontSize}px`;
  root.classList.toggle('enlarged', !!settings.enlarged);
  root.classList.toggle('calm', !!settings.calm);
  root.classList.toggle('contrast', !!settings.contrast);
  $('meta[name="theme-color"]').setAttribute('content', theme === 'dark' ? '#000000' : '#F2F3F7');
}

/* ---------- Desenho dos controles ---------- */
function renderVoices() {
  const select = $('#set-voice');
  const voices = portugueseVoices();
  const current = getSettings().voice;
  select.replaceChildren(
    el('option', { value: '', text: ttsSupported() ? 'Automática (português do Brasil)' : 'Sem voz neste navegador' }),
    ...voices.map((v) => el('option', { value: v.name, text: `${v.name} (${v.lang})` })),
  );
  select.value = voices.some((v) => v.name === current) ? current : '';
  const note = $('#voice-note');
  if (isNative() && !ptInstalled) {
    note.replaceChildren(
      el('span', { text: 'A voz em português não está instalada neste aparelho. ' }),
      el('button', { type: 'button', class: 'key key--link', text: 'Instalar voz', onclick: installVoices }),
    );
    note.hidden = false;
  } else {
    note.hidden = true;
  }
}

function syncControls(s = getSettings()) {
  if (document.activeElement !== $('#set-name')) $('#set-name').value = s.name;
  $('#set-theme').value = s.theme;
  $('#set-font').value = s.fontSize;
  $('#out-font').textContent = `${s.fontSize} px`;
  $('#set-enlarged').checked = s.enlarged;
  $('#set-calm').checked = s.calm;
  $('#set-contrast').checked = s.contrast;
  $('#set-pitch').value = s.pitch;
  $('#set-rate').value = s.rate;
  $('#out-set-pitch').textContent = formatNum(s.pitch);
  $('#out-set-rate').textContent = formatNum(s.rate);
  $('#set-vibration').checked = s.vibration;
  $('#set-flash').checked = s.flash;
  if (document.activeElement !== $('#set-keywords')) $('#set-keywords').value = s.keywords;
  $('#set-scan').value = s.scanInterval;
  $('#out-scan').textContent = `${formatNum(s.scanInterval)} s`;
  $('#set-libras').checked = s.libras;
}

function renderProfiles() {
  renderProfileChips($('#set-profiles'), getProfiles(), (next) => { setProfiles(next); renderProfiles(); });
}

function fillSosForm() {
  const data = store.get('sos', {});
  for (const input of $('#sos-form').elements) {
    if (input.name) input.value = data[input.name] || '';
  }
}

function setFont(size) {
  updateSettings({ fontSize: Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(size))) });
}

/* ---------- Instalação como aplicativo (PWA) ---------- */
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  $('#btn-install').hidden = false;
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  $('#btn-install').hidden = true;
  toast('MUDA Hub instalado.');
});

export function initSettings() {
  if (isNative()) {
    $('#privacy-stt').textContent = 'A legenda ao vivo usa o reconhecimento de voz do Android. Sem internet, ela só funciona se o pacote de português offline estiver baixado (Configurações > Google > Reconhecimento de voz offline); com internet, o Google pode processar o áudio. Os dados de saúde do SOS são sensíveis (LGPD): a cópia de segurança não é criptografada, guarde-a com cuidado.';
  }
  renderVoices();
  renderProfiles();
  fillSosForm();
  syncControls();
  if (!canVibrate) {
    $('#set-vibration').closest('.switch').querySelector('span').textContent = 'Vibração (este aparelho ou navegador não vibra)';
  }

  // Perfil
  $('#set-name').addEventListener('input', (e) => updateSettings({ name: e.target.value.trim() }));

  // Aparência
  $('#set-theme').addEventListener('change', (e) => updateSettings({ theme: e.target.value }));
  $('#set-font').addEventListener('input', (e) => setFont(Number(e.target.value)));
  $('#font-minus').addEventListener('click', () => setFont(getSettings().fontSize - 2));
  $('#font-plus').addEventListener('click', () => setFont(getSettings().fontSize + 2));
  $('#set-enlarged').addEventListener('change', (e) => updateSettings({ enlarged: e.target.checked }));
  $('#set-calm').addEventListener('change', (e) => updateSettings({ calm: e.target.checked }));
  $('#set-contrast').addEventListener('change', (e) => updateSettings({ contrast: e.target.checked }));

  // Voz
  $('#set-voice').addEventListener('change', (e) => updateSettings({ voice: e.target.value }));
  $('#set-pitch').addEventListener('input', (e) => updateSettings({ pitch: Number(e.target.value) }));
  $('#set-rate').addEventListener('input', (e) => updateSettings({ rate: Number(e.target.value) }));
  $('#btn-test-voice').addEventListener('click', () => speak('Olá! Esta é a voz do MUDA.'));

  // Avisos
  $('#set-vibration').addEventListener('change', (e) => updateSettings({ vibration: e.target.checked }));
  $('#set-flash').addEventListener('change', (e) => updateSettings({ flash: e.target.checked }));
  $('#set-keywords').addEventListener('input', (e) => updateSettings({ keywords: e.target.value }));
  $('#set-scan').addEventListener('input', (e) => updateSettings({ scanInterval: Number(e.target.value) }));

  // Libras
  $('#set-libras').addEventListener('change', (e) => {
    updateSettings({ libras: e.target.checked });
    if (e.target.checked) enableLibras(); else disableLibras();
  });

  // SOS: salva a cada digitação
  $('#sos-form').addEventListener('input', () => {
    const data = Object.fromEntries([...$('#sos-form').elements].filter((i) => i.name).map((i) => [i.name, i.value.trim()]));
    store.set('sos', data);
  });
  $('#sos-form').addEventListener('submit', (e) => e.preventDefault());

  // Dados
  $('#btn-export').addEventListener('click', () => {
    if (store.isDemo()) { toast('Saia do modo demonstração para baixar seus dados.'); return; }
    download(`muda-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(store.exportAll(), null, 2), 'application/json');
    toast('Cópia baixada. Ela contém seus dados de saúde: guarde com cuidado.');
  });
  $('#btn-import').addEventListener('click', () => {
    if (store.isDemo()) { toast('Saia do modo demonstração para restaurar dados.'); return; }
    $('#import-file').click();
  });
  $('#import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const count = store.importAll(JSON.parse(await file.text()));
      toast(`${count} itens restaurados. Recarregando…`);
      setTimeout(() => location.reload(), 900);
    } catch (error) {
      toast(`Não consegui restaurar: ${error.message || 'arquivo inválido.'}`);
    }
  });
  $('#btn-wipe').addEventListener('click', async () => {
    if (store.isDemo()) { toast('Saia do modo demonstração para apagar seus dados.'); return; }
    const ok = await confirmDialog({
      title: 'Apagar todos os dados?',
      message: 'Frases, figuras, ajustes e o cartão de SOS serão apagados deste aparelho. Isso não pode ser desfeito.',
      confirmLabel: 'Apagar tudo',
      danger: true,
    });
    if (!ok) return;
    store.wipe();
    location.reload();
  });

  // Instalar
  $('#btn-install').addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $('#btn-install').hidden = true;
  });

  on('settings', (s) => { applySettings(s); syncControls(s); });
  on('voices', renderVoices);
  on('profiles', renderProfiles);
  on('data-reset', () => { applySettings(); syncControls(); renderProfiles(); fillSosForm(); renderVoices(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (getSettings().theme === 'system') applySettings();
  });
}

