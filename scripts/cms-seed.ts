/**
 * Выгружает тексты сайта из src/lib/content в cms/seed/content.json, из которого
 * cms/scripts/import-content.js заполняет пустые разделы админки.
 * Запуск из корня репозитория:
 *   npx esbuild scripts/cms-seed.ts --bundle --platform=node --format=esm --log-level=error | node --input-type=module > cms/seed/content.json
 */
import { company } from '#lib/content/company.ts';
import { divisions } from '#lib/content/divisions.ts';
import { services } from '#lib/content/services.ts';
import type { DivisionId, Section, VehicleId } from '#lib/content/types.ts';

const DIVISIONS: Record<DivisionId, string> = { mezhgorod: 'Межгород', negabarit: 'Негабарит', gorod: 'Город' };
const VEHICLES: Record<VehicleId, string> = {
	gazel: 'Газель',
	five: 'Пятитонник',
	euro: 'Еврофура',
	sbor: 'Сборный рейс',
	tral: 'Трал'
};

/** Раздел страницы в виде блока админки: списки строк хранятся текстом, по строке на пункт. */
function section(s: Section) {
	const intro = 'intro' in s ? (s.intro ?? null) : null;
	switch (s.type) {
		case 'text':
			return { __component: 'sections.text', title: s.title, paragraphs: s.paragraphs.join('\n\n') };
		case 'list':
		case 'steps':
			return {
				__component: `sections.${s.type}`,
				title: s.title,
				intro,
				items: s.items.map((i) => ({ title: i.title ?? null, text: i.text }))
			};
		case 'table':
			return {
				__component: 'sections.table',
				title: s.title,
				intro,
				head: s.head.join('\n'),
				rows: s.rows.map((r) => ({ cells: r.join('\n') })),
				note: s.note ?? null
			};
		case 'compare':
			return {
				__component: 'sections.compare',
				title: s.title,
				intro,
				leftTitle: s.left.title,
				leftItems: s.left.items.join('\n'),
				rightTitle: s.right.title,
				rightItems: s.right.items.join('\n'),
				note: s.note ?? null
			};
	}
}

const seed = {
	contact: {
		phone: company.phone,
		email: company.email,
		address: company.address,
		metro: company.metro,
		socials: company.socials.map(({ label, href }) => ({ label, href })),
		divisions: divisions.map((d) => ({
			division: DIVISIONS[d.id],
			phone: d.phone ?? null,
			email: d.email ?? null,
			messengers: (d.messengers ?? []).map(({ label, href }) => ({ label, href }))
		}))
	},
	vacancies: {
		lead: company.vacancies.lead,
		items: company.vacancies.items.map(({ title, text }) => ({ title, text })),
		contact: company.vacancies.contact ?? null
	},
	services: services.map((s, i) => ({
		navTitle: s.navTitle,
		division: DIVISIONS[s.division],
		slug: s.path.split('/')[1],
		position: (i + 1) * 10,
		navNote: s.navNote,
		title: s.title,
		lead: s.lead,
		metaTitle: s.metaTitle,
		metaDescription: s.metaDescription,
		vehicle: s.vehicle ? VEHICLES[s.vehicle] : null,
		specs: (s.specs ?? []).map(({ label, value }) => ({ label, value })),
		sections: s.sections.map(section),
		faq: (s.faq ?? []).map(({ q, a }) => ({ question: q, answer: a }))
	}))
};
console.log(JSON.stringify(seed, null, 2));
