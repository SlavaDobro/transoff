import { getArticles } from '#lib/server/articles.ts';
import { getDivision, getHome } from '#lib/server/pages.ts';
import { DIVISION_BLOCKS } from '#lib/content/division-blocks.ts';
import type { Section } from '#lib/content/types.ts';
import type { PageServerLoad } from './$types';

/** Блок страницы Межгорода по имени поля в админке (division-blocks.ts). */
function block<T extends Section['type']>(sections: Section[], name: string, type: T) {
	const section = sections[DIVISION_BLOCKS.mezhgorod.indexOf(name)];
	if (section?.type !== type) throw new Error(`Межгород: блок ${name} не ${type}`);
	return section as Extract<Section, { type: T }>;
}

export const load: PageServerLoad = async () => {
	const [{ stats, advantages, home, clients }, mezhgorod, articles] = await Promise.all([getHome(), getDivision('mezhgorod'), getArticles()]);
	return {
		home,
		stats,
		advantages,
		clients,
		steps: block(mezhgorod.sections, 'start', 'steps').items,
		perks: block(mezhgorod.sections, 'perks', 'list').items,
		articles: articles.slice(0, 3).map(({ slug, title, category, dateLabel, date, lead }) => ({
			slug,
			title,
			category,
			dateLabel,
			date,
			lead
		}))
	};
};
