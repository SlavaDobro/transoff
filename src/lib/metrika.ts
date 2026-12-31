/*
  Яндекс Метрика. Счётчик работает только на transoff.ru и его поддоменах: демо на GitHub Pages,
  разработка и заход по IP в статистику не попадают.
  Первый просмотр Метрика отправляет сама при запуске. Дальше страницы переключаются без перезагрузки,
  и просмотр после каждого перехода отправляется отсюда. Параметр defer из справки Яндекса не помогает:
  проверено 31.12.2026, первый просмотр с ним всё равно уходит, и вместе с нашим считался дважды.
  Поля с данными человека закрыты от записи Вебвизора классами ym-disable-keys и ym-hide-content:
  новое такое поле помечай так же.
*/
export const METRIKA_ID = 110165123;

type Ym = { (...args: unknown[]): void; a?: IArguments[]; l?: number };
declare global {
	interface Window {
		ym?: Ym;
	}
}

let last = '';

function start() {
	// до загрузки tag.js команды копятся в очереди, ровно в том виде, какой ждёт код Яндекса
	const queue: Ym = function () {
		(queue.a ??= []).push(arguments);
	};
	queue.l = Date.now();
	window.ym = queue;
	const script = document.createElement('script');
	script.async = true;
	script.src = `https://mc.yandex.ru/metrika/tag.js?id=${METRIKA_ID}`;
	document.head.append(script);
	window.ym(METRIKA_ID, 'init', {
		ssr: true,
		webvisor: true,
		clickmap: true,
		ecommerce: 'dataLayer',
		accurateTrackBounce: true,
		trackLinks: true
	});
}

/** Вызывается после входа на сайт (запускает счётчик) и после каждого перехода (отправляет просмотр). */
export function trackPage() {
	if (__DEMO__ || !/(^|\.)transoff\.ru$/.test(location.hostname)) return;
	const url = location.origin + location.pathname + location.search;
	// переход к якорю на той же странице просмотром не считаем
	if (url === last) return;
	if (!window.ym) start();
	else window.ym(METRIKA_ID, 'hit', location.href, { title: document.title, referer: last });
	last = url;
}
