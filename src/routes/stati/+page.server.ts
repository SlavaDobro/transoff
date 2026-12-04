import { articles } from '#lib/content/site.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	articles: articles.map(({ slug, title, category, lead, date, dateLabel }) => ({
		slug,
		title,
		category,
		lead,
		date,
		dateLabel
	}))
});
