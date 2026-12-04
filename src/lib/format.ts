/** Телефон в формате ссылки tel: */
export function tel(phone: string): string {
	const digits = phone.replace(/\D/g, '');
	if (digits.startsWith('8800')) return `tel:${digits}`;
	return `tel:+${digits.replace(/^8/, '7')}`;
}

/** Неразрывные пробелы после коротких предлогов, перед тире и между числом и единицей. */
export function nbsp(text: string): string {
	return text
		.replace(/(^|[\s(«])([а-яёА-ЯЁ]{1,2})\s+(?=\S)/g, '$1$2\u00a0')
		.replace(/\s+—/g, '\u00a0—')
		.replace(/(\d)\s+(т|м|км|кг|м³|₽|млн|тонн|тонны|тонна|европаллет|паллет)(?=[\s.,;:)]|$)/g, '$1\u00a0$2');
}
