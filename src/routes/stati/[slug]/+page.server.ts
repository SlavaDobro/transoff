import { error } from '@sveltejs/kit';
import { articleBySlug } from '#lib/content/site.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const article = articleBySlug(params.slug);
	if (!article) error(404, 'Статья не найдена');
	return {
		article,
		related: article.related
			.map((slug) => articleBySlug(slug))
			.filter((a) => !!a)
			.map((a) => ({ slug: a.slug, title: a.title, category: a.category }))
	};
};
