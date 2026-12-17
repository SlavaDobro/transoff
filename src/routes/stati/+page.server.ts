import { getArticles } from '#lib/server/articles.ts';
import type { PageServerLoad } from './$types';

/** Статьи берутся из админки, поэтому на сервере страница собирается при запросе. Демо на Pages по-прежнему готовым HTML. */
export const prerender = __DEMO__;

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
