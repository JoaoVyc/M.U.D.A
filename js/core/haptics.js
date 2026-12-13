/* Vibração, aviso colorido em tela cheia e sinal sonoro.
   O aviso é um painel de cor sólida por 1,5 s: nunca pisca
   (WCAG 2.3.1, no máximo 3 lampejos por segundo). */

import { $, emit } from './dom.js';
import { getSettings } from './storage.js';
import { toast } from './toast.js';
import { isNative, plugin } from './native.js';

export const canVibrate = isNative() || typeof navigator.vibrate === 'function';

/** No APK, toca o padrão [vibra, pausa, vibra...] com o motor nativo. */
async function vibrateNative(pattern) {
  const haptics = await plugin('Haptics');
  const steps = Array.isArray(pattern) ? pattern : [pattern];
  let wait = 0;
  steps.forEach((ms, i) => {
    if (i % 2 === 0) setTimeout(() => haptics.vibrate({ duration: ms }).catch(() => {}), wait);
    wait += ms;
  });
}

export function vibrate(pattern) {
  if (!canVibrate || !getSettings().vibration) return false;
  if (isNative()) { vibrateNative(pattern); return true; }
  try { return navigator.vibrate(pattern); } catch { return false; }
}

/** Tipos de aviso: rótulo, cor (texto branco >= 5,2:1) e padrão de vibração em ms. */
export const ALERTS = {
  impacto: { label: 'Batida ou impacto', color: '#9A3D00', pattern: [200] },
  voz: { label: 'Voz ou chamada', color: '#2457D6', pattern: [120, 80, 120] },
  continuo: { label: 'Som forte contínuo', color: '#7A1FA2', pattern: [400, 120, 400] },
  alarme: { label: 'Alarme ou campainha', color: '#C8102E', pattern: [500, 150, 500, 150, 500] },
  nome: { label: 'Chamaram você!', color: '#007A68', pattern: [300, 100, 300, 100, 600] },
};

let flashTimer;
export function flash(title, color, { detail = '', textColor = '#FFFFFF', ms = 1500 } = {}) {
  if (!getSettings().flash) { toast(detail ? `${title} ${detail}` : title); return; }
  const layer = $('#flash');
  layer.replaceChildren(document.createTextNode(title));
  if (detail) {
    const small = document.createElement('small');
    small.textContent = detail;
    layer.append(small);
  }
  layer.style.background = color;
  layer.style.color = textColor;
  layer.hidden = false;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { layer.hidden = true; }, ms);
}

/** Dispara um aviso completo: cor, vibração e registro no histórico. */
export function raiseAlert(type, detail = '') {
  const alert = ALERTS[type];
  if (!alert) return;
  vibrate(alert.pattern);
  flash(alert.label, alert.color, { detail });
  emit('alert', { type, label: alert.label, detail, time: new Date() });
}

/** Tom curto (onda quadrada) para chamar a atenção de quem está perto. */
export function beep(frequency = 880, seconds = 0.4) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = frequency;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
    osc.onended = () => ctx.close();
  } catch { /* áudio indisponível */ }
}

/* Toque no aviso fecha antes do tempo */
document.addEventListener('click', (event) => {
  if (event.target.closest('#flash')) $('#flash').hidden = true;
});
