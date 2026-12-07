import type { VehicleId } from './content/types';

type Point = [number, number];

/** Геометрия вида сбоку. Все размеры в метрах, ось Y направлена вверх от дороги. */
export type VehicleGeom = {
	id: VehicleId;
	name: string;
	/** Габаритная длина машины. */
	total: number;
	cab: Point[];
	window: Point[];
	/** Рама под кузовом: x1, x2, низ, верх. */
	chassis: [number, number, number, number];
	/** Закрытый кузов. */
	body?: { x: number; floor: number; l: number; h: number };
	/** Верхняя кромка платформы трала. */
	deck?: Point[];
	wheels: { x: number; r: number }[];
	/** Где стоит груз: у передней стенки кузова, чтобы груз длиной в кузов рисовался ровно в нём. */
	cargo: { x: number; floor: number };
};

const TRACTOR_CAB: Point[] = [
	[0, 0.55],
	[0, 3.1],
	[0.35, 3.7],
	[2.2, 3.7],
	[2.2, 0.55]
];
const TRACTOR_WINDOW: Point[] = [
	[0.2, 2.1],
	[0.2, 3.0],
	[0.45, 3.45],
	[1.3, 3.45],
	[1.3, 2.1]
];

const euro: VehicleGeom = {
	id: 'euro',
	name: 'Еврофура',
	total: 16.7,
	cab: TRACTOR_CAB,
	window: TRACTOR_WINDOW,
	chassis: [2.2, 6.2, 0.8, 1.15],
	body: { x: 3.1, floor: 1.25, l: 13.6, h: 2.7 },
	wheels: [
		{ x: 1.3, r: 0.52 },
		{ x: 4.9, r: 0.52 },
		{ x: 12.5, r: 0.52 },
		{ x: 13.85, r: 0.52 },
		{ x: 15.2, r: 0.52 }
	],
	cargo: { x: 3.1, floor: 1.25 }
};

export const vehicles: Record<VehicleId, VehicleGeom> = {
	gazel: {
		id: 'gazel',
		name: 'Газель',
		total: 8.4,
		cab: [
			[0, 0.45],
			[0, 1.15],
			[0.75, 1.3],
			[1.25, 2.15],
			[2.15, 2.15],
			[2.15, 0.45]
		],
		window: [
			[0.98, 1.4],
			[1.36, 2.0],
			[2.0, 2.0],
			[2.0, 1.4]
		],
		chassis: [2.15, 8.4, 0.6, 0.95],
		body: { x: 2.3, floor: 0.95, l: 6, h: 2.0 },
		wheels: [
			{ x: 1.05, r: 0.36 },
			{ x: 6.9, r: 0.36 }
		],
		cargo: { x: 2.3, floor: 0.95 }
	},
	five: {
		id: 'five',
		name: '5-тонник',
		total: 9.4,
		cab: [
			[0, 0.55],
			[0, 2.55],
			[0.25, 2.75],
			[1.9, 2.75],
			[1.9, 0.55]
		],
		window: [
			[0.2, 1.6],
			[0.2, 2.5],
			[1.2, 2.5],
			[1.2, 1.6]
		],
		chassis: [1.9, 9.4, 0.75, 1.15],
		body: { x: 2.1, floor: 1.15, l: 7.3, h: 2.4 },
		wheels: [
			{ x: 1.1, r: 0.47 },
			{ x: 7.5, r: 0.47 }
		],
		cargo: { x: 2.1, floor: 1.15 }
	},
	euro,
	sbor: { ...euro, id: 'sbor', name: 'Сборный рейс' },
	tral: {
		id: 'tral',
		name: 'Трал',
		total: 19.2,
		cab: TRACTOR_CAB,
		window: TRACTOR_WINDOW,
		chassis: [2.2, 6.6, 0.8, 1.15],
		deck: [
			[3.4, 1.5],
			[6.9, 1.5],
			[7.6, 0.9],
			[19.2, 0.9]
		],
		wheels: [
			{ x: 1.3, r: 0.52 },
			{ x: 4.6, r: 0.52 },
			{ x: 5.95, r: 0.52 },
			{ x: 16.0, r: 0.38 },
			{ x: 17.2, r: 0.38 },
			{ x: 18.4, r: 0.38 }
		],
		cargo: { x: 7.9, floor: 0.9 }
	}
};

/** Число по-русски: запятая вместо точки, без лишних нулей. */
export function ru(n: number, digits = 2): string {
	return n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
}

/** Груз на схеме трала для страниц негабарита, в метрах. Только иллюстрация. */
export const serviceCargo: Record<string, { l: number; h: number }> = {
	'negabarit/perevozka-tehniki': { l: 7.6, h: 3.1 },
	'negabarit/perevozka-oborudovaniya': { l: 5.2, h: 3.7 },
	'negabarit/dostavka-na-mestorozhdeniya': { l: 8, h: 2.6 }
};
