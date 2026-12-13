/* Frases do MUDA Hub. Edite à vontade: o app lê tudo daqui. */

/** Fala rápida: 8 teclas fixas na tela inicial (vocabulário de uso frequente).
    pic e cls seguem as regras de js/data/pictograms.js */
export const QUICK = [
  { pic: '1F44D', emoji: '👍', cls: 'social', label: 'Sim', text: 'Sim.' },
  { pic: '1F44E', emoji: '👎', cls: 'social', label: 'Não', text: 'Não.' },
  { pic: '1F64F', emoji: '🙏', cls: 'social', label: 'Obrigado', text: 'Obrigado!' },
  { pic: '270B', emoji: '✋', cls: 'acao', label: 'Espere', text: 'Por favor, espere um momento.' },
  { pic: '1F501', emoji: '🔁', cls: 'acao', label: 'Repita', text: 'Pode repetir, por favor?' },
  { pic: '1F198', emoji: '🆘', cls: 'urgente', label: 'Ajuda', text: 'Preciso de ajuda!' },
  { pic: '1F6BB', emoji: '🚻', cls: 'lugar', label: 'Banheiro', text: 'Preciso ir ao banheiro.' },
  { pic: '1F4A7', emoji: '💧', cls: 'coisa', label: 'Água', text: 'Preciso de água.' },
];

export const ATTENTION_TEXT = 'Com licença. Preciso de ajuda para me comunicar.';

export const SOS_DEFAULT_MESSAGE =
  'Atenção: utilizo este app para me comunicar. Leia a tela ou fale próximo ao microfone.';

export const CATEGORIES = ['Dia a dia', 'Trabalho e estudo', 'Médico', 'Comércio'];

export const DEFAULT_PHRASES = [
  { text: 'Olá, tudo bem?', category: 'Dia a dia' },
  { text: 'Obrigado!', category: 'Dia a dia' },
  { text: 'Por favor, fale mais devagar.', category: 'Dia a dia' },
  { text: 'Pode escrever para mim?', category: 'Dia a dia' },
  { text: 'Pode repetir, por favor?', category: 'Trabalho e estudo' },
  { text: 'Tenho uma dúvida.', category: 'Trabalho e estudo' },
  { text: 'Pode me enviar isso por escrito?', category: 'Trabalho e estudo' },
  { text: 'Preciso de um médico.', category: 'Médico' },
  { text: 'Estou sentindo dor.', category: 'Médico' },
  { text: 'Tenho alergia a medicamentos.', category: 'Médico' },
  { text: 'Quanto custa?', category: 'Comércio' },
  { text: 'Aceita cartão?', category: 'Comércio' },
  { text: 'Pode me dar a nota fiscal?', category: 'Comércio' },
];
