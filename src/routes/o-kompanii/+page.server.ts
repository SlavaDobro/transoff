import { company } from '#lib/content/site.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	about: company.about,
	stats: company.stats,
	reviews: company.reviews
});
