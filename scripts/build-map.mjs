// Готовит геометрию карты России для первого экрана.
// Источник контура: Natural Earth 1:50m (общественное достояние) из пакета world-atlas.
// Запуск: npm run map
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { geoConicEqualArea, geoPath, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const russia = feature(world, world.objects.countries).features.find((f) => f.id === '643');
if (!russia) throw new Error('Россия не найдена в наборе данных');

const WIDTH = 1600;
const PAD = 24;

const projection = geoConicEqualArea().rotate([-100, 0]).parallels([50, 70]).precision(0.1);
projection.fitWidth(WIDTH - PAD * 2, russia);
const [[bx0, by0], [bx1, by1]] = geoPath(projection).bounds(russia);
const [tx, ty] = projection.translate();
projection.translate([tx - bx0 + PAD, ty - by0 + PAD]);
const HEIGHT = Math.ceil(by1 - by0 + PAD * 2);

const r1 = (n) => Math.round(n * 10) / 10;

// --- контур ---------------------------------------------------------------
function simplify(points, tolerance) {
	if (points.length < 4) return points;
	const keep = new Uint8Array(points.length);
	keep[0] = keep[points.length - 1] = 1;
	const stack = [[0, points.length - 1]];
	while (stack.length) {
		const [a, b] = stack.pop();
		const [ax, ay] = points[a];
		const [bx, by] = points[b];
		const dx = bx - ax;
		const dy = by - ay;
		const len = Math.hypot(dx, dy) || 1;
		let max = 0;
		let index = -1;
		for (let i = a + 1; i < b; i++) {
			const d = Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / len;
			if (d > max) {
				max = d;
				index = i;
			}
		}
		if (max > tolerance && index > 0) {
			keep[index] = 1;
			stack.push([a, index], [index, b]);
		}
	}
	return points.filter((_, i) => keep[i]);
}

const rings = [];
for (const polygon of russia.geometry.coordinates) {
	// у мультиполигона первое кольцо — внешняя граница, остальные — озёра; их не рисуем
	const ring = polygon[0].map((c) => projection(c));
	const xs = ring.map((p) => p[0]);
	const ys = ring.map((p) => p[1]);
	const w = Math.max(...xs) - Math.min(...xs);
	const h = Math.max(...ys) - Math.min(...ys);
	if (w * h < 5) continue; // мелкие острова на таком масштабе превращаются в шум
	// кольцо замкнуто (первая точка равна последней), поэтому упрощаем двумя половинами
	let far = 0;
	let farDist = 0;
	ring.forEach(([x, y], i) => {
		const d = Math.hypot(x - ring[0][0], y - ring[0][1]);
		if (d > farDist) {
			farDist = d;
			far = i;
		}
	});
	const simple = [
		...simplify(ring.slice(0, far + 1), 0.55).slice(0, -1),
		...simplify(ring.slice(far), 0.55).slice(0, -1)
	];
	if (simple.length >= 4) rings.push(simple);
}
rings.sort((a, b) => b.length - a.length);
const outline = rings
	.map((ring) => 'M' + ring.map(([x, y]) => `${r1(x)},${r1(y)}`).join('L') + 'Z')
	.join('');

// --- параллели: в конической проекции это дуги окружностей с общим центром ----
function circleFrom([x1, y1], [x2, y2], [x3, y3]) {
	const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
	const ux = ((x1 ** 2 + y1 ** 2) * (y2 - y3) + (x2 ** 2 + y2 ** 2) * (y3 - y1) + (x3 ** 2 + y3 ** 2) * (y1 - y2)) / d;
	const uy = ((x1 ** 2 + y1 ** 2) * (x3 - x2) + (x2 ** 2 + y2 ** 2) * (x1 - x3) + (x3 ** 2 + y3 ** 2) * (x2 - x1)) / d;
	return Math.hypot(x1 - ux, y1 - uy);
}
const LON_W = 17;
const LON_E = 193; // 167° з. д., восточнее Чукотки
const parallels = [];
for (let lat = 41; lat <= 82; lat += 0.5) {
	const a = projection([LON_W, lat]);
	const m = projection([(LON_W + LON_E) / 2, lat]);
	const b = projection([LON_E - 360, lat]);
	const r = circleFrom(a, m, b);
	parallels.push({ lat, major: lat % 10 === 0, d: `M${r1(a[0])},${r1(a[1])}A${r1(r)},${r1(r)} 0 0 0 ${r1(b[0])},${r1(b[1])}` });
}
const meridians = [];
for (let lon = 20; lon <= 190; lon += 10) {
	const l = lon > 180 ? lon - 360 : lon;
	const a = projection([l, 41]);
	const b = projection([l, 82]);
	meridians.push({ lon, d: `M${r1(a[0])},${r1(a[1])}L${r1(b[0])},${r1(b[1])}` });
}

// --- города -----------------------------------------------------------------
// tier: 1 — подпись видна всегда, 2 — только на широком экране, 3 — точка без подписи на телефоне
const CITIES = [
	['moscow', 'Москва', 37.62, 55.75, 1],
	['spb', 'Санкт-Петербург', 30.31, 59.94, 1],
	['murmansk', 'Мурманск', 33.08, 68.97, 2],
	['arkhangelsk', 'Архангельск', 40.54, 64.54, 2],
	['kaliningrad', 'Калининград', 20.51, 54.71, 2],
	['minsk', 'Минск', 27.56, 53.9, 2],
	['nn', 'Нижний Новгород', 44.0, 56.33, 3],
	['kazan', 'Казань', 49.11, 55.8, 2],
	['voronezh', 'Воронеж', 39.2, 51.67, 3],
	['rostov', 'Ростов-на-Дону', 39.72, 47.23, 2],
	['krasnodar', 'Краснодар', 38.98, 45.04, 2],
	['volgograd', 'Волгоград', 44.5, 48.71, 3],
	['samara', 'Самара', 50.15, 53.2, 2],
	['ufa', 'Уфа', 55.97, 54.74, 3],
	['perm', 'Пермь', 56.25, 58.01, 3],
	['ekb', 'Екатеринбург', 60.6, 56.84, 1],
	['chel', 'Челябинск', 61.4, 55.16, 3],
	['tyumen', 'Тюмень', 65.53, 57.15, 2],
	['surgut', 'Сургут', 73.4, 61.25, 2],
	['urengoy', 'Новый Уренгой', 76.63, 66.08, 1],
	['usinsk', 'Усинск', 57.56, 65.99, 2],
	['omsk', 'Омск', 73.37, 54.99, 3],
	['nsk', 'Новосибирск', 82.92, 55.03, 1],
	['krsk', 'Красноярск', 92.87, 56.01, 2],
	['norilsk', 'Норильск', 88.2, 69.35, 1],
	['irkutsk', 'Иркутск', 104.28, 52.29, 2],
	['ustkut', 'Усть-Кут', 105.77, 56.79, 3],
	['mirny', 'Мирный', 113.96, 62.54, 1],
	['yakutsk', 'Якутск', 129.73, 62.03, 2],
	['chita', 'Чита', 113.5, 52.03, 3],
	['khabarovsk', 'Хабаровск', 135.07, 48.48, 2],
	['vladivostok', 'Владивосток', 131.89, 43.12, 1],
	['magadan', 'Магадан', 150.8, 59.56, 2],
	['astana', 'Астана', 71.45, 51.17, 2],
	['almaty', 'Алматы', 76.95, 43.24, 2],
	['tashkent', 'Ташкент', 69.24, 41.31, 2]
];
const cities = CITIES.map(([id, name, lon, lat, tier]) => {
	const [x, y] = projection([lon, lat]);
	return { id, name, x: r1(x), y: r1(y), tier };
});

// --- Москва крупным планом: кольца и города области в тех же координатах ------
const moscowCenter = [37.6176, 55.7558];
const [mx, my] = projection(moscowCenter);
// масштаб проекции в точке Москвы
const east = projection([moscowCenter[0] + 0.1, moscowCenter[1]]);
const pxPerKm = Math.hypot(east[0] - mx, east[1] - my) / (11.12 * Math.cos((moscowCenter[1] * Math.PI) / 180));
// Схема города строится в местных координатах «север сверху»: так её привыкли видеть на картах Москвы.
// Коническая проекция всей страны в этой точке повёрнута, поэтому города области считаем отдельно.
const p3 = (v) => Math.round(v * 1000) / 1000;
const local = (eastKm, northKm) => [p3(mx + eastKm * pxPerKm), p3(my - northKm * pxPerKm)];
const TOWNS = [
	['Химки', 37.43, 55.89],
	['Мытищи', 37.73, 55.91],
	['Балашиха', 37.96, 55.8],
	['Люберцы', 37.89, 55.68],
	['Подольск', 37.55, 55.43],
	['Одинцово', 37.28, 55.68],
	['Красногорск', 37.33, 55.83],
	['Домодедово', 37.77, 55.44],
	['Зеленоград', 37.2, 55.99]
];
// вылетные магистрали: азимут в градусах от севера по часовой стрелке
const HIGHWAYS = [
	['М-11', 322], ['М-8', 30], ['М-7', 82], ['М-5', 118], ['М-4', 165], ['М-2', 190], ['М-3', 222], ['М-1', 258], ['М-9', 292]
];
const city = {
	x: r1(mx),
	y: r1(my),
	pxPerKm: p3(pxPerKm),
	rings: [
		{ name: 'Садовое кольцо', r: p3(2.5 * pxPerKm) },
		{ name: 'ТТК', r: p3(5.5 * pxPerKm) },
		{ name: 'МКАД', r: p3(17.5 * pxPerKm) },
		{ name: 'ЦКАД', r: p3(50 * pxPerKm) }
	],
	highways: HIGHWAYS.map(([name, az]) => {
		const rad = (az * Math.PI) / 180;
		const at = (km) => local(Math.sin(rad) * km, Math.cos(rad) * km);
		const [x1, y1] = at(2.5);
		const [x2, y2] = at(64);
		const [lx, ly] = at(57);
		return { name, x1, y1, x2, y2, lx, ly };
	}),
	towns: TOWNS.map(([name, lon, lat]) => {
		const [x, y] = local(
			(lon - moscowCenter[0]) * 111.2 * Math.cos((moscowCenter[1] * Math.PI) / 180),
			(lat - moscowCenter[1]) * 111.2
		);
		return { name, x, y, left: lon < moscowCenter[0] };
	})
};

const data = { width: WIDTH, height: HEIGHT, outline, parallels, meridians, cities, city };
fs.mkdirSync('src/lib/map', { recursive: true });
fs.writeFileSync('src/lib/map/russia.json', JSON.stringify(data));

const crimea = geoContains(russia, [34.1, 45.2]);
console.log(
	`карта ${WIDTH}×${HEIGHT}, контур ${(outline.length / 1024).toFixed(1)} КБ, колец ${rings.length}, ` +
		`всего ${(JSON.stringify(data).length / 1024).toFixed(1)} КБ, Крым в контуре: ${crimea ? 'да' : 'нет'}, ` +
		`1 км = ${pxPerKm.toFixed(3)} px`
);
