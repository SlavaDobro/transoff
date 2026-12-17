/**
 * Чтение данных из админки Strapi.
 * Адрес админки в CMS_URL (в Docker http://cms:1337). Без него (демо на GitHub Pages, разработка)
 * всё берётся из файлов в src/lib/content.
 * Ответ держится минуту. Если админка не ответила, отдаётся последняя полученная копия,
 * а до первого ответа данные из файлов; следующая попытка не раньше чем через минуту.
 */

import type { DivisionId } from '#lib/content/types.ts';

/** Направления в админке называются по-русски, на сайте у них id. */
export const DIVISION_IDS: Record<string, DivisionId> = { Межгород: 'mezhgorod', Негабарит: 'negabarit', Город: 'gorod' };

const TTL_MS = 60_000;
const TIMEOUT_MS = 3_000;

type Entry = { at: number; value: unknown; pending?: Promise<unknown> };
const cache = new Map<string, Entry>();

export function cmsUrl(): string | undefined {
	return process.env.CMS_URL?.replace(/\/+$/, '') || undefined;
}

/** Данные раздела: load ходит в админку, fallback из файлов сайта. */
export async function cached<T>(key: string, load: (base: string) => Promise<T>, fallback: T): Promise<T> {
	const base = cmsUrl();
	if (!base) return fallback;
	const entry = cache.get(key);
	if (entry && Date.now() - entry.at < TTL_MS) return entry.value as T;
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
			console.error(`[cms] ${key} не загрузились (${err}), показываю ${hasCopy ? 'прошлую копию' : 'данные из файлов'}`);
			const value = hasCopy ? old.value : fallback;
			cache.set(key, { at: Date.now(), value });
			return value as T;
		});
	cache.set(key, { at: entry?.at ?? 0, value: entry?.value ?? fallback, pending });
	return pending;
}

/** GET к REST API Strapi, путь вида /api/articles?..., ответ JSON. */
export async function cmsGet<T>(base: string, pathAndQuery: string): Promise<T> {
	const res = await fetch(base + pathAndQuery, { signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!res.ok) throw new Error(`HTTP ${res.status} ${pathAndQuery.split('?')[0]}`);
	return (await res.json()) as T;
}
