/* Armazenamento local (localStorage) com prefixo "muda.".
   No modo demonstração, leituras e escritas vão para a memória:
   os dados reais do usuário não são tocados. */

import { emit } from './dom.js';

const NS = 'muda.';
let demoMemory = null;

const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

export const store = {
  get(key, fallback) {
    if (demoMemory) return demoMemory.has(key) ? clone(demoMemory.get(key)) : clone(fallback);
    try {
      const raw = localStorage.getItem(NS + key);
      return raw === null ? clone(fallback) : JSON.parse(raw);
    } catch {
      return clone(fallback);
    }
  },

  set(key, value) {
    if (demoMemory) { demoMemory.set(key, clone(value)); return true; }
    try {
      localStorage.setItem(NS + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key) {
    if (demoMemory) { demoMemory.delete(key); return; }
    try { localStorage.removeItem(NS + key); } catch { /* sem acesso ao armazenamento */ }
  },

  /** Todas as chaves reais do MUDA, para a cópia de segurança. */
  exportAll() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(NS)) data[key] = JSON.parse(localStorage.getItem(key));
      }
    } catch { /* ignora chaves ilegíveis */ }
    return { app: 'MUDA Hub', versao: 1, criadoEm: new Date().toISOString(), dados: data };
  },

  /** Restaura uma cópia. Só aceita chaves com o prefixo do MUDA. */
  importAll(backup) {
    const data = backup && typeof backup === 'object' && backup.dados ? backup.dados : backup;
    if (!data || typeof data !== 'object') throw new Error('Arquivo sem dados do MUDA.');
    const entries = Object.entries(data).filter(([key]) => key.startsWith(NS));
    if (!entries.length) throw new Error('Arquivo sem dados do MUDA.');
    for (const [key, value] of entries) localStorage.setItem(key, JSON.stringify(value));
    return entries.length;
  },

  /** Apaga todos os dados do MUDA neste navegador (direito de eliminação, LGPD). */
  wipe() {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(NS)).forEach((k) => localStorage.removeItem(k));
    } catch { /* sem acesso ao armazenamento */ }
  },

  enterDemo(seed = {}) { demoMemory = new Map(Object.entries(clone(seed))); },
  exitDemo() { demoMemory = null; },
  isDemo() { return demoMemory !== null; },
};

/* ---------- Configurações ---------- */
export const DEFAULT_SETTINGS = {
  name: '',
  theme: 'system',        // system | light | dark
  fontSize: 18,           // 14 a 30 px (base de todos os rem)
  enlarged: false,        // alvos de 72 px
  calm: false,            // sem animações
  contrast: false,        // alto contraste (baixa visão)
  voice: '',
  pitch: 1,
  rate: 1,
  vibration: true,
  flash: true,
  keywords: '',
  scanInterval: 1.5,      // segundos
  libras: false,
  sensitivity: 50,        // radar, 1 a 100
  sttNoticeSeen: false,   // aviso de privacidade da legenda
};

export function getSettings() {
  return { ...DEFAULT_SETTINGS, ...store.get('cfg', {}) };
}

export function updateSettings(patch) {
  const next = { ...getSettings(), ...patch };
  store.set('cfg', next);
  emit('settings', next);
  return next;
}

/* ---------- Uso das frases (para "Mais usadas" e sugestões) ---------- */
export function recordUsage(text) {
  const usage = store.get('uso', {});
  usage[text] = (usage[text] || 0) + 1;
  store.set('uso', usage);
  const history = store.get('historico', []);
  store.set('historico', [text, ...history.filter((t) => t !== text)].slice(0, 12));
  emit('usage');
}
