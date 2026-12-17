import { error } from '@sveltejs/kit';
import { divisions } from '#lib/content/site.ts';
import { getServicesOf } from '#lib/server/services.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const division = divisions.find((d) => d.path === params.division);
	if (!division) error(404, 'Страница не найдена');
	return {
		division,
		services: (await getServicesOf(division.id)).map(({ path, navTitle, navNote, vehicle, specs }) => ({
			path,
			title: navTitle,
			note: navNote,
			vehicle,
			specs: specs ?? []
		}))
	};
};
