import { getArticles } from '#lib/server/articles.ts';
import { getAbout, getHome, type About } from '#lib/server/pages.ts';
import type { PageServerLoad } from './$types';

/** Закреплённые статьи. Статью, которой нет (удалили или сменили адрес в админке), пропускаем и пишем в лог. */
async function pinned(list: About['about']['articles']['pinned']) {
	const articles = await getArticles();
	return list.flatMap((pin) => {
		const article = articles.find((a) => a.slug === pin.slug);
		if (!article) {
			console.error(`[o-kompanii] закреплённой статьи «${pin.slug}» нет: обновите «Закреплённые статьи» в админке или about.articles в company.ts`);
			return [];
		}
		const { title, category, lead, date, dateLabel } = article;
		return [{ ...pin, title, category, lead, date, dateLabel }];
	});
}

export const load: PageServerLoad = async () => {
	const [{ about, reviews }, { stats }] = await Promise.all([getAbout(), getHome()]);
	return { about, pinned: await pinned(about.articles.pinned), stats, reviews };
};
