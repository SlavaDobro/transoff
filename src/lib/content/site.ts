import { company } from './company';
import { divisions } from './divisions';
import { services } from './services';
import rawArticles from './articles.json';
import type { Article, Division, DivisionId, Service, VehicleId } from './types';

export { company, divisions, services };

export const SITE_URL = 'https://transoff.ru';

export type ArticleEntry = Article & { related: string[] };
export const articles = rawArticles as ArticleEntry[];

export const divisionById = Object.fromEntries(divisions.map((d) => [d.id, d])) as Record<
	DivisionId,
	Division
>;

export function servicesOf(id: DivisionId): Service[] {
	return services.filter((s) => s.division === id);
}

export function serviceByPath(path: string): Service | undefined {
	return services.find((s) => s.path === path);
}

export function articleBySlug(slug: string): ArticleEntry | undefined {
	return articles.find((a) => a.slug === slug);
}

export const companyNav = [
	{ href: '/o-kompanii', label: 'О компании' },
	{ href: '/stati', label: 'Статьи' },
	{ href: '/vakansii', label: 'Вакансии' },
	{ href: '/kontakty', label: 'Контакты' }
];

/** Старые адреса трёх сайтов → новые. Используется для 301-редиректов. */
export const redirects: Record<string, string> = {
	'/perevozki': '/mezhgorod',
	'/oversized-cargo': '/negabarit',
	'/about': '/o-kompanii',
	'/contacts': '/kontakty',
	'/vacancy': '/vakansii',
	'/policy': '/politika',
	'/privacy': '/politika',
	// адреса отдельного сайта негабарита
	'/perevozka-tekhniki': '/negabarit/perevozka-tehniki',
	'/perevozka-oborudovaniya': '/negabarit/perevozka-oborudovaniya',
	'/razresheniya-i-soprovozhdenie': '/negabarit/razresheniya-i-soprovozhdenie',
	'/stoimost': '/negabarit/stoimost',
	'/dostavka-na-mestorozhdeniya': '/negabarit/dostavka-na-mestorozhdeniya',
	...Object.fromEntries(
		services.flatMap((s) => (s.legacy ?? []).map((old) => [old, '/' + s.path] as const))
	)
};

/** Лёгкая навигация для шапки, подвала и формы. Полные тексты страниц в браузер не уходят. */
export type Nav = {
	divisions: {
		id: DivisionId;
		path: string;
		sign: string;
		lead: string;
		points: string[];
		phone?: string;
		email?: string;
		messengers?: { label: string; href: string }[];
	}[];
	services: { path: string; division: DivisionId; title: string; note: string; vehicle?: VehicleId }[];
	company: Pick<typeof company, 'name' | 'phone' | 'phoneHref' | 'email' | 'address' | 'metro' | 'socials' | 'sales'>;
	links: { href: string; label: string }[];
};

export const nav: Nav = {
	divisions: divisions.map(({ id, path, sign, lead, points, phone, email, messengers }) => ({
		id,
		path,
		sign,
		lead,
		points,
		phone,
		email,
		messengers
	})),
	services: services.map((s) => ({
		path: s.path,
		division: s.division,
		title: s.navTitle,
		note: s.navNote,
		vehicle: s.vehicle
	})),
	company: {
		name: company.name,
		phone: company.phone,
		phoneHref: company.phoneHref,
		email: company.email,
		address: company.address,
		metro: company.metro,
		socials: company.socials,
		sales: company.sales
	},
	links: companyNav
};
