import { company, nav, type Nav } from '#lib/content/site.ts';
import type { DivisionId } from '#lib/content/types.ts';
import { tel } from '#lib/format.ts';
import { cached, cmsGet } from './cms.ts';

/**
 * Навигация для шапки, подвала и формы с контактами из админки (раздел «Контакты»):
 * общая линия, почта, адрес, соцсети и прямые линии направлений. Без CMS_URL всё из company.ts и divisions.ts.
 */

type Link = { label: string; href: string };
type CmsContacts = {
	phone: string;
	email: string;
	address: string;
	metro?: string | null;
	socials?: Link[];
	divisions?: { division: string; phone?: string | null; email?: string | null; messengers?: Link[] }[];
};

const DIVISION_IDS: Record<string, DivisionId> = { Межгород: 'mezhgorod', Негабарит: 'negabarit', Город: 'gorod' };

const links = (list: Link[] | undefined) => (list ?? []).map(({ label, href }) => ({ label, href }));
const orUndefined = (v: string | null | undefined) => (v ? v : undefined);

export function getNav(): Promise<Nav> {
	return cached('контакты', loadNav, nav);
}

async function loadNav(base: string): Promise<Nav> {
	const query = new URLSearchParams({
		'populate[socials]': 'true',
		'populate[divisions][populate][messengers]': 'true'
	});
	const { data: c } = await cmsGet<{ data: CmsContacts }>(base, `/api/contact?${query}`);
	const lines = new Map((c.divisions ?? []).map((d) => [DIVISION_IDS[d.division], d]));
	return {
		...nav,
		company: {
			name: company.name,
			phone: c.phone,
			phoneHref: tel(c.phone),
			email: c.email,
			address: c.address,
			metro: c.metro ?? '',
			socials: links(c.socials)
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
}
