/*
  Рекламные метки. Посетитель приходит по ссылке с utm_*, ходит по страницам и только потом
  отправляет форму, а в адресе меток уже нет. Поэтому запоминаем их в браузере при входе
  и прикладываем к заявке. Новый переход с метками заменяет прежние целиком.
*/
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
export type Utm = Record<(typeof UTM_KEYS)[number], string>;

const STORE = 'transoff-utm';
/** Сколько помним метки: человек часто возвращается с заявкой через несколько дней. */
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

const pick = (get: (key: string) => unknown) =>
	Object.fromEntries(
		UTM_KEYS.map((key) => {
			const value = get(key);
			return [key, typeof value === 'string' ? value.trim().slice(0, 300) : ''];
		})
	) as Utm;
const some = (utm: Utm) => UTM_KEYS.some((key) => utm[key]);

/** Метки последнего перехода, если браузер не дал сохранить их надолго (приватный режим). */
let current: Utm | undefined;

/** Запомнить метки из адреса. Вызывается один раз при загрузке страницы. */
export function rememberUtm(search: string) {
	const params = new URLSearchParams(search);
	const utm = pick((key) => params.get(key));
	if (!some(utm)) return;
	current = utm;
	try {
		localStorage.setItem(STORE, JSON.stringify({ at: Date.now(), utm }));
	} catch {
		// хранилище закрыто: метки останутся до перезагрузки страницы
	}
}

/** Метки для заявки. Нет меток: пустые строки. */
export function readUtm(): Utm {
	if (current) return current;
	try {
		const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null');
		if (saved?.utm && Date.now() - saved.at < KEEP_MS) return pick((key) => saved.utm[key]);
		if (saved) localStorage.removeItem(STORE);
	} catch {
		// хранилище закрыто или запись испорчена
	}
	return pick(() => '');
}
