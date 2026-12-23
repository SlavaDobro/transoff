import { json } from '@sveltejs/kit';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { phoneError } from '#lib/phone.ts';
import { saveLead } from '#lib/server/leads.ts';
import { spamReasons } from '#lib/server/spam.ts';
import { UTM_KEYS } from '#lib/utm.ts';
import type { RequestHandler } from './$types';

/*
  Приём заявок с формы. Куда отправлять, задаётся переменными окружения:
    TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID — сообщение в Telegram;
    LEAD_WEBHOOK_URL — POST с JSON в CRM или другой сервис;
    CMS_URL — раздел «Заявка» в админке Strapi.
  Каждая заявка дополнительно пишется в файл LEADS_FILE (по умолчанию data/leads.jsonl),
  чтобы ничего не потерялось, если внешний сервис недоступен.
  Заявка, похожая на спам, остаётся в файле и в админке с пометкой, а в CRM и Telegram не уходит.
*/

const SIGN: Record<string, string> = { mezhgorod: 'Межгород', negabarit: 'Негабарит', gorod: 'Город' };
const CONTACT: Record<string, string> = { call: 'звонок', whatsapp: 'WhatsApp', telegram: 'Telegram', max: 'MAX' };
const clean = (value: unknown, max = 300) =>
	typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Заявки принимает только живой сервер. */
export const prerender = false;

export const POST: RequestHandler = async ({ request }) => {
	let body: Record<string, unknown>;
	try {
		body = await request.json();
	} catch {
		return json({ ok: false, error: 'Некорректный запрос' }, { status: 400 });
	}

	// поле-ловушка заполняют только боты; отвечаем успехом и ничего не сохраняем
	if (clean(body.website)) return json({ ok: true });

	const lead = {
		kind: body.kind === 'quick' ? 'quick' : 'full',
		division: clean(body.division, 20),
		from: clean(body.from),
		to: clean(body.to),
		cargo: clean(body.cargo),
		mass: clean(body.mass, 40),
		dims: clean(body.dims, 80),
		date: /^\d{4}-\d{2}-\d{2}$/.test(clean(body.date, 10)) ? clean(body.date, 10) : '',
		details: clean(body.details, 1000),
		name: clean(body.name, 120),
		company: clean(body.company),
		phone: clean(body.phone, 40),
		contact: CONTACT[clean(body.contact, 20)] ? clean(body.contact, 20) : 'call',
		page: clean(body.page, 200),
		utm_source: clean(body.utm_source),
		utm_medium: clean(body.utm_medium),
		utm_campaign: clean(body.utm_campaign),
		utm_content: clean(body.utm_content),
		utm_term: clean(body.utm_term),
		// номер сессии Calltouch: пусто, пока на сайте нет счётчика
		session_id: clean(body.session_id, 100),
		at: new Date().toISOString()
	};

	if (!lead.from || !lead.to || phoneError(lead.phone) || body.consent !== true) {
		return json({ ok: false, error: 'Заполните маршрут, телефон и согласие' }, { status: 422 });
	}

	const reasons = spamReasons(lead, body.took);
	if (reasons.length) console.info(`Подозрительная заявка от ${lead.at}, в CRM не отправлена: ${reasons.join(', ')}`);

	const file = process.env.LEADS_FILE ?? 'data/leads.jsonl';
	let stored = false;
	try {
		await mkdir(path.dirname(file), { recursive: true });
		await appendFile(file, JSON.stringify(reasons.length ? { ...lead, suspicious: reasons } : lead) + '\n', 'utf8');
		stored = true;
	} catch (error) {
		console.error('Не удалось записать заявку в файл', error);
	}

	const text = [
		`${lead.kind === 'quick' ? 'Быстрый расчёт' : 'Заявка'} с сайта: ${SIGN[lead.division] ?? 'направление не выбрано'}`,
		`Маршрут: ${lead.from} → ${lead.to}`,
		lead.cargo && `Груз: ${lead.cargo}`,
		lead.mass && `Масса: ${lead.mass} т`,
		lead.dims && `Габариты: ${lead.dims} м`,
		lead.date && `Погрузка: ${lead.date.split('-').reverse().join('.')}`,
		lead.details && `Подробности: ${lead.details}`,
		lead.name && `Имя: ${lead.name}`,
		lead.company && `Компания: ${lead.company}`,
		`Телефон: ${lead.phone}`,
		`Ответить: ${CONTACT[lead.contact]}`,
		`Страница: ${lead.page}`,
		...UTM_KEYS.map((key) => lead[key] && `${key}: ${lead[key]}`),
		lead.session_id && `Сессия Calltouch: ${lead.session_id}`
	]
		.filter(Boolean)
		.join('\n');

	// ответа админки посетитель не ждёт: копия уже в файле
	const inCms = saveLead(lead, reasons);

	const deliveries: Promise<Response>[] = [];
	const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, LEAD_WEBHOOK_URL } = process.env;
	if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID && !reasons.length) {
		deliveries.push(
			fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text })
			})
		);
	}
	if (LEAD_WEBHOOK_URL && !reasons.length) {
		deliveries.push(
			fetch(LEAD_WEBHOOK_URL, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(lead)
			})
		);
	}

	const results = await Promise.allSettled(deliveries);
	const delivered = results.some((r) => r.status === 'fulfilled' && r.value.ok);
	for (const r of results) {
		if (r.status === 'rejected') console.error('Заявка не доставлена', r.reason);
		else if (!r.value.ok) console.error('Заявка не доставлена, статус', r.value.status);
	}

	if (!delivered && !stored && !(await inCms)) {
		return json({ ok: false, error: 'Не удалось сохранить заявку' }, { status: 500 });
	}
	return json({ ok: true });
};
