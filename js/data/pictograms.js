/* Quadro de figuras (CAA). As posições são fixas de propósito:
   a pessoa aprende onde cada figura fica (memória motora).

   pic: código do pictograma em assets/pics/<código>.svg (OpenMoji, CC BY-SA 4.0).
   cls: classe de palavra, que define a cor do cartão (Chave de Fitzgerald
        modificada, padrão em comunicação alternativa):
        social (rosa), acao (verde), desc (azul), coisa (laranja),
        lugar (roxo), pessoa (amarelo), urgente (vermelho).
   type: tipos especiais para montar frases: "dor", "int" (intensidade)
         e "corpo" (parte do corpo). Figuras sem type são frases prontas. */

export const WORD_CLASSES = {
  social: 'Social',
  acao: 'Ação',
  desc: 'Como é',
  coisa: 'Coisa',
  lugar: 'Lugar',
  pessoa: 'Pessoa',
  urgente: 'Urgente',
};

export const BOARD = {
  Necessidades: [
    { id: 'agua', pic: '1F4A7', emoji: '💧', cls: 'coisa', label: 'Água', text: 'Preciso de água.' },
    { id: 'comida', pic: '1F37D', emoji: '🍽️', cls: 'coisa', label: 'Comida', text: 'Quero comer.' },
    { id: 'banheiro', pic: '1F6BB', emoji: '🚻', cls: 'lugar', label: 'Banheiro', text: 'Preciso ir ao banheiro.' },
    { id: 'descansar', pic: '1F634', emoji: '😴', cls: 'acao', label: 'Descansar', text: 'Quero descansar.' },
    { id: 'remedio', pic: '1F48A', emoji: '💊', cls: 'coisa', label: 'Remédio', text: 'Preciso do meu remédio.' },
    { id: 'ajuda', pic: '1F198', emoji: '🆘', cls: 'urgente', label: 'Ajuda', text: 'Preciso de ajuda.' },
  ],
  Sentimentos: [
    { id: 'dor', pic: '1F915', emoji: '🤕', cls: 'urgente', label: 'Dor', text: '', type: 'dor' },
    { id: 'forte', pic: '1F4A5', emoji: '💥', cls: 'desc', label: 'Forte', text: 'forte', type: 'int' },
    { id: 'leve', pic: '1FAB6', emoji: '🪶', cls: 'desc', label: 'Leve', text: 'leve', type: 'int' },
    { id: 'feliz', pic: '1F600', emoji: '😀', cls: 'desc', label: 'Feliz', text: 'Estou feliz.' },
    { id: 'triste', pic: '1F622', emoji: '😢', cls: 'desc', label: 'Triste', text: 'Estou triste.' },
    { id: 'medo', pic: '1F628', emoji: '😨', cls: 'desc', label: 'Medo', text: 'Estou com medo.' },
    { id: 'bravo', pic: '1F620', emoji: '😠', cls: 'desc', label: 'Irritado', text: 'Estou irritado.' },
    { id: 'enjoo', pic: '1F922', emoji: '🤢', cls: 'desc', label: 'Enjoo', text: 'Estou enjoado.' },
  ],
  Corpo: [
    { id: 'cabeca', pic: 'E31D', emoji: '🤕', cls: 'coisa', label: 'Cabeça', text: 'na cabeça', type: 'corpo' },
    { id: 'garganta', pic: '1F5E3', emoji: '🗣️', cls: 'coisa', label: 'Garganta', text: 'na garganta', type: 'corpo' },
    { id: 'peito', pic: '1FAC0', emoji: '🫀', cls: 'coisa', label: 'Peito', text: 'no peito', type: 'corpo' },
    { id: 'barriga', pic: 'E313', emoji: '🤢', cls: 'coisa', label: 'Barriga', text: 'na barriga', type: 'corpo' },
    { id: 'braco', pic: '1F4AA', emoji: '💪', cls: 'coisa', label: 'Braço', text: 'no braço', type: 'corpo' },
    { id: 'perna', pic: '1F9B5', emoji: '🦵', cls: 'coisa', label: 'Perna', text: 'na perna', type: 'corpo' },
    { id: 'costas', pic: 'E321', emoji: '🦴', cls: 'coisa', label: 'Costas', text: 'nas costas', type: 'corpo' },
    { id: 'ouvido', pic: 'E31E', emoji: '👂', cls: 'coisa', label: 'Ouvido', text: 'no ouvido', type: 'corpo' },
  ],
  Ações: [
    { id: 'sim', pic: '1F44D', emoji: '👍', cls: 'social', label: 'Sim', text: 'Sim.' },
    { id: 'nao', pic: '1F44E', emoji: '👎', cls: 'social', label: 'Não', text: 'Não.' },
    { id: 'falar', pic: '1F64B', emoji: '🙋', cls: 'acao', label: 'Falar', text: 'Quero falar com você.' },
    { id: 'sair', pic: '1F6AA', emoji: '🚪', cls: 'acao', label: 'Sair', text: 'Quero sair daqui.' },
    { id: 'ligar', pic: '1F4DE', emoji: '📞', cls: 'acao', label: 'Ligar', text: 'Quero ligar para alguém.' },
    { id: 'esperar', pic: '270B', emoji: '✋', cls: 'acao', label: 'Esperar', text: 'Por favor, espere um momento.' },
    { id: 'repetir', pic: '1F501', emoji: '🔁', cls: 'acao', label: 'Repetir', text: 'Pode repetir, por favor?' },
    { id: 'devagar', pic: '1F422', emoji: '🐢', cls: 'desc', label: 'Devagar', text: 'Fale mais devagar, por favor.' },
  ],
  Lugares: [
    { id: 'casa', pic: '1F3E0', emoji: '🏠', cls: 'lugar', label: 'Casa', text: 'Quero ir para casa.' },
    { id: 'hospital', pic: '1F3E5', emoji: '🏥', cls: 'lugar', label: 'Hospital', text: 'Preciso ir ao hospital.' },
    { id: 'farmacia', pic: '2695', emoji: '⚕️', cls: 'lugar', label: 'Farmácia', text: 'Preciso ir à farmácia.' },
    { id: 'mercado', pic: '1F6D2', emoji: '🛒', cls: 'lugar', label: 'Mercado', text: 'Quero ir ao mercado.' },
    { id: 'onibus', pic: '1F68F', emoji: '🚏', cls: 'lugar', label: 'Ônibus', text: 'Onde fica o ponto de ônibus?' },
    { id: 'banco', pic: '1F3E6', emoji: '🏦', cls: 'lugar', label: 'Banco', text: 'Preciso ir ao banco.' },
    { id: 'escola', pic: '1F3EB', emoji: '🏫', cls: 'lugar', label: 'Escola', text: 'Quero ir para a escola.' },
    { id: 'onde-banheiro', pic: '1F6BB', emoji: '🚻', cls: 'lugar', label: 'Banheiro?', text: 'Onde fica o banheiro?' },
  ],
};

export const CUSTOM_CATEGORY = 'Minhas';

/** Caminho do pictograma (ou null para figuras próprias, que usam emoji). */
export const picUrl = (item) => (item && item.pic ? `assets/pics/${item.pic}.svg` : null);

const endWithPunctuation = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Junta itens em português: "a", "a e b", "a, b e c". */
function joinPt(list) {
  if (list.length <= 1) return list.join('');
  return `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`;
}

/**
 * Monta a frase a partir das figuras escolhidas.
 * Exemplo: Dor + Cabeça + Forte -> "Estou sentindo uma dor forte na cabeça."
 */
export function buildSentence(items) {
  const hasPain = items.some((i) => i.type === 'dor');
  const parts = [...new Set(items.filter((i) => i.type === 'corpo').map((i) => i.text))];
  const intensities = items.filter((i) => i.type === 'int');
  const intensity = intensities.length ? intensities[intensities.length - 1].text : '';
  const sentences = [];

  if (hasPain || parts.length) {
    let s = 'Estou sentindo uma dor';
    if (intensity) s += ` ${intensity}`;
    if (parts.length) s += ` ${joinPt(parts)}`;
    sentences.push(`${s}.`);
  } else if (intensity) {
    sentences.push(`${capitalize(intensity)}.`);
  }

  for (const item of items) {
    if (!item.type && item.text) sentences.push(endWithPunctuation(item.text));
  }
  return sentences.join(' ');
}
