/* Tradução para Libras com o VLibras (governo federal, código aberto).
   Só é carregado se o usuário ligar a opção: depende de internet e
   de um serviço externo. O avatar ajuda, mas não substitui intérprete. */

import { el } from '../core/dom.js';
import { toast } from '../core/toast.js';

const SCRIPT_URL = 'https://vlibras.gov.br/app/vlibras-plugin.js';
const APP_URL = 'https://vlibras.gov.br/app';
let loaded = false;

export function enableLibras() {
  if (loaded || document.querySelector('[vw]')) return;
  loaded = true;

  // Estrutura exigida pelo widget oficial
  const root = el('div', { vw: '', class: 'enabled' },
    el('div', { 'vw-access-button': '', class: 'active' }),
    el('div', { 'vw-plugin-wrapper': '' }, el('div', { class: 'vw-plugin-top-wrapper' })));
  document.body.append(root);

  const script = el('script', { src: SCRIPT_URL });
  script.addEventListener('load', () => {
    try {
      // eslint-disable-next-line no-new
      new window.VLibras.Widget(APP_URL);
      toast('VLibras ligado. Toque no ícone azul de mãos para traduzir.');
    } catch {
      toast('O VLibras não abriu. Recarregue a página e tente de novo.');
    }
  });
  script.addEventListener('error', () => {
    loaded = false;
    root.remove();
    toast('Não consegui carregar o VLibras. Verifique a internet.');
  });
  document.head.append(script);
}

/** O widget não pode ser removido sem recarregar a página. */
export function disableLibras() {
  if (!loaded && !document.querySelector('[vw]')) return;
  toast('O VLibras sai quando a página for recarregada.', {
    action: { label: 'Recarregar', run: () => location.reload() },
    timeout: 8000,
  });
}
