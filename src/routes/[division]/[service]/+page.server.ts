import { error } from '@sveltejs/kit';
import { divisionById, serviceByPath, servicesOf } from '#lib/content/site.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const service = serviceByPath(`${params.division}/${params.service}`);
	if (!service) error(404, 'Страница не найдена');
	const division = divisionById[service.division];
	return {
		service,
		division: { id: division.id, path: division.path, sign: division.sign, phone: division.phone },
		siblings: servicesOf(service.division)
			.filter((s) => s.path !== service.path)
			.map(({ path, navTitle, navNote }) => ({ path, title: navTitle, note: navNote }))
	};
};
