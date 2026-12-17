import { divisionById, services as bundled } from '#lib/content/site.ts';
import type { DivisionId, Faq, Section, Service, Spec, VehicleId } from '#lib/content/types.ts';
import { cached, cmsGet, DIVISION_IDS } from './cms.ts';

/**
 * Страницы услуг: на сервере из админки (раздел «Услуга»), без CMS_URL из services.ts.
 * Старые адреса для редиректов (legacy) остаются в services.ts: сотрудникам их править незачем.
 */

const VEHICLE_IDS: Record<string, VehicleId> = {
	Газель: 'gazel',
	Пятитонник: 'five',
	Еврофура: 'euro',
	'Сборный рейс': 'sbor',
	Трал: 'tral'
};

type CmsItem = { title?: string | null; text: string };
export type CmsSection =
	| { __component: 'sections.text'; title: string; paragraphs: string }
	| { __component: 'sections.list' | 'sections.steps'; title: string; intro?: string | null; items?: CmsItem[] }
	| { __component: 'sections.table'; title: string; intro?: string | null; head: string; rows?: { cells: string }[]; note?: string | null }
	| {
			__component: 'sections.compare';
			title: string;
			intro?: string | null;
			leftTitle: string;
			leftItems: string;
			rightTitle: string;
			rightItems: string;
			note?: string | null;
	  };
type CmsService = {
	navTitle: string;
	division: string;
	slug: string;
	navNote: string;
	title: string;
	lead: string;
	metaTitle: string;
	metaDescription: string;
	vehicle?: string | null;
	specs?: Spec[];
	sections?: CmsSection[];
	faq?: { question: string; answer: string }[];
};

export function getServices(): Promise<Service[]> {
	return cached('услуги', fetchAll, bundled.map(canonical));
}

export async function getServicesOf(id: DivisionId): Promise<Service[]> {
	return (await getServices()).filter((s) => s.division === id);
}

async function fetchAll(base: string): Promise<Service[]> {
	const list: Service[] = [];
	for (let page = 1; ; page++) {
		const query = new URLSearchParams({
			'sort[0]': 'position:asc',
			'sort[1]': 'createdAt:asc',
			'pagination[page]': String(page),
			'pagination[pageSize]': '100',
			'populate[specs]': 'true',
			'populate[faq]': 'true',
			'populate[sections][populate]': '*'
		});
		const json = await cmsGet<{ data: CmsService[]; meta: { pagination: { pageCount: number } } }>(base, `/api/services?${query}`);
		for (const c of json.data) {
			const s = toService(c);
			if (s) list.push(s);
		}
		if (page >= json.meta.pagination.pageCount) return list;
	}
}

function toService(c: CmsService): Service | undefined {
	const division = DIVISION_IDS[c.division];
	if (!division) return undefined;
	const path = `${divisionById[division].path}/${c.slug}`;
	return canonical({
		path,
		division,
		navTitle: c.navTitle,
		navNote: c.navNote,
		title: c.title,
		metaTitle: c.metaTitle,
		metaDescription: c.metaDescription,
		lead: c.lead,
		vehicle: c.vehicle ? VEHICLE_IDS[c.vehicle] : undefined,
		specs: (c.specs ?? []).map(({ label, value }) => ({ label, value })),
		sections: (c.sections ?? []).map(toSection).filter((s) => s !== undefined),
		faq: (c.faq ?? []).map(({ question, answer }): Faq => ({ q: question, a: answer })),
		legacy: bundled.find((b) => b.path === path)?.legacy
	});
}

/** Строки текстового поля: по пункту на строку, пустые строки пропускаются. */
export const lines = (v: string | null | undefined) => (v ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
/** Абзацы: разделены пустой строкой, переносы внутри абзаца становятся пробелами. */
export const paragraphs = (v: string | null | undefined) =>
	(v ?? '').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
const opt = <K extends string>(key: K, v: string | null | undefined) => (v ? { [key]: v } : {}) as { [P in K]?: string };

/** Блок раздела из админки → раздел страницы. Блок, которого сайт не знает, пропускается. */
export function toSection(c: CmsSection): Section | undefined {
	switch (c.__component) {
		case 'sections.text':
			return { type: 'text', title: c.title, paragraphs: paragraphs(c.paragraphs) };
		case 'sections.list':
			return {
				type: 'list',
				title: c.title,
				...opt('intro', c.intro),
				items: (c.items ?? []).map((i) => ({ ...opt('title', i.title), text: i.text }))
			};
		case 'sections.steps':
			return {
				type: 'steps',
				title: c.title,
				...opt('intro', c.intro),
				items: (c.items ?? []).map((i) => ({ title: i.title ?? '', text: i.text }))
			};
		case 'sections.table':
			return {
				type: 'table',
				title: c.title,
				...opt('intro', c.intro),
				head: lines(c.head),
				rows: (c.rows ?? []).map((r) => lines(r.cells)),
				...opt('note', c.note)
			};
		case 'sections.compare':
			return {
				type: 'compare',
				title: c.title,
				...opt('intro', c.intro),
				left: { title: c.leftTitle, items: lines(c.leftItems) },
				right: { title: c.rightTitle, items: lines(c.rightItems) },
				...opt('note', c.note)
			};
		default:
			return undefined;
	}
}

/**
 * Один порядок полей и без пустых необязательных: и данные из админки, и запасные из файла
 * попадают в страницу одинаково (SvelteKit встраивает их в HTML).
 */
function canonical(s: Service): Service {
	return {
		path: s.path,
		division: s.division,
		navTitle: s.navTitle,
		navNote: s.navNote,
		title: s.title,
		metaTitle: s.metaTitle,
		metaDescription: s.metaDescription,
		lead: s.lead,
		...(s.vehicle ? { vehicle: s.vehicle } : {}),
		...(s.specs?.length ? { specs: s.specs } : {}),
		sections: s.sections,
		...(s.faq?.length ? { faq: s.faq } : {}),
		...(s.legacy?.length ? { legacy: s.legacy } : {})
	};
}
