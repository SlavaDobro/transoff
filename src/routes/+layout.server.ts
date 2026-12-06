import { nav } from '#lib/content/site.ts';
import type { LayoutServerLoad } from './$types';

/** Все страницы собираются заранее в готовый HTML: контент статичный, а демо-копии на GitHub Pages сервер не нужен. */
export const prerender = true;
/** На GitHub Pages страница /stati лежит в stati/index.html, иначе она конфликтует с папкой /stati/. */
export const trailingSlash = __DEMO__ ? 'always' : 'never';

export const load: LayoutServerLoad = () => ({ nav });
