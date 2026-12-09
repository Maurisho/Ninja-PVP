import { ElementType, SealDef, SealId, TechniqueDef } from './types';

export const ELEMENT_COLORS: Record<ElementType, string> = {
  fuego: '#f97316',
  agua: '#38bdf8',
  tierra: '#d97706',
  aire: '#67e8f9',
};

export const ELEMENT_LABELS: Record<ElementType, string> = {
  fuego: 'Fuego',
  agua: 'Agua',
  tierra: 'Tierra',
  aire: 'Aire',
};

export const SEALS: Record<SealId, SealDef> = {
  1: { id: 1, name: 'Tigre', glyph: '虎', color: '#fb923c' },
  2: { id: 2, name: 'Serpiente', glyph: '蛇', color: '#34d399' },
  3: { id: 3, name: 'Dragón', glyph: '龍', color: '#38bdf8' },
  4: { id: 4, name: 'Ave', glyph: '鳥', color: '#a5f3fc' },
  5: { id: 5, name: 'Toro', glyph: '牛', color: '#f59e0b' },
  6: { id: 6, name: 'Mono', glyph: '猿', color: '#c084fc' },
};

export const SEAL_LIST: SealDef[] = [
  SEALS[1],
  SEALS[2],
  SEALS[3],
  SEALS[4],
  SEALS[5],
  SEALS[6],
];

export const TECHNIQUES: TechniqueDef[] = [
  // 2-seal Basic Techniques
  {
    id: 'bola_ignea',
    name: 'Bola Ígnea',
    element: 'fuego',
    tier: 'basica',
    seals: [1, 3],
    spiritCost: 18,
    damage: 22,
    description: 'Lanza un proyectil ardiente de gran velocidad que explota al impactar.',
    color: ELEMENT_COLORS.fuego,
  },
  {
    id: 'onda_cortante',
    name: 'Onda Cortante',
    element: 'agua',
    tier: 'basica',
    seals: [3, 2],
    spiritCost: 20,
    damage: 18,
    description: 'Libera una oleada creciente de agua a media distancia con fuerte empuje.',
    color: ELEMENT_COLORS.agua,
  },
  {
    id: 'muro_petreo',
    name: 'Muro Pétreo',
    element: 'tierra',
    tier: 'basica',
    seals: [5, 6],
    spiritCost: 22,
    damage: 0,
    description: 'Alza un muro de piedra temporal frente a ti y otorga un escudo protector de 2 s.',
    color: ELEMENT_COLORS.tierra,
  },
  {
    id: 'rafaga_veloz',
    name: 'Ráfaga Veloz',
    element: 'aire',
    tier: 'basica',
    seals: [4, 1],
    spiritCost: 16,
    damage: 14,
    description: 'Impulso aéreo fulminante que repele enemigos cercanos y te permite esquivar.',
    color: ELEMENT_COLORS.aire,
  },

  // 4-seal Ultimate Techniques
  {
    id: 'tormenta_fuego',
    name: 'Tormenta de Fuego',
    element: 'fuego',
    tier: 'definitiva',
    seals: [1, 3, 1, 4],
    spiritCost: 52,
    damage: 44,
    description: 'Invoca un pilar infernal y lluvia de brasas en el objetivo causando daño masivo.',
    color: '#ef4444',
  },
  {
    id: 'prision_acuatica',
    name: 'Prisión Acuática',
    element: 'agua',
    tier: 'definitiva',
    seals: [3, 2, 3, 6],
    spiritCost: 48,
    damage: 36,
    description: 'Encierra al rival en un vórtice de agua a presión que lo ralentiza gravemente.',
    color: '#0ea5e9',
  },
  {
    id: 'terremoto_ruinas',
    name: 'Terremoto de Ruinas',
    element: 'tierra',
    tier: 'definitiva',
    seals: [5, 6, 5, 2],
    spiritCost: 50,
    damage: 42,
    description: 'Desata una onda sísmica con agujas de piedra que derriba a cualquier rival en alcance.',
    color: '#ca8a04',
  },
  {
    id: 'tifon_cortante',
    name: 'Tifón Cortante',
    element: 'aire',
    tier: 'definitiva',
    seals: [4, 1, 4, 3],
    spiritCost: 48,
    damage: 40,
    description: 'Desencadena un ciclón espiral que atraviesa la arena con empuje arrollador.',
    color: '#22d3ee',
  },
];

export function findExactTechnique(queue: SealId[]): TechniqueDef | null {
  if (queue.length !== 2 && queue.length !== 4) return null;
  for (const tech of TECHNIQUES) {
    if (tech.seals.length === queue.length && tech.seals.every((s, i) => s === queue[i])) {
      return tech;
    }
  }
  return null;
}

export function findPrefixTechniques(queue: SealId[]): TechniqueDef[] {
  if (queue.length === 0) return [];
  return TECHNIQUES.filter(
    (t) => t.seals.length >= queue.length && queue.every((s, i) => t.seals[i] === s)
  );
}

export function formatSealCombo(seals: SealId[]): string {
  return seals.map((s) => `${s}:${SEALS[s].name}`).join(' → ');
}
