import { SITE_URL, companyNav, divisions } from '#lib/content/site.ts';
import { getArticles } from '#lib/server/articles.ts';
import { getServices } from '#lib/server/services.ts';
import type { RequestHandler } from './$types';

/** Обработчики +server.ts не наследуют prerender от layout: в демо карта сайта собирается файлом, на сервере при запросе. */
export const prerender = __DEMO__;

export const GET: RequestHandler = async () => {
	const [articles, services] = await Promise.all([getArticles(), getServices()]);
	const urls = [
		{ loc: '/', priority: '1.0' },
		...divisions.map((d) => ({ loc: '/' + d.path, priority: '0.9' })),
		...services.map((s) => ({ loc: '/' + s.path, priority: '0.8' })),
		...companyNav.map((l) => ({ loc: l.href, priority: '0.5' })),
		...articles.map((a) => ({ loc: '/stati/' + a.slug, priority: '0.6', lastmod: a.date }))
	];
	const body =
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
		urls
			.map(
				(u) =>
					`  <url><loc>${SITE_URL}${u.loc === '/' ? '/' : u.loc}</loc>` +
					('lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : '') +
					`<priority>${u.priority}</priority></url>`
			)
			.join('\n') +
		`\n</urlset>\n`;
	return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
