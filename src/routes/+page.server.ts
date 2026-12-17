import { company, divisionById } from '#lib/content/site.ts';
import { getArticles } from '#lib/server/articles.ts';
import type { Section } from '#lib/content/types.ts';
import type { PageServerLoad } from './$types';

/** Раздел со страницы Межгорода по заголовку. Если заголовок там поменяли, падаем сразу, а не показываем пустой блок. */
const pick = <T extends Section['type']>(title: string, type: T) => {
	const section = divisionById.mezhgorod.sections.find((s) => s.type === type && s.title === title);
	if (!section) throw new Error(`На странице Межгорода нет раздела «${title}» (${type}): обновите заголовок в +page.server.ts`);
	return section as Extract<Section, { type: T }>;
};

/** Статьи берутся из админки, поэтому на сервере страница собирается при запросе. Демо на Pages по-прежнему готовым HTML. */
export const prerender = __DEMO__;

export const load: PageServerLoad = async () => ({
	stats: company.stats,
	advantages: company.advantages,
	steps: pick('Как начинаем работу', 'steps').items,
	perks: pick('Что вы получаете', 'list').items,
	articles: (await getArticles()).slice(0, 3).map(({ slug, title, category, dateLabel, date, lead }) => ({
		slug,
		title,
		category,
		dateLabel,
		date,
		lead
	}))
});
