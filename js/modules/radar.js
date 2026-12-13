/* Radar sonoro heurístico (Web Audio API).
   Regras escritas a partir da literatura sobre alarmes; os limiares
   NÃO foram validados em campo. Não substitui detector certificado. */

import { $, el, capitalize, on, hora } from '../core/dom.js';
import { store, getSettings, updateSettings } from '../core/storage.js';
import { ALERTS, raiseAlert, vibrate } from '../core/haptics.js';
import { listen, stopListening, sttSupported, findKeyword, keywordList, sttErrorMessage } from '../core/stt.js';
import { toast } from '../core/toast.js';
import { isNative, keepAwake } from '../core/native.js';

const LOG_SIZE = 8;
let audio = null;          // { stream, ctx, analyser, raf, wake }
let fakeUntil = 0;         // espectro animado dos avisos simulados
let idleRaf = 0;
let log = [];
let lastName = 0;

/** Limiar RMS a partir da sensibilidade (1 a 100). Padrão 50 -> cerca de 0,063. */
export const thresholdFor = (sensitivity) => 0.4 * Math.pow(0.025, sensitivity / 100);
/** Inverso: sensibilidade que gera um limiar. */
const sensitivityFor = (threshold) => Math.round(Math.min(100, Math.max(1, (100 * Math.log(threshold / 0.4)) / Math.log(0.025))));
/** Posição (0 a 100 %) de um valor RMS no medidor (escala de raiz quadrada). */
const meterPercent = (rms) => Math.min(100, Math.sqrt(rms / 0.4) * 100);

/* ---------- Interface ---------- */
function setStatus(text) { $('#radar-status').textContent = text; }

function setRunningUi(running) {
  const button = $('#radar-toggle');
  button.querySelector('span').textContent = running ? 'Desligar radar' : 'Ligar radar';
  button.setAttribute('aria-pressed', String(running));
  $('#radar-panel').classList.toggle('is-on', running);
  setStatus(running ? 'Ouvindo o ambiente' : 'Desligado');
}

function updateThresholdMark() {
  $('#meter-mark').style.left = `${meterPercent(thresholdFor(getSettings().sensitivity))}%`;
}

function renderLog() {
  const list = $('#alert-log');
  if (!log.length) { list.replaceChildren(el('li', { class: 'muted', text: 'Nenhum aviso ainda.' })); return; }
  // (cada linha: cor do aviso, texto e hora)
  list.replaceChildren(...log.map((entry) => el('li', {},
    el('span', { class: 'sim-dot', style: `background:${ALERTS[entry.type].color}` }),
    el('span', { class: 'grow', text: entry.detail ? `${entry.label} · ${entry.detail}` : entry.label }),
    el('time', { text: hora(entry.time) }))));
}

function renderSimulations() {
  $('#sim-grid').replaceChildren(...Object.entries(ALERTS).map(([type, alert]) => el('button', {
    type: 'button', class: 'chip',
    onclick: () => simulate(type),
  }, el('span', { class: 'sim-dot', style: `background:${alert.color}` }), alert.label)));
}

/** Mostra um aviso sem microfone (para testar e para a apresentação). */
export function simulate(type, detail = '') {
  fakeUntil = performance.now() + 1400;
  if (!audio) startIdleSpectrum();
  const name = getSettings().name || 'você';
  raiseAlert(type, detail || (type === 'nome' ? `Disseram “${name}”` : 'Simulação'));
}

/* ---------- Espectro ---------- */
function drawSpectrum(values) {
  const canvas = $('#spectrum');
  const ctx = canvas.getContext('2d');
  const color = '#FF9E5E';   // laranja claro sobre o visor escuro (contraste 7,9:1)
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color;
  const bars = values.length;
  const gap = 4;
  const width = (canvas.width - gap * (bars - 1)) / bars;
  values.forEach((v, i) => {
    const h = Math.max(2, (v / 255) * (canvas.height - 6));
    ctx.fillRect(i * (width + gap), canvas.height - h, width, h);
  });
}

/** Espectro ilustrativo quando o microfone está desligado (avisos simulados). */
function startIdleSpectrum() {
  cancelAnimationFrame(idleRaf);
  const step = () => {
    const now = performance.now();
    const active = now < fakeUntil;
    const values = Array.from({ length: 32 }, (_, i) => {
      if (!active) return 0;
      const wave = Math.sin(now / 90 + i * 0.6) * 0.5 + 0.5;
      const peak = i > 18 && i < 25 ? 1 : 0.45;
      return 40 + wave * 200 * peak * Math.random();
    });
    drawSpectrum(values);
    if (active && !audio) idleRaf = requestAnimationFrame(step);
    else if (!audio) drawSpectrum(new Array(32).fill(0));
  };
  idleRaf = requestAnimationFrame(step);
}

/* ---------- Microfone e análise ---------- */
async function requestWakeLock() {
  if (isNative()) { await keepAwake(true); return; }
  try {
    if ('wakeLock' in navigator && audio) audio.wake = await navigator.wakeLock.request('screen');
  } catch { /* sem bloqueio de tela: a tela pode apagar */ }
}

export async function startRadar() {
  if (audio) return;
  if (store.isDemo()) { toast('No modo demonstração, use os botões de aviso abaixo.'); return; }
  if (!navigator.mediaDevices?.getUserMedia) { toast('Este navegador não dá acesso ao microfone.'); return; }
  const button = $('#radar-toggle');
  button.disabled = true;
  setStatus('Pedindo acesso ao microfone…');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.5;
    ctx.createMediaStreamSource(stream).connect(analyser);
    audio = { stream, ctx, analyser, raf: 0, wake: null, rmsSamples: null };
    cancelAnimationFrame(idleRaf);
    await requestWakeLock();
    setRunningUi(true);
    loop();
    if ($('#radar-name').checked) startNameWatch();
  } catch {
    setStatus('Microfone bloqueado ou indisponível');
    toast(isNative()
      ? 'Não consegui usar o microfone. Libere em Configurações > Apps > MUDA Hub > Permissões.'
      : 'Não consegui usar o microfone. Libere o acesso no cadeado da barra de endereço.');
  } finally {
    button.disabled = false;
  }
}

export function stopRadar() {
  if (!audio) return;
  cancelAnimationFrame(audio.raf);
  audio.stream.getTracks().forEach((t) => t.stop());
  audio.ctx.close();
  try { audio.wake?.release(); } catch { /* já liberado */ }
  if (isNative()) keepAwake(false);
  audio = null;
  stopListening();
  setRunningUi(false);
  $('#meter-fill').style.width = '0';
  drawSpectrum(new Array(32).fill(0));
}

function loop() {
  const { analyser, ctx } = audio;
  const time = new Float32Array(analyser.fftSize);
  const freq = new Uint8Array(analyser.frequencyBinCount);
  const hzPerBin = ctx.sampleRate / analyser.fftSize;
  const lo = Math.floor(2000 / hzPerBin);
  const hi = Math.ceil(4500 / hzPerBin);

  // Estado das regras
  let soundStart = 0, quietSince = 0, lastAlert = 0, continuous = false;
  let toneStart = 0, toneBefore = false, pulses = [];
  let bassAvg = 0, lastBeat = 0;

  const frame = () => {
    if (!audio) return;
    const now = performance.now();
    analyser.getFloatTimeDomainData(time);
    analyser.getByteFrequencyData(freq);

    let sum = 0;
    for (let i = 0; i < time.length; i++) sum += time[i] * time[i];
    const rms = Math.sqrt(sum / time.length);
    if (audio.rmsSamples) audio.rmsSamples.push(rms);
    const limit = thresholdFor(getSettings().sensitivity);
    const rhythm = $('#radar-rhythm').checked;

    $('#meter-fill').style.width = `${meterPercent(rms)}%`;
    drawSpectrum(Array.from({ length: 32 }, (_, i) => freq[1 + i * 3]));

    // Alarme tonal: pico forte e estreito entre 2 e 4,5 kHz, repetido (padrão T3) ou contínuo
    let peak = 0, bandSum = 0;
    for (let i = lo; i <= hi; i++) { bandSum += freq[i]; if (freq[i] > peak) peak = freq[i]; }
    const tone = peak > 140 && peak > (bandSum / (hi - lo + 1)) * 2.2;
    if (tone && !toneBefore) pulses.push(now);
    toneBefore = tone;
    pulses = pulses.filter((p) => now - p < 6000);
    toneStart = tone ? (toneStart || now) : 0;
    if (!rhythm && now - lastAlert > 6000 && (pulses.length >= 3 || (toneStart && now - toneStart > 1500))) {
      lastAlert = now;
      pulses = [];
      raiseAlert('alarme');
    }

    if (rhythm) {
      // Graves (bins 1 a 3) acima da média móvel = batida. Máximo de 3 pulsos por segundo.
      const bass = (freq[1] + freq[2] + freq[3]) / 3;
      bassAvg = bassAvg * 0.95 + bass * 0.05;
      if (bass > 90 && bass > bassAvg * 1.35 && now - lastBeat > 350) {
        lastBeat = now;
        vibrate(40);
        const main = $('#main');
        main.classList.add('rhythm-pulse');
        setTimeout(() => main.classList.remove('rhythm-pulse'), 120);
      }
    } else if (rms > limit) {
      if (!soundStart) { soundStart = now; continuous = false; }
      quietSince = 0;
      if (now - soundStart > 1500 && now - lastAlert > 2500) {
        continuous = true;
        lastAlert = now;
        raiseAlert('continuo');
      }
    } else if (soundStart) {
      if (!quietSince) quietSince = now;
      if (now - quietSince > 200) {
        const duration = quietSince - soundStart;
        if (!continuous && now - lastAlert > 800) {
          lastAlert = now;
          raiseAlert(duration < 350 ? 'impacto' : 'voz');
        }
        soundStart = 0;
        quietSince = 0;
      }
    }
    audio.raf = requestAnimationFrame(frame);
  };
  audio.raf = requestAnimationFrame(frame);
}

/** Mede 3 s de som ambiente e ajusta a sensibilidade para disparar a cerca de 4x esse nível. */
async function calibrate() {
  if (!audio) { toast('Ligue o radar antes de calibrar.'); return; }
  const button = $('#radar-calibrate');
  button.disabled = true;
  setStatus('Calibrando: fique em silêncio por 3 segundos…');
  audio.rmsSamples = [];
  await new Promise((r) => setTimeout(r, 3000));
  const samples = audio?.rmsSamples || [];
  if (audio) audio.rmsSamples = null;
  button.disabled = false;
  if (!samples.length) { setRunningUi(!!audio); return; }
  const ambient = samples.reduce((a, b) => a + b, 0) / samples.length;
  const sensitivity = sensitivityFor(Math.max(ambient * 4, 0.01));
  updateSettings({ sensitivity });
  $('#radar-sens').value = sensitivity;
  updateThresholdMark();
  setRunningUi(true);
  toast(`Sensibilidade ajustada para ${sensitivity}.`);
}

/* ---------- Alerta de nome (reconhecimento de voz) ---------- */
function startNameWatch() {
  if (!sttSupported()) { toast(sttErrorMessage('unsupported')); $('#radar-name').checked = false; return; }
  if (!keywordList(getSettings()).length) { toast('Informe seu nome em Ajustes para usar este aviso.'); $('#radar-name').checked = false; return; }
  listen({
    onText: (text) => {
      const word = findKeyword(text, keywordList(getSettings()));
      if (word && Date.now() - lastName > 6000) { lastName = Date.now(); raiseAlert('nome', `Disseram “${capitalize(word)}”`); }
    },
    onError: (code) => { toast(sttErrorMessage(code)); $('#radar-name').checked = false; },
  });
}

export function initRadar() {
  renderSimulations();
  renderLog();
  drawSpectrum(new Array(32).fill(0));
  $('#radar-sens').value = getSettings().sensitivity;
  updateThresholdMark();

  $('#radar-toggle').addEventListener('click', () => (audio ? stopRadar() : startRadar()));
  $('#radar-sens').addEventListener('input', (e) => { updateSettings({ sensitivity: Number(e.target.value) }); updateThresholdMark(); });
  $('#radar-calibrate').addEventListener('click', calibrate);
  $('#radar-name').addEventListener('change', (e) => {
    if (!audio) return;
    if (e.target.checked) startNameWatch(); else stopListening();
  });

  document.addEventListener('visibilitychange', () => {
    // O bloqueio de tela cai quando a aba fica oculta; pede de novo ao voltar.
    if (document.visibilityState === 'visible' && audio && (!audio.wake || audio.wake.released)) requestWakeLock();
  });

  on('alert', (entry) => {
    log = [entry, ...log].slice(0, LOG_SIZE);
    renderLog();
  });
  on('route', (view) => {
    if (view !== 'radar' && audio) { stopRadar(); toast('Radar desligado ao sair da tela.'); }
  });
  on('stop-all', stopRadar);
  on('data-reset', () => {
    log = [];
    renderLog();
    $('#radar-sens').value = getSettings().sensitivity;
    updateThresholdMark();
  });
}
