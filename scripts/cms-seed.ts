/**
 * Выгружает тексты сайта из src/lib/content в cms/seed/content.json, из которого
 * cms/scripts/import-content.js заполняет пустые разделы админки и новые поля уже заполненных. В ключе media список фото сайта
 * (пути в static/, подписи, точки фокуса): тот же скрипт кладёт их в медиатеку.
 * Запуск из корня репозитория:
 *   npx esbuild scripts/cms-seed.ts --bundle --platform=node --format=esm --log-level=error | node --input-type=module > cms/seed/content.json
 */
import { company } from '#lib/content/company.ts';
import { policy } from '#lib/content/policy.ts';
import { divisions } from '#lib/content/divisions.ts';
import { services } from '#lib/content/services.ts';
import { DIVISION_BLOCKS } from '#lib/content/division-blocks.ts';
import { aboutShots, gorodShots, mezhgorodShots, type FleetShot } from '#lib/content/fleet.ts';
import type { DivisionId, Section, VehicleId } from '#lib/content/types.ts';

const DIVISIONS: Record<DivisionId, string> = { mezhgorod: 'Межгород', negabarit: 'Негабарит', gorod: 'Город' };
const VEHICLES: Record<VehicleId, string> = {
	gazel: 'Газель',
	five: 'Пятитонник',
	euro: 'Еврофура',
	sbor: 'Сборный рейс',
	tral: 'Трал'
};

/** Раздел страницы в виде блока админки: списки строк хранятся текстом, по строке на пункт. */
function section(s: Section) {
	const intro = 'intro' in s ? (s.intro ?? null) : null;
	switch (s.type) {
		case 'text':
			return { __component: 'sections.text', title: s.title, paragraphs: s.paragraphs.join('\n\n') };
		case 'list':
		case 'steps':
			return {
				__component: `sections.${s.type}`,
				title: s.title,
				intro,
				items: s.items.map((i) => ({ title: i.title ?? null, text: i.text }))
			};
		case 'table':
			return {
				__component: 'sections.table',
				title: s.title,
				intro,
				head: s.head.join('\n'),
				rows: s.rows.map((r) => ({ cells: r.join('\n') })),
				note: s.note ?? null
			};
		case 'compare':
			return {
				__component: 'sections.compare',
				title: s.title,
				intro,
				leftTitle: s.left.title,
				leftItems: s.left.items.join('\n'),
				rightTitle: s.right.title,
				rightItems: s.right.items.join('\n'),
				note: s.note ?? null
			};
	}
}

/** Страница направления: общие поля и разделы по именам блоков из division-blocks.ts. */
function divisionPage(id: DivisionId) {
	const d = divisions.find((x) => x.id === id)!;
	const blocks = DIVISION_BLOCKS[id];
	if (blocks.length !== d.sections.length) throw new Error(`${id}: в division-blocks.ts ${blocks.length} блоков, в divisions.ts ${d.sections.length} разделов`);
	return {
		title: d.title,
		lead: d.lead,
		metaTitle: d.metaTitle,
		metaDescription: d.metaDescription,
		points: d.points.join('\n'),
		...Object.fromEntries(
			blocks.map((name, i) => {
				// одиночный блок, не динамическая зона: тип задан схемой, __component не нужен
				const { __component: _c, ...block } = section(d.sections[i]);
				return [name, block];
			})
		),
		faq: (d.faq ?? []).map(({ q, a }) => ({ question: q, answer: a }))
	};
}

const about = company.about;
const home = company.home;

/** «65% 30%» из кода в точку фокуса медиатеки. */
function focalPoint(focus: string | undefined) {
	if (!focus) return null;
	const [x, y] = focus.split(' ').map(parseFloat);
	return { x, y };
}

/** Кадры ленты автопарка: самый крупный файл из static/fleet и подписи. */
const fleetPhotos = (shots: FleetShot[]) => shots.map((s) => ({ file: `/fleet/${s.name}-840.webp`, caption: s.caption, alt: s.alt }));

const seed = {
	contact: {
		phone: company.phone,
		email: company.email,
		address: company.address,
		metro: company.metro,
		socials: company.socials.map(({ label, href }) => ({ label, href })),
		footerText: company.tagline,
		divisions: divisions.map((d) => ({
			division: DIVISIONS[d.id],
			phone: d.phone ?? null,
			email: d.email ?? null,
			messengers: (d.messengers ?? []).map(({ label, href }) => ({ label, href }))
		})),
		lead: company.contactsPage.lead,
		directText: company.contactsPage.directText,
		metaTitle: company.contactsPage.metaTitle
	},
	vacancies: {
		lead: company.vacancies.lead,
		items: company.vacancies.items.map(({ title, text }) => ({ title, text })),
		contact: company.vacancies.contact ?? null,
		metaTitle: company.vacancies.metaTitle
	},
	home: {
		heroTitle: home.hero.title.join('\n'),
		heroSubtitle: home.hero.subtitle,
		heroMezhgorod: home.hero.tabs.mezhgorod,
		heroNegabarit: home.hero.tabs.negabarit,
		heroGorod: home.hero.tabs.gorod,
		heroFacts: home.hero.facts.map(({ value, label }) => ({ value, label })),
		fitTitle: home.fit.title,
		fitText: home.fit.text,
		directionsTitle: home.directions.title,
		directionMezhgorod: home.directions.rows.mezhgorod,
		directionNegabarit: home.directions.rows.negabarit,
		directionGorod: home.directions.rows.gorod,
		advantagesTitle: home.advantagesTitle,
		stats: company.stats.map(({ value, label }) => ({ value, label })),
		advantages: company.advantages.map(({ title, text }) => ({ title, text })),
		clientsTitle: home.clientsTitle,
		processTitle: home.processTitle,
		perksTitle: home.perksTitle,
		articlesTitle: home.articlesTitle,
		metaTitle: home.metaTitle,
		metaDescription: home.metaDescription
	},
	articlesPage: {
		title: company.articlesPage.title,
		lead: company.articlesPage.lead,
		metaTitle: company.articlesPage.metaTitle,
		metaDescription: company.articlesPage.metaDescription
	},
	policyPage: { title: policy.title, body: policy.body, metaTitle: policy.metaTitle },
	about: {
		lead: about.lead,
		title: about.title,
		intro: about.intro.join('\n\n'),
		ceoName: about.ceo.name,
		ceoRole: about.ceo.role,
		ceoQuote: about.ceo.quote,
		ceoTelegramLabel: about.ceo.telegram.label,
		ceoTelegramHref: about.ceo.telegram.href,
		cultureTitle: about.culture.title,
		cultureText: about.culture.text,
		cultureItems: about.culture.items.map(({ title, text }) => ({ title, text })),
		articlesTitle: about.articles.title,
		monthTitle: about.month.title,
		monthText: about.month.text,
		monthFacts: about.month.facts.join('\n'),
		fleetTitle: about.fleet.title,
		valuesTitle: about.valuesTitle,
		values: about.values.map(({ title, text }) => ({ title, text })),
		reviewsTitle: about.reviewsTitle,
		reviews: company.reviews.map(({ name, text }) => ({ name, text })),
		metaTitle: about.metaTitle,
		metaDescription: about.metaDescription
	},
	mezhgorod: divisionPage('mezhgorod'),
	negabarit: divisionPage('negabarit'),
	gorod: divisionPage('gorod'),
	services: services.map((s, i) => ({
		navTitle: s.navTitle,
		division: DIVISIONS[s.division],
		slug: s.path.split('/')[1],
		position: (i + 1) * 10,
		navNote: s.navNote,
		title: s.title,
		lead: s.lead,
		metaTitle: s.metaTitle,
		metaDescription: s.metaDescription,
		vehicle: s.vehicle ? VEHICLES[s.vehicle] : null,
		specs: (s.specs ?? []).map(({ label, value }) => ({ label, value })),
		sections: s.sections.map(section),
		faq: (s.faq ?? []).map(({ q, a }) => ({ question: q, answer: a }))
	})),
	// фото: file это путь на сайте (папка static/), берётся самый крупный размер, остальные нарежет Strapi
	media: {
		// логотипы клиентов: название компании уходит в описание файла
		home: { clientLogos: company.clients.map(({ id, name }) => ({ file: `/clients/${id}.webp`, alt: name })) },
		about: {
			ceoPhoto: { file: '/team/anton-shaulov-krug-400.webp', alt: about.ceo.photoAlt },
			culturePhotos: about.culture.items.map(({ photo, alt, focus }) => ({
				file: `/culture/${photo}-1200.webp`,
				alt,
				focalPoint: focalPoint(focus)
			})),
			pinnedArticles: about.articles.pinned.map(({ slug, photo, alt, focus }) => ({
				slug,
				cover: { file: `/articles/${photo}-1600.webp`, alt, focalPoint: focalPoint(focus) }
			})),
			fleetPhotos: fleetPhotos(aboutShots)
		},
		mezhgorod: { fleetPhotos: fleetPhotos(mezhgorodShots) },
		gorod: { fleetPhotos: fleetPhotos(gorodShots) }
	}
};
console.log(JSON.stringify(seed, null, 2));
