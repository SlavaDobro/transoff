import { company, type Company } from '#lib/content/company.ts';
import { cached, cmsGet, filled } from './cms.ts';

/** Страница вакансий: на сервере из админки (раздел «Вакансии»), без CMS_URL из company.ts. */

type CmsVacancies = { metaTitle?: string | null; lead: string; items?: { title: string; text: string }[]; contact?: string | null };

export function getVacancies(): Promise<Company['vacancies']> {
	return cached('вакансии', load, company.vacancies);
}

async function load(base: string): Promise<Company['vacancies']> {
	const { data: v } = await cmsGet<{ data: CmsVacancies }>(base, `/api/vacancies-page?populate[items]=true`);
	return {
		metaTitle: filled(v.metaTitle, company.vacancies.metaTitle),
		title: company.vacancies.title,
		lead: v.lead,
		items: (v.items ?? []).map(({ title, text }) => ({ title, text })),
		contact: v.contact || undefined
	};
}
