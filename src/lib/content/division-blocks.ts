import type { DivisionId } from './types';

/**
 * Блоки страниц направлений в админке Strapi: поле записи «Направление: …» → раздел из divisions.ts
 * по порядку. Вёрстка каждого направления (MezhgorodPage, NegabaritPage, GorodPage) берёт разделы
 * по этим же номерам, поэтому порядок здесь и в divisions.ts менять только вместе.
 */
export const DIVISION_BLOCKS: Record<DivisionId, string[]> = {
	mezhgorod: ['choose', 'start', 'perks', 'cost', 'terms', 'geo'],
	negabarit: ['intro', 'cargo', 'notOversize', 'steps', 'price', 'industries', 'remote', 'multimodal', 'service', 'space'],
	gorod: ['geo', 'fleet', 'windows', 'moscow', 'brief']
};
