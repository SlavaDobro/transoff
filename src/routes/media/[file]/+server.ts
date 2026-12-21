import { error } from '@sveltejs/kit';
import { cmsUrl } from '#lib/server/cms.ts';
import type { RequestHandler } from './$types';

/*
  Фото из медиатеки админки. Админка наружу закрыта, поэтому сайт сам забирает файл из её /uploads
  и отдаёт посетителю. Адреса собирает src/lib/server/media.ts: в них время правки файла (?v=),
  поэтому браузеру можно хранить файл год.
*/

/** Файлы отдаёт только живой сервер: в демо админки нет. */
export const prerender = false;

const WAIT_MS = 5_000;

export const GET: RequestHandler = async ({ params }) => {
	const base = cmsUrl();
	const { file } = params;
	// только файл из корня /uploads: без папок и переходов вверх
	if (!base || /[\\/]|^\.|\.\./.test(file)) error(404, 'Файл не найден');

	// ждём только начала ответа: сам файл медленному посетителю может идти дольше
	const abort = new AbortController();
	const timer = setTimeout(() => abort.abort(), WAIT_MS);
	let res: Response;
	try {
		res = await fetch(`${base}/uploads/${encodeURIComponent(file)}`, { signal: abort.signal });
	} catch {
		error(502, 'Файл временно недоступен');
	} finally {
		clearTimeout(timer);
	}

	const headers = new Headers({ 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' });
	for (const name of ['content-type', 'content-length', 'last-modified']) {
		const value = res.headers.get(name);
		if (value) headers.set(name, value);
	}
	if (!res.ok || !res.body || !headers.get('content-type')?.startsWith('image/')) {
		await res.body?.cancel();
		error(404, 'Файл не найден');
	}
	return new Response(res.body, { headers });
};
