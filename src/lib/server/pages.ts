import { company, type Company } from '#lib/content/company.ts';
import { policy, type Policy } from '#lib/content/policy.ts';
import { divisionById } from '#lib/content/site.ts';
import { DIVISION_BLOCKS } from '#lib/content/division-blocks.ts';
import type { Division, DivisionId, Faq } from '#lib/content/types.ts';
import { cached, cmsGet, filled, textToHtml } from './cms.ts';
import { focusOf, toPicture, toShots, type CmsFile } from './media.ts';
import { lines, paragraphs, toSection, type CmsSection } from './services.ts';

/**
 * Главная, «О компании», страница списка статей, политика и страницы направлений: на сервере из админки,
 * без CMS_URL из company.ts, policy.ts и divisions.ts. Поле, которое в админке пусто, берётся из тех же файлов.
 * Фото (директор, культура, автопарк, обложки закреплённых статей) тоже из админки, из её медиатеки (media.ts).
 * Пока фото в админке нет, на его месте фото из кода (static/), поэтому сайт не пустеет ни до переноса фото,
 * ни когда сотрудник убрал кадр.
 */

type Point = { title: string; text: string };
const points = (list: Point[] | undefined) => (list ?? []).map(({ title, text }) => ({ title, text }));

/* ——— главная ——— */

export type Home = Pick<Company, 'stats' | 'advantages' | 'home' | 'clients'>;

export function getHome(): Promise<Home> {
	return cached('главная', loadHome, {
		stats: company.stats,
		advantages: company.advantages,
		home: company.home,
		clients: company.clients
	});
}

type Stat = { value: string; label: string };
const stats = (list: Stat[] | null | undefined) => (list ?? []).map(({ value, label }) => ({ value, label }));

type CmsHome = {
	stats?: Stat[];
	advantages?: Point[];
	metaTitle?: string | null;
	metaDescription?: string | null;
	heroTitle?: string | null;
	heroSubtitle?: string | null;
	heroMezhgorod?: string | null;
	heroNegabarit?: string | null;
	heroGorod?: string | null;
	heroFacts?: Stat[] | null;
	fitTitle?: string | null;
	fitText?: string | null;
	directionsTitle?: string | null;
	directionMezhgorod?: string | null;
	directionNegabarit?: string | null;
	directionGorod?: string | null;
	advantagesTitle?: string | null;
	clientsTitle?: string | null;
	clientLogos?: CmsFile[] | null;
	processTitle?: string | null;
	perksTitle?: string | null;
	articlesTitle?: string | null;
};

async function loadHome(base: string): Promise<Home> {
	const populate = ['stats', 'advantages', 'heroFacts', 'clientLogos'].map((f) => `populate[${f}]=true`).join('&');
	const { data: c } = await cmsGet<{ data: CmsHome }>(base, `/api/home-page?${populate}`);
	const b = company.home;
	const title = lines(c.heroTitle);
	const facts = stats(c.heroFacts);
	const logos = logosFrom(c.clientLogos);
	return {
		stats: stats(c.stats),
		advantages: points(c.advantages),
		home: {
			metaTitle: filled(c.metaTitle, b.metaTitle),
			metaDescription: filled(c.metaDescription, b.metaDescription),
			hero: {
				title: title.length ? title : b.hero.title,
				subtitle: filled(c.heroSubtitle, b.hero.subtitle),
				tabs: {
					mezhgorod: filled(c.heroMezhgorod, b.hero.tabs.mezhgorod),
					negabarit: filled(c.heroNegabarit, b.hero.tabs.negabarit),
					gorod: filled(c.heroGorod, b.hero.tabs.gorod)
				},
				facts: facts.length ? facts : b.hero.facts
			},
			fit: { title: filled(c.fitTitle, b.fit.title), text: filled(c.fitText, b.fit.text) },
			directions: {
				title: filled(c.directionsTitle, b.directions.title),
				rows: {
					mezhgorod: filled(c.directionMezhgorod, b.directions.rows.mezhgorod),
					negabarit: filled(c.directionNegabarit, b.directions.rows.negabarit),
					gorod: filled(c.directionGorod, b.directions.rows.gorod)
				}
			},
			advantagesTitle: filled(c.advantagesTitle, b.advantagesTitle),
			clientsTitle: filled(c.clientsTitle, b.clientsTitle),
			processTitle: filled(c.processTitle, b.processTitle),
			perksTitle: filled(c.perksTitle, b.perksTitle),
			articlesTitle: filled(c.articlesTitle, b.articlesTitle)
		},
		clients: logos.length ? logos : company.clients
	};
}

/** Логотипы клиентов из медиатеки в её порядке. Название компании берётся из описания файла (Alternative text). */
function logosFrom(files: CmsFile[] | null | undefined): Company['clients'] {
	return (files ?? []).flatMap((file) => {
		const image = toPicture(file);
		if (!image) return [];
		const id = file.name.replace(/\.[^.]+$/, '');
		// у исходных логотипов размер подправлен на глаз; новый файл рисуется по общему правилу
		const k = company.clients.find((c) => c.id === id)?.k;
		return [{ id, name: file.alternativeText ?? '', w: image.w, h: image.h, ...(k ? { k } : {}), image }];
	});
}

/* ——— страница списка статей и политика ——— */

type CmsTexts = Record<string, string | null | undefined>;

export function getArticlesPage(): Promise<Company['articlesPage']> {
	return cached('страница статей', loadArticlesPage, company.articlesPage);
}

async function loadArticlesPage(base: string): Promise<Company['articlesPage']> {
	const { data: c } = await cmsGet<{ data: CmsTexts }>(base, '/api/articles-page');
	const b = company.articlesPage;
	return {
		metaTitle: filled(c.metaTitle, b.metaTitle),
		metaDescription: filled(c.metaDescription, b.metaDescription),
		title: filled(c.title, b.title),
		lead: filled(c.lead, b.lead)
	};
}

export function getPolicy(): Promise<Policy> {
	return cached('политика', loadPolicy, policy);
}

async function loadPolicy(base: string): Promise<Policy> {
	const { data: c } = await cmsGet<{ data: CmsTexts }>(base, '/api/policy-page');
	return {
		metaTitle: filled(c.metaTitle, policy.metaTitle),
		// страница закрыта от поисковиков, описания для них в админке нет
		metaDescription: policy.metaDescription,
		title: filled(c.title, policy.title),
		body: c.body?.trim() ? textToHtml(c.body) : policy.body
	};
}

/* ——— о компании ——— */

export type About = { about: Company['about']; reviews: Company['reviews'] };

type CmsAbout = {
	metaTitle?: string | null;
	metaDescription?: string | null;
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
	valuesTitle?: string | null;
	values?: Point[];
	reviewsTitle?: string | null;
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
			metaTitle: filled(c.metaTitle, b.metaTitle),
			metaDescription: filled(c.metaDescription, b.metaDescription),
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
			valuesTitle: filled(c.valuesTitle, b.valuesTitle),
			values: points(c.values),
			reviewsTitle: filled(c.reviewsTitle, b.reviewsTitle)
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
