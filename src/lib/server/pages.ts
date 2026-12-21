import { company, type Company } from '#lib/content/company.ts';
import { divisionById } from '#lib/content/site.ts';
import { DIVISION_BLOCKS } from '#lib/content/division-blocks.ts';
import type { Division, DivisionId, Faq } from '#lib/content/types.ts';
import { cached, cmsGet } from './cms.ts';
import { focusOf, toPicture, toShots, type CmsFile } from './media.ts';
import { lines, paragraphs, toSection, type CmsSection } from './services.ts';

/**
 * Главная, «О компании» и страницы направлений: на сервере из админки, без CMS_URL из company.ts и divisions.ts.
 * Фото (директор, культура, автопарк, обложки закреплённых статей) тоже из админки, из её медиатеки (media.ts).
 * Пока фото в админке нет, на его месте фото из кода (static/), поэтому сайт не пустеет ни до переноса фото,
 * ни когда сотрудник убрал кадр.
 */

type Point = { title: string; text: string };
const points = (list: Point[] | undefined) => (list ?? []).map(({ title, text }) => ({ title, text }));

/* ——— главная ——— */

export type Home = Pick<Company, 'stats' | 'advantages'>;

export function getHome(): Promise<Home> {
	return cached('главная', loadHome, { stats: company.stats, advantages: company.advantages });
}

async function loadHome(base: string): Promise<Home> {
	const { data } = await cmsGet<{ data: { stats?: { value: string; label: string }[]; advantages?: Point[] } }>(
		base,
		'/api/home-page?populate[stats]=true&populate[advantages]=true'
	);
	return {
		stats: (data.stats ?? []).map(({ value, label }) => ({ value, label })),
		advantages: points(data.advantages)
	};
}

/* ——— о компании ——— */

export type About = { about: Company['about']; reviews: Company['reviews'] };

type CmsAbout = {
	lead: string;
	title: string;
	intro: string;
	ceoName: string;
	ceoRole: string;
	ceoQuote: string;
	ceoTelegramLabel: string;
	ceoTelegramHref: string;
	cultureTitle: string;
	cultureText: string;
	ceoPhoto?: CmsFile | null;
	cultureItems?: Point[];
	culturePhotos?: CmsFile[] | null;
	articlesTitle: string;
	pinnedArticles?: { slug: string; cover?: CmsFile | null }[] | null;
	monthTitle: string;
	monthText: string;
	monthFacts: string;
	fleetTitle: string;
	fleetPhotos?: CmsFile[] | null;
	values?: Point[];
	reviews?: { name: string; text: string }[];
};

export function getAbout(): Promise<About> {
	return cached('о компании', loadAbout, { about: company.about, reviews: company.reviews });
}

async function loadAbout(base: string): Promise<About> {
	const query = [
		...['cultureItems', 'values', 'reviews', 'ceoPhoto', 'culturePhotos', 'fleetPhotos'].map((f) => `populate[${f}]=true`),
		'populate[pinnedArticles][fields][0]=slug',
		'populate[pinnedArticles][populate][cover]=true'
	].join('&');
	const { data: c } = await cmsGet<{ data: CmsAbout }>(base, `/api/about-page?${query}`);
	const b = company.about;
	const ceoPhoto = toPicture(c.ceoPhoto);
	const pinned = pinnedFrom(c.pinnedArticles);
	const shots = toShots(c.fleetPhotos);
	return {
		about: {
			title: c.title,
			lead: c.lead,
			intro: paragraphs(c.intro),
			ceo: {
				role: c.ceoRole,
				name: c.ceoName,
				quote: c.ceoQuote,
				// у фото из админки своя подпись для незрячих; не заполнили: имя директора, оно точно про того, кто на фото
				photoAlt: ceoPhoto ? c.ceoPhoto!.alternativeText || c.ceoName : b.ceo.photoAlt,
				...(ceoPhoto ? { photo: ceoPhoto } : {}),
				telegram: { label: c.ceoTelegramLabel, href: c.ceoTelegramHref }
			},
			culture: {
				title: c.cultureTitle,
				text: c.cultureText,
				// фото четыре и вёрстка под четыре: подписи и кадры из админки по порядку, недостающие прежние
				items: b.culture.items.map((item, i) => {
					const t = c.cultureItems?.[i];
					const texts = t ? { ...item, title: t.title, text: t.text } : item;
					return withPhoto(texts, c.culturePhotos?.[i]);
				})
			},
			articles: { title: c.articlesTitle, pinned: pinned.length ? pinned : b.articles.pinned },
			month: { title: c.monthTitle, text: c.monthText, facts: lines(c.monthFacts) },
			fleet: { title: c.fleetTitle, ...(shots.length ? { shots } : {}) },
			values: points(c.values)
		},
		reviews: (c.reviews ?? []).map(({ name, text }) => ({ name, text }))
	};
}

type CultureItem = Company['about']['culture']['items'][number];

/** Кадр культуры из медиатеки на месте кадра из кода. Описание и точка фокуса теперь из свойств файла. */
function withPhoto(item: CultureItem, file: CmsFile | null | undefined): CultureItem {
	const image = toPicture(file);
	if (!file || !image) return item;
	const focus = focusOf(file);
	// у исходного кадра для телефона своя точка фокуса; новый файл обрезается на телефоне по общей
	const seeded = file.name.startsWith(`${item.photo}-`);
	return {
		title: item.title,
		text: item.text,
		photo: item.photo,
		image,
		alt: file.alternativeText ?? '',
		...(focus ? { focus } : {}),
		...(seeded && item.focusPhone ? { focusPhone: item.focusPhone } : {})
	};
}

/** Закреплённые статьи из админки в её порядке. Статья без обложки или дубль в карусель не идёт. */
function pinnedFrom(list: CmsAbout['pinnedArticles']): Company['about']['articles']['pinned'] {
	const seen = new Set<string>();
	return (list ?? []).flatMap(({ slug, cover }) => {
		const image = toPicture(cover);
		if (!image || !cover || seen.has(slug)) return [];
		seen.add(slug);
		const focus = focusOf(cover);
		return [{ slug, image, alt: cover.alternativeText ?? '', ...(focus ? { focus } : {}) }];
	});
}

/* ——— направления ——— */

type CmsDivision = {
	title: string;
	lead: string;
	metaTitle: string;
	metaDescription: string;
	points: string;
	faq?: { question: string; answer: string }[];
} & Record<string, unknown>;

/** Тексты направления без контактов: контакты добавляет withContacts из раздела «Контакты». */
export function getDivision(id: DivisionId): Promise<Division> {
	return cached(`направление ${id}`, (base) => loadDivision(base, id), canonical(divisionById[id]));
}

async function loadDivision(base: string, id: DivisionId): Promise<Division> {
	const b = divisionById[id];
	const blocks = DIVISION_BLOCKS[id];
	const query = [...blocks.map((f) => `populate[${f}][populate]=*`), 'populate[faq]=true'].join('&');
	const { data: c } = await cmsGet<{ data: CmsDivision }>(base, `/api/${id}-page?${query}`);
	return canonical({
		id: b.id,
		path: b.path,
		sign: b.sign,
		title: c.title,
		metaTitle: c.metaTitle,
		metaDescription: c.metaDescription,
		lead: c.lead,
		points: lines(c.points),
		// тип блока задан вёрсткой: берём его из раздела с тем же номером в divisions.ts
		sections: blocks.map((field, i) => {
			const block = c[field] as Omit<CmsSection, '__component'> | null | undefined;
			const section = block && toSection({ ...block, __component: `sections.${b.sections[i].type}` } as CmsSection);
			return section ?? b.sections[i];
		}),
		faq: (c.faq ?? []).map(({ question, answer }): Faq => ({ q: question, a: answer }))
	});
}

/** Прямая линия из раздела «Контакты» поверх текстов направления. */
export function withContacts(d: Division, line: Pick<Division, 'phone' | 'email' | 'messengers'> | undefined): Division {
	return canonical({ ...d, phone: line?.phone, email: line?.email, messengers: line?.messengers });
}

/** Один порядок полей и без пустых необязательных, как в divisions.ts. */
function canonical(d: Division): Division {
	return {
		id: d.id,
		path: d.path,
		sign: d.sign,
		title: d.title,
		metaTitle: d.metaTitle,
		metaDescription: d.metaDescription,
		lead: d.lead,
		points: d.points,
		...(d.phone ? { phone: d.phone } : {}),
		...(d.email ? { email: d.email } : {}),
		...(d.messengers?.length ? { messengers: d.messengers } : {}),
		sections: d.sections,
		...(d.faq?.length ? { faq: d.faq } : {})
	};
}
