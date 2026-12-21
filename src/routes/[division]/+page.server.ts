import { error } from '@sveltejs/kit';
import { divisions } from '#lib/content/site.ts';
import { getServicesOf } from '#lib/server/services.ts';
import { getNav } from '#lib/server/contacts.ts';
import { getDivision, withContacts } from '#lib/server/pages.ts';
import { getFleetShots } from '#lib/server/media.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const found = divisions.find((d) => d.path === params.division);
	if (!found) error(404, 'Страница не найдена');
	const [texts, nav, fleetShots] = await Promise.all([
		getDivision(found.id),
		getNav(),
		// лента фото машин есть у Межгорода и Города
		found.id === 'negabarit' ? undefined : getFleetShots(found.id)
	]);
	// тексты из страницы направления, прямая линия из раздела «Контакты»
	const division = withContacts(texts, nav.divisions.find((d) => d.id === found.id));
	return {
		division,
		// фото из админки; пока их там нет, страница берёт кадры из fleet.ts
		...(fleetShots ? { fleetShots } : {}),
		services: (await getServicesOf(division.id)).map(({ path, navTitle, navNote, vehicle, specs }) => ({
			path,
			title: navTitle,
			note: navNote,
			vehicle,
			specs: specs ?? []
		}))
	};
};
