/* Atalhos de DOM e um barramento de eventos simples entre módulos. */

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/**
 * Cria um elemento. Exemplo: el('button', { class: 'key', onclick: fn }, 'Texto')
 * Texto é sempre inserido como texto (nunca como HTML), o que evita injeção.
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') node.style.cssText = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (key.includes('-') || key === 'role' || key === 'for') node.setAttribute(key, value === true ? '' : value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
/** Ícone do sprite definido no index.html */
export function icon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

/** Figura: pictograma local (OpenMoji) ou, nas figuras próprias, o emoji digitado. */
export function pictogram(item, size = '') {
  if (item && item.pic) {
    return el('img', { src: `assets/pics/${item.pic}.svg`, alt: '', class: size, draggable: false, width: 72, height: 72 });
  }
  return el('span', { class: `emoji ${size}`.trim(), 'aria-hidden': 'true', text: (item && item.emoji) || '•' });
}

export const hora = (date = new Date()) =>
  date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const formatNum = (n, digits = 1) =>
  Number(n).toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Baixa um texto como arquivo. No APK, salva e abre o menu de compartilhar. */
export function download(filename, content, type = 'text/plain;charset=utf-8') {
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
    import('./native.js').then((n) => n.shareTextFile(filename, content)).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const capitalize = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- Barramento de eventos ---------- */
const bus = new EventTarget();
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export function on(type, handler) {
  const listener = (event) => handler(event.detail);
  bus.addEventListener(type, listener);
  return () => bus.removeEventListener(type, listener);
}
