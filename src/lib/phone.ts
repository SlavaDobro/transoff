/*
  Проверка телефона в заявке, одна для формы и для сервера.
  Российский и казахстанский номер: 11 цифр с 7 или 8 либо 10 цифр без кода страны.
  Номер другой страны: от 10 до 15 цифр, начинается с +, с 00 или сразу с кода страны.
*/
const SHORT = 'Введите номер целиком, вместе с кодом: +7 (900) 000-00-00';
const WRONG = 'Проверьте номер: +7 (900) 000-00-00. Номер другой страны начните с +';

/** Цифры номера без добавочного («доб. 12») и без кода выхода за границу (00, 8-10). */
function parse(raw: string): { digits: string; plus: boolean } {
	const main = raw.split(/доб|вн|ext|#|,|;/i)[0].trim();
	let digits = main.replace(/\D/g, '');
	let plus = main.startsWith('+');
	const exit = plus ? null : digits.match(/^(00|810)(?=\d{10})/);
	if (exit) {
		digits = digits.slice(exit[0].length);
		plus = true;
	}
	return { digits, plus };
}

/** Текст ошибки или пустая строка, если номер похож на настоящий. */
export function phoneError(raw: string): string {
	const { digits, plus } = parse(raw);
	if (digits.length < 10) return SHORT;
	if (digits.length > 15) return WRONG;
	if (digits[0] === '7' || (digits[0] === '8' && !plus)) {
		if (digits.length === 10 && !plus) return '';
		return /^[78][3-9]\d{9}$/.test(digits) ? '' : WRONG;
	}
	return '';
}

/** Российский номер приводим к виду +7 (900) 000-00-00, остальные оставляем как есть. */
export function formatPhone(raw: string): string {
	const { digits, plus } = parse(raw);
	if (raw.replace(/\D/g, '') !== digits) return raw;
	let d = digits;
	if (/^7[3-9]\d{9}$/.test(d) || (!plus && /^8[3-9]\d{9}$/.test(d))) d = d.slice(1);
	else if (plus || d.length !== 10) return raw;
	return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
}
