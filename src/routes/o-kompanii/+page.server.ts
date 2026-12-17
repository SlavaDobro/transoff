import { company } from '#lib/content/site.ts';
import { getArticles } from '#lib/server/articles.ts';
import type { PageServerLoad } from './$types';

/** Статьи берутся из админки, поэтому на сервере страница собирается при запросе. Демо на Pages по-прежнему готовым HTML. */
export const prerender = __DEMO__;

/** Закреплённые статьи. Статью, которой нет (удалили или сменили адрес в админке), пропускаем и пишем в лог. */
async function pinned() {
	const articles = await getArticles();
	return company.about.articles.pinned.flatMap((pin) => {
		const article = articles.find((a) => a.slug === pin.slug);
		if (!article) {
			console.error(`[o-kompanii] закреплённой статьи «${pin.slug}» нет: обновите about.articles в company.ts`);
			return [];
		}
		const { title, category, lead, date, dateLabel } = article;
		return [{ ...pin, title, category, lead, date, dateLabel }];
	});
}

export const load: PageServerLoad = async () => ({
	about: company.about,
	pinned: await pinned(),
	stats: company.stats,
	reviews: company.reviews
});
