/** Подпапка сайта: пустая строка на своём домене, '/transoff' на GitHub Pages. */
export const base = __BASE__;

/**
 * Внутренняя ссылка с учётом подпапки. Внешние ссылки, tel:, mailto: и якоря не меняются.
 * В демо-копии страницы лежат в папках (stati/index.html), поэтому к адресу страницы добавляется «/».
 */
export const url = (href: string) => {
	if (!href.startsWith('/') || href.startsWith('//')) return href;
	if (!__DEMO__) return base + href;
	const [, path, rest] = href.match(/^([^?#]*)(.*)$/)!;
	const isFile = /\.[a-z0-9]+$/i.test(path);
	return base + (isFile || path.endsWith('/') ? path : path + '/') + rest;
};

/** Путь страницы без подпапки и без «/» в конце, чтобы сравнивать его с адресами из контента. */
export const route = (pathname: string) => {
	const path = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
	return path.replace(/\/$/, '') || '/';
};
