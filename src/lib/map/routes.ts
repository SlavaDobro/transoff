import map from './russia.json';

export type MapCity = { id: string; name: string; x: number; y: number; tier: number };

export const cityById: Record<string, MapCity> = Object.fromEntries(
	map.cities.map((c) => [c.id, c])
);

export type Route = {
	id: string;
	stops: string[];
	/** multi — участок по железной дороге или воде, рисуется пунктиром */
	kind: 'road' | 'multi';
};

/** Магистральные направления: Россия и СНГ. Это схема географии, а не перечень рейсов. */
export const mezhgorodRoutes: Route[] = [
	{
		id: 'east',
		kind: 'road',
		stops: ['moscow', 'nn', 'kazan', 'ufa', 'chel', 'omsk', 'nsk', 'krsk', 'irkutsk', 'chita', 'khabarovsk', 'vladivostok']
	},
	{ id: 'north', kind: 'road', stops: ['moscow', 'spb', 'murmansk'] },
	{ id: 'south', kind: 'road', stops: ['moscow', 'voronezh', 'rostov', 'krasnodar'] },
	{ id: 'ural', kind: 'road', stops: ['kazan', 'perm', 'ekb', 'tyumen', 'omsk'] },
	{ id: 'volga', kind: 'road', stops: ['moscow', 'samara', 'ufa'] },
	{ id: 'volgograd', kind: 'road', stops: ['voronezh', 'volgograd'] },
	{ id: 'minsk', kind: 'road', stops: ['moscow', 'minsk', 'kaliningrad'] },
	{ id: 'kz', kind: 'road', stops: ['chel', 'astana', 'almaty'] },
	{ id: 'arkh', kind: 'road', stops: ['moscow', 'arkhangelsk'] }
];

/** Доставка на удалённые объекты. Пунктир — участок по реке или железной дороге. */
export const negabaritRoutes: Route[] = [
	{ id: 'feed', kind: 'road', stops: ['moscow', 'kazan', 'ekb', 'tyumen'] },
	{ id: 'yamal', kind: 'road', stops: ['tyumen', 'surgut', 'urengoy'] },
	{ id: 'komi', kind: 'road', stops: ['perm', 'usinsk'] },
	{ id: 'sib', kind: 'road', stops: ['tyumen', 'omsk', 'nsk', 'krsk', 'irkutsk', 'ustkut'] },
	{ id: 'yenisei', kind: 'multi', stops: ['krsk', 'norilsk'] },
	{ id: 'mirny', kind: 'road', stops: ['ustkut', 'mirny'] },
	{ id: 'lena', kind: 'multi', stops: ['ustkut', 'yakutsk'] },
	{ id: 'kolyma', kind: 'road', stops: ['yakutsk', 'magadan'] }
];

/** Какие города подписаны в каждом режиме. Остальные остаются точками. */
export const labels: Record<'mezhgorod' | 'negabarit', string[]> = {
	mezhgorod: [
		'moscow', 'spb', 'murmansk', 'minsk', 'krasnodar', 'kazan', 'ekb', 'nsk', 'krsk', 'irkutsk', 'khabarovsk',
		'vladivostok', 'astana', 'almaty', 'kaliningrad', 'arkhangelsk'
	],
	negabarit: ['moscow', 'tyumen', 'surgut', 'urengoy', 'usinsk', 'norilsk', 'krsk', 'ustkut', 'mirny', 'yakutsk', 'magadan']
};

/** Куда ставить подпись относительно точки, чтобы она не легла на маршрут. */
export const labelSide: Record<string, 'r' | 'l' | 't' | 'b'> = {
	moscow: 'l',
	spb: 'l',
	murmansk: 'r',
	minsk: 'l',
	kaliningrad: 'l',
	krasnodar: 'l',
	kazan: 't',
	ekb: 't',
	tyumen: 'b',
	nsk: 'b',
	krsk: 'b',
	irkutsk: 'b',
	khabarovsk: 't',
	vladivostok: 'l',
	astana: 'b',
	almaty: 'r',
	tashkent: 'l',
	surgut: 'r',
	urengoy: 'r',
	usinsk: 't',
	norilsk: 'r',
	ustkut: 'b',
	mirny: 't',
	yakutsk: 't',
	magadan: 't',
	arkhangelsk: 't'
};

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Плавная линия через остановки (сплайн Катмулла — Рома). Два пункта соединяются пологой дугой. */
export function routePath(stops: string[]): string {
	const p = stops.map((id) => cityById[id]).filter(Boolean);
	if (p.length < 2) return '';
	if (p.length === 2) {
		const [a, b] = p;
		const mx = (a.x + b.x) / 2;
		const my = (a.y + b.y) / 2;
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		// выгибаем дугу к северу
		const sign = dx >= 0 ? 1 : -1;
		const cx = mx + dy * 0.14 * sign;
		const cy = my - dx * 0.14 * sign;
		return `M${a.x},${a.y}Q${r1(cx)},${r1(cy)} ${b.x},${b.y}`;
	}
	let d = `M${p[0].x},${p[0].y}`;
	for (let i = 0; i < p.length - 1; i++) {
		const p0 = p[i - 1] ?? p[i];
		const p1 = p[i];
		const p2 = p[i + 1];
		const p3 = p[i + 2] ?? p2;
		const t = 0.18;
		const c1x = p1.x + (p2.x - p0.x) * t;
		const c1y = p1.y + (p2.y - p0.y) * t;
		const c2x = p2.x - (p3.x - p1.x) * t;
		const c2y = p2.y - (p3.y - p1.y) * t;
		d += `C${r1(c1x)},${r1(c1y)} ${r1(c2x)},${r1(c2y)} ${p2.x},${p2.y}`;
	}
	return d;
}

/** Города, через которые проходят маршруты режима. Остальные точки приглушаются. */
export const activeCities: Record<'mezhgorod' | 'negabarit', Set<string>> = {
	mezhgorod: new Set(mezhgorodRoutes.flatMap((route) => route.stops)),
	negabarit: new Set(negabaritRoutes.flatMap((route) => route.stops))
};
