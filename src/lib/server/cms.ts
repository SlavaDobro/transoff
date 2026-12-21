/**
 * Чтение данных из админки Strapi.
 * Адрес админки в CMS_URL (в Docker http://cms:1337). Без него (демо на GitHub Pages, разработка)
 * всё берётся из файлов в src/lib/content.
 * Ответ держится минуту. Если админка не ответила, отдаётся последняя полученная копия
 * и следующая попытка через минуту. До первого ответа (сайт запустился раньше админки, она
 * поднимается около минуты) отдаются данные из файлов и попытка повторяется каждые 5 секунд.
 */

import type { DivisionId } from '#lib/content/types.ts';

/** Направления в админке называются по-русски, на сайте у них id. */
export const DIVISION_IDS: Record<string, DivisionId> = { Межгород: 'mezhgorod', Негабарит: 'negabarit', Город: 'gorod' };

const TTL_MS = 60_000;
const TIMEOUT_MS = 3_000;
const RETRY_FIRST_MS = 5_000;

type Entry = { at: number; value: unknown; pending?: Promise<unknown>; retryAt?: number };
const cache = new Map<string, Entry>();

export function cmsUrl(): string | undefined {
	return process.env.CMS_URL?.replace(/\/+$/, '') || undefined;
}

/** Данные раздела: load ходит в админку, fallback из файлов сайта. */
export async function cached<T>(key: string, load: (base: string) => Promise<T>, fallback: T): Promise<T> {
	const base = cmsUrl();
	if (!base) return fallback;
	const entry = cache.get(key);
	if (entry && entry.at > 0 && Date.now() - entry.at < TTL_MS) return entry.value as T;
	if (entry?.retryAt && Date.now() < entry.retryAt) return entry.value as T;
	// несколько запросов одновременно ждут одну загрузку, а не идут в админку каждый сам
	if (entry?.pending) return entry.pending as Promise<T>;
	const pending = load(base)
		.then((value) => {
			cache.set(key, { at: Date.now(), value });
			return value;
		})
		.catch((err) => {
			const old = cache.get(key);
			const hasCopy = old !== undefined && old.at > 0;
			// пока админка запускается, в журнал пишется только первая неудачная попытка, а не каждая через 5 секунд
			if (hasCopy || !old?.retryAt)
				console.error(`[cms] ${key} не загрузились (${err}), показываю ${hasCopy ? 'прошлую копию' : 'данные из файлов'}`);
			const value = hasCopy ? old.value : fallback;
			// at = 0 значит «из админки ещё ничего не получено»
			cache.set(key, { at: hasCopy ? Date.now() : 0, value, retryAt: hasCopy ? undefined : Date.now() + RETRY_FIRST_MS });
			return value as T;
		});
	cache.set(key, { at: entry?.at ?? 0, value: entry?.value ?? fallback, pending, retryAt: entry?.retryAt });
	return pending;
}

/** Текст из админки, а если поле там пустое, текст из файлов сайта: новое поле пусто, пока его не заполнил перенос. */
export const filled = (v: string | null | undefined, fallback: string) => v?.trim() || fallback;

/** Текст, набранный в админке без HTML, разбивается на абзацы по пустым строкам. */
export function textToHtml(body: string): string {
	const text = body.trim();
	if (text.startsWith('<')) return text;
	const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	return text
		.split(/\n\s*\n/)
		.map((p) => `<p>${escape(p.trim()).replace(/\n/g, '<br>')}</p>`)
		.join('');
}

/** GET к REST API Strapi, путь вида /api/articles?..., ответ JSON. */
export async function cmsGet<T>(base: string, pathAndQuery: string): Promise<T> {
	const res = await fetch(base + pathAndQuery, { signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!res.ok) throw new Error(`HTTP ${res.status} ${pathAndQuery.split('?')[0]}`);
	return (await res.json()) as T;
}
