import { nav } from '#lib/content/site.ts';
import type { LayoutServerLoad } from './$types';

/** Все страницы собираются заранее в готовый HTML: демо-копии на GitHub Pages сервер не нужен.
 * Исключения на сервере: страницы со статьями (они из админки) и форма заявки. */
export const prerender = true;
/** На GitHub Pages страница /stati лежит в stati/index.html, иначе она конфликтует с папкой /stati/. */
export const trailingSlash = __DEMO__ ? 'always' : 'never';

export const load: LayoutServerLoad = () => ({ nav });
