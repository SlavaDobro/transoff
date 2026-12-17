import { getNav } from '#lib/server/contacts.ts';
import type { LayoutServerLoad } from './$types';

/**
 * Демо на GitHub Pages собирается заранее в готовый HTML: серверу там нечего делать.
 * На сервере страницы собираются при запросе: контакты, статьи и вакансии берутся из админки.
 */
export const prerender = __DEMO__;
/** На GitHub Pages страница /stati лежит в stati/index.html, иначе она конфликтует с папкой /stati/. */
export const trailingSlash = __DEMO__ ? 'always' : 'never';

export const load: LayoutServerLoad = async () => ({ nav: await getNav() });
