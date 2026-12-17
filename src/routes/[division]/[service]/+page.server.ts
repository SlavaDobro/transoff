import { error } from '@sveltejs/kit';
import { divisionById } from '#lib/content/site.ts';
import { getNav } from '#lib/server/contacts.ts';
import { getServicesOf } from '#lib/server/services.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const division = Object.values(divisionById).find((d) => d.path === params.division);
	if (!division) error(404, 'Страница не найдена');
	const siblings = await getServicesOf(division.id);
	const service = siblings.find((s) => s.path === `${params.division}/${params.service}`);
	if (!service) error(404, 'Страница не найдена');
	// прямая линия направления из раздела «Контакты» админки
	const line = (await getNav()).divisions.find((d) => d.id === division.id);
	return {
		service,
		division: { id: division.id, path: division.path, sign: division.sign, phone: line?.phone },
		siblings: siblings
			.filter((s) => s.path !== service.path)
			.map(({ path, navTitle, navNote }) => ({ path, title: navTitle, note: navNote }))
	};
};
