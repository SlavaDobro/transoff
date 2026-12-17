import { articles as bundled, type ArticleEntry } from '#lib/content/site.ts';

/**
 * Статьи для страниц сайта.
 * На сервере с админкой (в .env задан CMS_URL, например http://cms:1337) берутся из Strapi:
 * опубликованные статьи, не старше минуты. Если админка не ответила, сайт показывает последнюю
 * полученную копию, а до первого ответа статьи из articles.json. Без CMS_URL (демо на GitHub Pages,
 * разработка) всегда articles.json.
 */

const TTL_MS = 60_000;
const TIMEOUT_MS = 3_000;

type CmsArticle = {
	slug: string;
	title: string;
	category: string;
	date: string;
	lead: string;
	description: string;
	body: string;
	related?: { slug: string }[];
};

let cache: { at: number; list: ArticleEntry[] } | null = null;
let pending: Promise<ArticleEntry[]> | null = null;

export async function getArticles(): Promise<ArticleEntry[]> {
	const base = process.env.CMS_URL?.replace(/\/+$/, '');
	if (!base) return bundled;
	if (cache && Date.now() - cache.at < TTL_MS) return cache.list;
	// несколько запросов одновременно ждут одну загрузку, а не идут в админку каждый сам
	pending ??= fetchAll(base)
		.then((list) => {
			cache = { at: Date.now(), list };
			return list;
		})
		.catch((err) => {
			console.error(`[cms] статьи не загрузились (${err}), показываю ${cache ? 'прошлую копию' : 'articles.json'}`);
			// следующая попытка через минуту, чтобы страницы не ждали недоступную админку на каждом запросе
			cache = { at: Date.now(), list: cache?.list ?? bundled };
			return cache.list;
		})
		.finally(() => {
			pending = null;
		});
	return pending;
}

export async function getArticle(slug: string): Promise<ArticleEntry | undefined> {
	return (await getArticles()).find((a) => a.slug === slug);
}

async function fetchAll(base: string): Promise<ArticleEntry[]> {
	const list: ArticleEntry[] = [];
	for (let page = 1; ; page++) {
		const query = new URLSearchParams({
			'sort[0]': 'date:desc',
			'sort[1]': 'createdAt:asc',
			'pagination[page]': String(page),
			'pagination[pageSize]': '100',
			'populate[related][fields][0]': 'slug'
		});
		const res = await fetch(`${base}/api/articles?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const json = (await res.json()) as { data: CmsArticle[]; meta: { pagination: { pageCount: number } } };
		list.push(...json.data.map(toEntry));
		if (page >= json.meta.pagination.pageCount) return list;
	}
}

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function toEntry(a: CmsArticle): ArticleEntry {
	const { html, toc } = withToc(textToHtml(a.body ?? ''));
	return {
		slug: a.slug,
		title: a.title,
		category: a.category,
		lead: a.lead,
		date: a.date,
		dateLabel: dateFormat.format(new Date(a.date + 'T00:00:00Z')).replace(/\s*г\.$/, ''),
		description: a.description,
		toc,
		related: (a.related ?? []).map((r) => r.slug),
		html
	};
}

/** Текст, набранный в админке без HTML, разбивается на абзацы по пустым строкам. */
function textToHtml(body: string): string {
	const text = body.trim();
	if (text.startsWith('<')) return text;
	const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	return text
		.split(/\n\s*\n/)
		.map((p) => `<p>${escape(p.trim()).replace(/\n/g, '<br>')}</p>`)
		.join('');
}

/** Оглавление из подзаголовков h2. Подзаголовку без id даётся section-N, чтобы на него вела ссылка. */
function withToc(source: string): { html: string; toc: ArticleEntry['toc'] } {
	const toc: ArticleEntry['toc'] = [];
	const used = new Set<string>();
	const html = source.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (_, attrs: string = '', inner: string) => {
		let id = /\sid="([^"]+)"/i.exec(attrs)?.[1];
		if (!id) {
			let n = toc.length + 1;
			while (used.has(`section-${n}`)) n++;
			id = `section-${n}`;
			attrs = ` id="${id}"` + attrs;
		}
		used.add(id);
		toc.push({ id, title: decode(inner.replace(/<[^>]+>/g, '')).trim() });
		return `<h2${attrs}>${inner}</h2>`;
	});
	return { html, toc };
}

function decode(s: string): string {
	return s
		.replace(/&nbsp;/g, '\u00a0')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');
}
