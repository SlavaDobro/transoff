import { company, nav, type Nav } from '#lib/content/site.ts';
import type { Company } from '#lib/content/company.ts';
import { tel } from '#lib/format.ts';
import { cached, cmsGet, filled, DIVISION_IDS } from './cms.ts';
import { getServices } from './services.ts';
import { getDivision } from './pages.ts';

/**
 * Навигация для шапки, подвала и формы. Из админки: контакты (общая линия, почта, адрес, соцсети,
 * прямые линии направлений), список услуг, подписи и пункты направлений. Без CMS_URL всё из файлов src/lib/content.
 * Из того же раздела «Контакты» строка в подвале и тексты страницы «Контакты».
 */

type Link = { label: string; href: string };
type CmsContacts = {
	phone: string;
	email: string;
	address: string;
	metro?: string | null;
	socials?: Link[];
	divisions?: { division: string; phone?: string | null; email?: string | null; messengers?: Link[] }[];
	footerText?: string | null;
	metaTitle?: string | null;
	lead?: string | null;
	directText?: string | null;
};

type Contacts = { nav: Nav; page: Company['contactsPage'] };
const contacts = () => cached<Contacts>('контакты', loadContacts, { nav, page: company.contactsPage });

/** Тексты страницы «Контакты». */
export const getContactsPage = async () => (await contacts()).page;

const links = (list: Link[] | undefined) => (list ?? []).map(({ label, href }) => ({ label, href }));
const orUndefined = (v: string | null | undefined) => (v ? v : undefined);

export async function getNav(): Promise<Nav> {
	const [{ nav: withContacts }, services, ...texts] = await Promise.all([
		contacts(),
		getServices(),
		...nav.divisions.map((d) => getDivision(d.id))
	]);
	return {
		// подпись и пункты направления в меню из страницы направления в админке
		divisions: withContacts.divisions.map((d, i) => ({ ...d, lead: texts[i].lead, points: texts[i].points })),
		services: services.map((s) => ({
			path: s.path,
			division: s.division,
			title: s.navTitle,
			note: s.navNote,
			vehicle: s.vehicle
		})),
		company: withContacts.company,
		links: withContacts.links
	};
}

async function loadContacts(base: string): Promise<Contacts> {
	const query = new URLSearchParams({
		'populate[socials]': 'true',
		'populate[divisions][populate][messengers]': 'true'
	});
	const { data: c } = await cmsGet<{ data: CmsContacts }>(base, `/api/contact?${query}`);
	const lines = new Map((c.divisions ?? []).map((d) => [DIVISION_IDS[d.division], d]));
	const page = company.contactsPage;
	const withContacts: Nav = {
		...nav,
		company: {
			name: company.name,
			phone: c.phone,
			phoneHref: tel(c.phone),
			email: c.email,
			address: c.address,
			metro: c.metro ?? '',
			socials: links(c.socials),
			tagline: filled(c.footerText, company.tagline)
		},
		divisions: nav.divisions.map((d) => {
			const line = lines.get(d.id);
			// направление, которого нет в админке, остаётся без прямой линии: звонят на общую
			const { phone: _p, email: _e, messengers: _m, ...rest } = d;
			if (!line) return rest;
			const messengers = links(line.messengers);
			return {
				...rest,
				phone: orUndefined(line.phone),
				email: orUndefined(line.email),
				messengers: messengers.length ? messengers : undefined
			};
		})
	};
	return {
		nav: withContacts,
		page: {
			metaTitle: filled(c.metaTitle, page.metaTitle),
			lead: filled(c.lead, page.lead),
			directText: filled(c.directText, page.directText)
		}
	};
}
