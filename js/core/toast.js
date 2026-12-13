/* Avisos curtos, faixa de fala e diálogos acessíveis
   (substituem alert, confirm e prompt do navegador). */

import { $, el } from './dom.js';

/* ---------- Toast ---------- */
export function toast(message, { action, timeout = 4500 } = {}) {
  const box = $('#toasts');
  const item = el('div', { class: 'toast', role: 'status' }, el('span', { class: 'grow', text: message }));
  if (action) {
    item.append(el('button', {
      type: 'button',
      text: action.label,
      onclick: () => { action.run(); item.remove(); },
    }));
  }
  box.append(item);
  setTimeout(() => item.remove(), timeout);
  while (box.children.length > 3) box.firstChild.remove();
}

/* ---------- Faixa de fala: mostra em letras grandes o que o app está falando ---------- */
export function showSpeech(text) {
  $('#speech-text').textContent = text;
  $('#speech-strip').hidden = false;
}
export function hideSpeech() {
  $('#speech-strip').hidden = true;
}

/* ---------- Diálogos ---------- */
function openDialog(build) {
  const dialog = $('#dialog');
  return new Promise((resolve) => {
    const form = el('form', { method: 'dialog' });
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      dialog.onclose = null;
      if (dialog.open) dialog.close();
      else dialog.removeAttribute('open');
      dialog.replaceChildren();
      resolve(value);
    };
    build(form, finish);
    dialog.replaceChildren(form);
    dialog.onclose = () => finish(null);
    dialog.addEventListener('cancel', () => finish(null), { once: true });
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    const first = form.querySelector('input, select, textarea, button');
    if (first) first.focus();
  });
}

/** Pergunta de confirmação. Retorna true ou false. */
export async function confirmDialog({ title, message, confirmLabel = 'Confirmar', danger = false }) {
  const result = await openDialog((form, finish) => {
    form.append(
      el('h2', { text: title }),
      message ? el('p', { text: message }) : null,
      el('div', { class: 'dialog-actions' },
        el('button', { type: 'button', class: 'key key--ghost', text: 'Cancelar', onclick: () => finish(false) }),
        el('button', { type: 'submit', class: danger ? 'key key--sos' : 'key key--primary', text: confirmLabel }),
      ),
    );
    form.addEventListener('submit', (event) => { event.preventDefault(); finish(true); });
  });
  return result === true;
}

/**
 * Formulário curto. fields: [{ name, label, value, hint, maxlength, required, options }]
 * Retorna um objeto com os valores ou null se cancelado.
 */
export function formDialog({ title, fields, submitLabel = 'Salvar' }) {
  return openDialog((form, finish) => {
    form.append(el('h2', { text: title }));
    for (const field of fields) {
      let control;
      if (field.options) {
        control = el('select', { class: 'select', name: field.name },
          field.options.map((opt) => el('option', { value: opt.value, text: opt.label, selected: opt.value === field.value })));
      } else {
        control = el('input', {
          class: 'input', name: field.name, type: 'text',
          value: field.value || '', maxLength: field.maxlength || 200, required: !!field.required,
        });
      }
      form.append(el('label', { class: 'field' },
        el('span', { text: field.label }), control,
        field.hint ? el('span', { class: 'hint', text: field.hint }) : null));
    }
    form.append(el('div', { class: 'dialog-actions' },
      el('button', { type: 'button', class: 'key key--ghost', text: 'Cancelar', onclick: () => finish(null) }),
      el('button', { type: 'submit', class: 'key key--primary', text: submitLabel }),
    ));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form).entries());
      for (const key of Object.keys(values)) values[key] = String(values[key]).trim();
      finish(values);
    });
  });
}
