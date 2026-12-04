import { company } from '#lib/content/site.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ vacancies: company.vacancies });
