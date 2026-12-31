/*
  Яндекс Метрика. Счётчик работает только на transoff.ru и его поддоменах: демо на GitHub Pages,
  разработка и заход по IP в статистику не попадают.
  Страницы переключаются без перезагрузки, поэтому автоматический просмотр выключен (defer)
  и каждый просмотр отправляется отсюда, как советует Яндекс для таких сайтов.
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
		defer: true,
		ssr: true,
		webvisor: true,
		clickmap: true,
		ecommerce: 'dataLayer',
		accurateTrackBounce: true,
		trackLinks: true
	});
}

/** Просмотр страницы. Вызывается после входа на сайт и после каждого перехода. */
export function trackPage() {
	if (__DEMO__ || !/(^|\.)transoff\.ru$/.test(location.hostname)) return;
	const url = location.origin + location.pathname + location.search;
	// переход к якорю на той же странице просмотром не считаем
	if (url === last) return;
	if (!window.ym) start();
	window.ym?.(METRIKA_ID, 'hit', location.href, { title: document.title, referer: last || document.referrer });
	last = url;
}
