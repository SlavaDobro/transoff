/**
 * Признаки спама в заявке. Заявку не отклоняем: с любым признаком она попадает в админку
 * с пометкой «Подозрительная», но не уходит в CRM и Telegram. Так ошибка фильтра не теряет клиента.
 */

/** Быстрее человек не откроет страницу и не заполнит маршрут, телефон и согласие. */
const MIN_FILL_MS = 3_000;

const LINK = /(?:https?:\/\/|www\.)\S+/gi;
/** Точка на карте или файл с заданием: такие ссылки присылают клиенты. */
const CLIENT_LINK =
	/^https?:\/\/(?:(?:[\w-]+\.)?yandex\.[a-z]+\/(?:maps|navi)|maps\.yandex\.[a-z]+|(?:[\w-]+\.)?2gis\.[a-z]+|(?:www\.)?google\.[a-z.]+\/maps|goo\.gl\/maps|maps\.app\.goo\.gl|disk\.yandex\.[a-z]+|cloud\.mail\.ru)(?:[/?#]|$)/i;
const MARKUP = /<\/?[a-z][^>]*>|\[\/?(?:url|link|img|b)\b[^\]]*\]/i;
const ADS =
	/казино|casino|ставк\S* на спорт|виагр|viagra|криптовалют|биткоин|bitcoin|crypto|порно(?![а-яё])|porn|(?:^|\s)seo(?:\s|-|$)|продвижени\S* (?:ваш\S* )?сайт|(?:быстр|л[её]гк)\S* заработ|микроза[йи]м/i;

type Fields = Record<'from' | 'to' | 'cargo' | 'details' | 'name' | 'company' | 'phone', string>;

/** Почему заявка похожа на спам. Пустой список: обычная заявка. took: сколько мс страница была открыта. */
export function spamReasons(lead: Fields, took: unknown): string[] {
	const reasons: string[] = [];
	if (typeof took !== 'number' || !Number.isFinite(took) || took < 0) reasons.push('отправлена не через форму сайта');
	else if (took < MIN_FILL_MS) reasons.push(`форма заполнена за ${(took / 1000).toFixed(1).replace('.', ',')} с`);

	const text = [lead.from, lead.to, lead.cargo, lead.details, lead.name, lead.company].join('\n');
	if ((text.match(LINK) ?? []).some((link) => !CLIENT_LINK.test(link))) reasons.push('ссылка в тексте');
	if (MARKUP.test(text)) reasons.push('код разметки в тексте');
	if (ADS.test(text)) reasons.push('рекламные слова');

	const tail = lead.phone.replace(/\D/g, '').slice(-10);
	if (/^(\d)\1{9}$/.test(tail) || /(?:0000000|1234567)$/.test(tail)) reasons.push('номер похож на выдуманный');
	return reasons;
}
