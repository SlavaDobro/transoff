/**
 * Запись заявки в админку Strapi, раздел «Заявка». Без CMS_URL ничего не делает.
 * Если админка не ответила (например, перезапускается при обновлении), запись повторяется позже,
 * посетитель этого не ждёт. Копия каждой заявки в любом случае лежит в файле LEADS_FILE.
 */
import { cmsUrl, DIVISION_IDS } from './cms.ts';

const TIMEOUT_MS = 5_000;
const RETRY_MS = [15_000, 60_000, 180_000, 600_000];

const DIVISIONS = Object.fromEntries(Object.entries(DIVISION_IDS).map(([title, id]) => [id, title]));
const CONTACTS: Record<string, string> = { call: 'Звонок', whatsapp: 'WhatsApp', telegram: 'Telegram', max: 'MAX' };

/** Несуществующую дату (31 февраля) база не примет, и вся заявка не попала бы в админку. */
function realDate(date: string): string | null {
	const d = new Date(`${date}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(date) ? date : null;
}

async function post(base: string, data: Record<string, string | null>) {
	const res = await fetch(`${base}/api/leads`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ data }),
		signal: AbortSignal.timeout(TIMEOUT_MS)
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/** true, если заявка уже в админке. Ошибку не бросает. */
export async function saveLead(lead: Record<string, string>, reasons: string[] = []): Promise<boolean> {
	const base = cmsUrl();
	if (!base) return false;
	const data: Record<string, string | null> = {
		...lead,
		kind: lead.kind === 'quick' ? 'Быстрый расчёт' : 'Подробная заявка',
		division: DIVISIONS[lead.division] ?? null,
		contact: CONTACTS[lead.contact] ?? null,
		date: lead.date ? realDate(lead.date) : null,
		verdict: reasons.length ? 'Подозрительная' : 'Обычная',
		reasons: reasons.join(', ')
	};
	const attempt = async (n: number): Promise<boolean> => {
		try {
			await post(base, data);
			return true;
		} catch (error) {
			const wait = RETRY_MS[n];
			console.error(`[cms] заявка от ${lead.at} не записана в админку (${error}), ${wait ? `повтор через ${wait / 1000} с` : 'она осталась в файле заявок'}`);
			if (wait) setTimeout(() => attempt(n + 1), wait).unref();
			return false;
		}
	};
	return attempt(0);
}
