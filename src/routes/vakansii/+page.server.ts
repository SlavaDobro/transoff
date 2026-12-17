import { getVacancies } from '#lib/server/vacancies.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ vacancies: await getVacancies() });
