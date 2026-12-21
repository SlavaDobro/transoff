import type { Picture } from '#lib/picture.ts';

/*
  Настоящие фото автопарка Трансофф для ленты «Стоянка» (FleetStrip.svelte).
  Исходники от заказчика: папка «transoff assets» рядом с проектом. Здесь сжатые копии в static/fleet.
  w и h: размеры файла высотой 840 px.
  На сервере ленты можно собрать в админке из медиатеки (src/lib/server/media.ts): у таких кадров есть image,
  а эти остаются запасными и для демо.
*/
export type FleetShot = {
	name: string;
	w: number;
	h: number;
	caption: string;
	alt: string;
	/** Кадр из медиатеки админки. Без него файлы static/fleet/{name}-420.webp и -840.webp. */
	image?: Picture;
};

const shot = {
	foton: {
		name: 'foton',
		w: 1263,
		h: 840,
		caption: 'Тягач Foton с полуприцепом',
		alt: 'Белый тягач Foton Трансофф с тентованным полуприцепом, вид спереди вполоборота'
	},
	furaSboku: {
		name: 'fura-sboku',
		w: 1263,
		h: 840,
		caption: 'Еврофура, до 20 т',
		alt: 'Еврофура Трансофф сбоку: тягач и длинный тентованный полуприцеп с логотипом'
	},
	triFury: {
		name: 'tri-fury',
		w: 1120,
		h: 840,
		caption: 'Еврофуры на площадке',
		alt: 'Три тягача Трансофф на асфальтовой площадке, у крайнего полуприцеп с логотипом'
	},
	tyagachi: {
		name: 'tyagachi',
		w: 1263,
		h: 840,
		caption: 'Тягачи Foton',
		alt: 'Пять тягачей Foton Трансофф стоят в ряд, вид спереди'
	},
	kolonna: {
		name: 'kolonna',
		w: 1263,
		h: 840,
		caption: 'Колонна еврофур',
		alt: 'Колонна белых еврофур Трансофф с логотипом на тентах вдоль леса'
	},
	gazon: {
		name: 'gazon',
		w: 840,
		h: 840,
		caption: 'ГАЗон Next, до 5 т',
		alt: 'ГАЗон Next Трансофф с тентованным кузовом, вид спереди вполоборота'
	},
	gazonSboku: {
		name: 'gazon-sboku',
		w: 1120,
		h: 840,
		caption: 'ГАЗон Next с тентом',
		alt: 'ГАЗон Next Трансофф сбоку, на тенте логотип и слоган «С заботой о вашем грузе»'
	},
	gazonSperedi: {
		name: 'gazon-speredi',
		w: 472,
		h: 840,
		caption: 'ГАЗон Next спереди',
		alt: 'ГАЗон Next Трансофф стоит у обочины, вид спереди'
	},
	gazonyKolonna: {
		name: 'gazony-kolonna',
		w: 472,
		h: 840,
		caption: 'ГАЗоны Next друг за другом',
		alt: 'Несколько ГАЗонов Next Трансофф стоят друг за другом у дороги'
	},
	gazonyUlica: {
		name: 'gazony-ulica',
		w: 1088,
		h: 840,
		caption: 'На городской улице',
		alt: 'Два ГАЗона Next Трансофф стоят на городской улице'
	}
} satisfies Record<string, FleetShot>;

/** «О компании»: весь парк вперемешку, от фуры до ГАЗона */
export const aboutShots: FleetShot[] = [
	shot.foton,
	shot.gazon,
	shot.kolonna,
	shot.gazonSboku,
	shot.tyagachi,
	shot.gazonSperedi,
	shot.triFury
];

/** «Межгород»: еврофуры и тягачи */
export const mezhgorodShots: FleetShot[] = [shot.foton, shot.furaSboku, shot.tyagachi, shot.triFury, shot.kolonna];

/** «Город»: ГАЗоны */
export const gorodShots: FleetShot[] = [
	shot.gazon,
	shot.gazonSperedi,
	shot.gazonSboku,
	shot.gazonyKolonna,
	shot.gazonyUlica
];
