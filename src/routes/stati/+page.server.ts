import { getArticles } from '#lib/server/articles.ts';
import { getArticlesPage } from '#lib/server/pages.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	page: await getArticlesPage(),
	articles: (await getArticles()).map(({ slug, title, category, lead, date, dateLabel }) => ({
		slug,
		title,
		category,
		lead,
		date,
		dateLabel
	}))
});
