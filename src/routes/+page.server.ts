import { articles, company, divisionById } from '#lib/content/site.ts';
import type { Section } from '#lib/content/types.ts';
import type { PageServerLoad } from './$types';

const pick = <T extends Section['type']>(title: string, type: T) =>
	divisionById.mezhgorod.sections.find((s) => s.type === type && s.title === title) as
		| Extract<Section, { type: T }>
		| undefined;

export const load: PageServerLoad = () => ({
	stats: company.stats,
	reviews: company.reviews,
	steps: pick('Как начинаем работу', 'steps')?.items ?? [],
	perks: pick('Что получает клиент', 'list')?.items ?? [],
	articles: articles.slice(0, 3).map(({ slug, title, category, dateLabel, date, lead }) => ({
		slug,
		title,
		category,
		dateLabel,
		date,
		lead
	}))
});
