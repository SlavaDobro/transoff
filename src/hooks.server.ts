import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { redirects } from '#lib/content/site.ts';

/** Старые адреса трёх сайтов ведут на новые страницы, чтобы не потерять ссылки и позиции в поиске. */
export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname.replace(/\/$/, '').replace(/\.html$/, '') || '/';
	const target = redirects[path];
	if (target) redirect(301, target + event.url.search);
	return resolve(event);
};
