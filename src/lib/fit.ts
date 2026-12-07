import type { DivisionId, VehicleId } from './content/types';
import { ru, vehicles } from './vehicles';

export type CargoInput = { mass: number; l: number; w: number; h: number; shared: boolean };

export type Limit = { key: 'mass' | 'l' | 'w' | 'h'; label: string; value: number; max: number; unit: string };

export type FitResult = {
	vehicle: VehicleId;
	division: DivisionId;
	over: boolean;
	title: string;
	text: string;
	href: string;
	link: string;
	reasons: string[];
	limits: Limit[];
};

/*
  Ориентиры для предварительного подбора.
  Масса, объём и длина кузова взяты со страниц услуг Трансофф; высота кузова газели и 5-тонника —
  типовые значения. Нормы габарита (2,55 × 4 × 20 м) — общее правило для автопоезда.
  Кузова на схемах в vehicles.ts нарисованы по этим же размерам: меняя одно, меняйте и другое.
  Итог всегда подтверждает логист.
*/
const BOX = {
	gazel: { mass: 1.5, l: 6, w: 2, h: 2 },
	five: { mass: 5, l: 7.3, w: 2.45, h: 2.4 },
	euro: { mass: 20, l: 13.6, w: 2.5, h: 2.7 }
} as const;

/** Высота платформы низкорамного трала, от неё считается запас до 4 м. */
const DECK = vehicles.tral.cargo.floor;
/** Длина: груз начинается на платформе трала, а весь автопоезд должен уложиться в 20 м. */
const GAUGE = { w: 2.55, h: 4 - DECK, l: Math.round((20 - vehicles.tral.cargo.x) * 10) / 10, mass: 22 };

function limits(input: CargoInput, max: { mass: number; l: number; w: number; h: number }): Limit[] {
	return [
		{ key: 'mass', label: 'Масса', value: input.mass, max: max.mass, unit: 'т' },
		{ key: 'l', label: 'Длина', value: input.l, max: max.l, unit: 'м' },
		{ key: 'w', label: 'Ширина', value: input.w, max: max.w, unit: 'м' },
		{ key: 'h', label: 'Высота', value: input.h, max: max.h, unit: 'м' }
	];
}

const fits = (i: CargoInput, b: { mass: number; l: number; w: number; h: number }) =>
	i.mass <= b.mass && i.l <= b.l && i.w <= b.w && i.h <= b.h;

const INTO = { gazel: 'газель', five: '5-тонник', euro: 'еврофуру' } as const;
type BoxId = keyof typeof BOX;

/**
 * Почему не подошла машина на класс меньше, если по массе она годится: иначе непонятно,
 * отчего при массе 1 т подбор показывает 5-тонник.
 */
function tooBig(input: CargoInput, id: BoxId): string[] {
	const b = BOX[id];
	if (input.mass > b.mass) return [];
	const parts: string[] = [];
	if (input.l > b.l) parts.push(`длина ${ru(input.l)} м, а кузов ${ru(b.l)} м`);
	if (input.w > b.w) parts.push(`ширина ${ru(input.w)} м, а кузов ${ru(b.w)} м`);
	if (input.h > b.h) parts.push(`высота ${ru(input.h)} м, а кузов ${ru(b.h)} м`);
	return parts.length ? [`В ${INTO[id]} не помещается: ${parts.join('; ')}`] : [];
}

export function pickVehicle(input: CargoInput): FitResult {
	if (input.shared && fits(input, BOX.five)) {
		return {
			vehicle: 'sbor',
			division: 'mezhgorod',
			over: false,
			title: 'Сборный груз',
			text: 'Груз занимает часть кузова, поэтому может ехать в одной машине с грузами других отправителей. Платите только за своё место в кузове.',
			href: '/mezhgorod/sbornye-gruzy',
			link: 'Как возим сборные грузы',
			reasons: [],
			limits: limits(input, BOX.euro)
		};
	}
	if (fits(input, BOX.gazel)) {
		return {
			vehicle: 'gazel',
			division: 'mezhgorod',
			over: false,
			title: 'Машина до 1,5 тонны',
			text: 'Груз помещается в газель или аналог. Подходит для небольших и срочных партий по городу и между городами.',
			href: '/mezhgorod/1-5-tonny',
			link: 'Перевозки до 1,5 тонны',
			reasons: [],
			limits: limits(input, BOX.gazel)
		};
	}
	if (fits(input, BOX.five)) {
		return {
			vehicle: 'five',
			division: 'mezhgorod',
			over: false,
			title: 'Машина до 5 тонн',
			text: 'Для средней партии хватит 5-тонника. Фура здесь будет идти полупустой.',
			href: '/mezhgorod/5-tonn',
			link: 'Перевозки до 5 тонн',
			reasons: tooBig(input, 'gazel'),
			limits: limits(input, BOX.five)
		};
	}
	if (fits(input, BOX.euro)) {
		return {
			vehicle: 'euro',
			division: 'mezhgorod',
			over: false,
			title: 'Еврофура',
			text: 'Груз помещается в стандартный полуприцеп: до 20 тонн и 33 европаллет в одной машине.',
			href: '/mezhgorod/evrofura',
			link: 'Перевозки еврофурой',
			reasons: tooBig(input, 'five'),
			limits: limits(input, BOX.euro)
		};
	}

	const reasons: string[] = [];
	if (input.w > GAUGE.w) reasons.push(`Ширина ${ru(input.w)} м больше допустимых 2,55 м`);
	if (input.h > GAUGE.h)
		reasons.push(`С платформой трала высота автопоезда, скорее всего, превысит 4 м`);
	if (input.l > GAUGE.l) reasons.push(`С такой длиной автопоезд может выйти за 20 м`);
	if (input.mass > GAUGE.mass)
		reasons.push(`При массе ${ru(input.mass)} т нужно проверить общую массу и нагрузку на оси`);

	if (reasons.length === 0) {
		return {
			vehicle: 'tral',
			division: 'negabarit',
			over: false,
			title: 'Трал, без специального разрешения',
			text: 'В обычный кузов груз не помещается, но на низкорамном трале автопоезд, вероятно, остаётся в габарите. Тогда специальное разрешение не требуется.',
			href: '/negabarit/perevozka-tehniki',
			link: 'Перевозка техники на трале',
			reasons: tooBig(input, 'euro'),
			limits: limits(input, GAUGE)
		};
	}
	return {
		vehicle: 'tral',
		division: 'negabarit',
		over: true,
		title: 'Негабарит: трал и разрешение',
		text: 'Автопоезд с таким грузом выходит за допустимые размеры или массу. Понадобятся проверка маршрута и специальное разрешение, иногда сопровождение.',
		href: '/negabarit/razresheniya-i-soprovozhdenie',
		link: 'Разрешения и сопровождение',
		reasons,
		limits: limits(input, GAUGE)
	};
}
