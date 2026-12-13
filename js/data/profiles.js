/* Perfis do Modo Camaleão e pontuação de cada ferramenta.
   A tela inicial ordena as ferramentas pela soma dos pontos dos
   perfis escolhidos; 3 pontos ou mais ganham a marca "Sugerido para o seu perfil". */

export const PROFILES = [
  { id: 'surdo', label: 'Sou surdo e uso Libras' },
  { id: 'ouvir', label: 'Não ouço bem' },
  { id: 'falar', label: 'Não falo ou falo com dificuldade' },
  { id: 'neuro', label: 'Tenho afasia ou sou neurodivergente' },
  { id: 'motor', label: 'Tenho mobilidade reduzida' },
  { id: 'visao', label: 'Tenho baixa visão' },
];

export const MODULES = [
  {
    id: 'falar',
    title: 'Falar e ouvir',
    description: 'Escreva e o celular fala. A fala da outra pessoa vira legenda.',
    icon: 'chat',
    color: 'var(--talk)',
    score: { falar: 3, ouvir: 3, surdo: 3, neuro: 1, motor: 1, visao: 2 },
  },
  {
    id: 'figuras',
    title: 'Quadro de figuras',
    description: 'Monte frases tocando em figuras. Funciona com um botão só.',
    icon: 'grid',
    color: 'var(--board)',
    score: { falar: 2, neuro: 3, motor: 3, surdo: 1, visao: 2 },
  },
  {
    id: 'radar',
    title: 'Radar sonoro',
    description: 'Avisa batidas, alarmes e quando dizem seu nome, com cor e vibração.',
    icon: 'radar',
    color: 'var(--radar)',
    score: { ouvir: 4, surdo: 4 },
  },
];

export const RECOMMENDED_MIN = 3;

/** Ferramentas ordenadas pela pontuação dos perfis escolhidos (empate: ordem original). */
export function rankModules(selected) {
  return MODULES
    .map((module, index) => ({
      ...module,
      index,
      points: selected.reduce((sum, profile) => sum + (module.score[profile] || 0), 0),
    }))
    .sort((a, b) => b.points - a.points || a.index - b.index);
}

/** Ajustes sugeridos por perfil (aplicados só na primeira escolha). */
export function profileDefaults(selected) {
  const lowVision = selected.includes('visao');
  return {
    enlarged: selected.includes('motor') || lowVision,
    calm: selected.includes('neuro'),
    contrast: lowVision,
    ...(lowVision ? { fontSize: 24 } : {}),
  };
}
