import { error } from '@sveltejs/kit';
import { divisions, servicesOf } from '#lib/content/site.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const division = divisions.find((d) => d.path === params.division);
	if (!division) error(404, 'Страница не найдена');
	return {
		division,
		services: servicesOf(division.id).map(({ path, navTitle, navNote, vehicle, specs }) => ({
			path,
			title: navTitle,
			note: navNote,
			vehicle,
			specs: (specs ?? []).slice(0, 3)
		}))
	};
};
