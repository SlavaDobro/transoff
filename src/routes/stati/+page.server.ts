import { getArticles } from '#lib/server/articles.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	articles: (await getArticles()).map(({ slug, title, category, lead, date, dateLabel }) => ({
		slug,
		title,
		category,
		lead,
		date,
		dateLabel
	}))
});
