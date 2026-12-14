import { articleBySlug, company } from '#lib/content/site.ts';
import type { PageServerLoad } from './$types';

/** Закреплённые статьи. Если статью переименовали или удалили, сборка падает, а не показывает пустую карточку. */
const pinned = company.about.articles.pinned.map((pin) => {
	const article = articleBySlug(pin.slug);
	if (!article) throw new Error(`Закреплённой статьи «${pin.slug}» нет в articles.json: обновите about.articles в company.ts`);
	const { title, category, lead, date, dateLabel } = article;
	return { ...pin, title, category, lead, date, dateLabel };
});

export const load: PageServerLoad = () => ({
	about: company.about,
	pinned,
	stats: company.stats,
	reviews: company.reviews
});
