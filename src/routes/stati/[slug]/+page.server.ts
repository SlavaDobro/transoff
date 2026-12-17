import { error } from '@sveltejs/kit';
import { getArticles } from '#lib/server/articles.ts';
import type { PageServerLoad } from './$types';

/** Статьи берутся из админки, поэтому на сервере страница собирается при запросе. Демо на Pages по-прежнему готовым HTML. */
export const prerender = __DEMO__;

export const load: PageServerLoad = async ({ params }) => {
	const articles = await getArticles();
	const bySlug = (slug: string) => articles.find((a) => a.slug === slug);
	const article = bySlug(params.slug);
	if (!article) error(404, 'Статья не найдена');
	return {
		article,
		related: article.related
			.map(bySlug)
			.filter((a) => !!a)
			.map((a) => ({ slug: a.slug, title: a.title, category: a.category }))
	};
};
