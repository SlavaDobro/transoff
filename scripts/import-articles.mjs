// Переносит статьи со старого сайта (сохранённые HTML-страницы Tilda) в src/lib/content/articles.json.
// Запуск: node scripts/import-articles.mjs <папка с файлами m-stati__*.html>
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('Укажите папку с сохранёнными страницами статей');

/** Старые адреса услуг → новые. */
const LINKS = {
	'/truck': '/mezhgorod/evrofura',
	'/5-tons': '/mezhgorod/5-tonn',
	'/1-5-tons': '/mezhgorod/1-5-tonny',
	'/consolidated-cargo': '/mezhgorod/sbornye-gruzy',
	'/oversized-cargo': '/negabarit',
	'/perevozki': '/mezhgorod',
	'/about': '/o-kompanii',
	'/contacts': '/kontakty',
	'/vacancy': '/vakansii'
};
const NEG = {
	'': '/negabarit',
	'perevozka-tekhniki': '/negabarit/perevozka-tehniki',
	'perevozka-oborudovaniya': '/negabarit/perevozka-oborudovaniya',
	'razresheniya-i-soprovozhdenie': '/negabarit/razresheniya-i-soprovozhdenie',
	stoimost: '/negabarit/stoimost',
	'dostavka-na-mestorozhdeniya': '/negabarit/dostavka-na-mestorozhdeniya'
};
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const decode = (s) =>
	s
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&laquo;/g, '«')
		.replace(/&raquo;/g, '»')
		.replace(/&mdash;/g, '—')
		.replace(/&ndash;/g, '–')
		.replace(/&#(\d+);/g, (_, c) => String.fromCodePoint(+c));
const text = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

/** Вырезает блок <div class="name">…</div> с учётом вложенных div. */
function cutDiv(html, className, replacer = () => '') {
	const open = new RegExp(`<div class="${className}"[^>]*>`);
	for (;;) {
		const m = open.exec(html);
		if (!m) return html;
		let depth = 1;
		const re = /<div\b[^>]*>|<\/div>/g;
		re.lastIndex = m.index + m[0].length;
		let end = -1;
		for (let t; (t = re.exec(html)); ) {
			depth += t[0] === '</div>' ? -1 : 1;
			if (depth === 0) {
				end = re.lastIndex;
				break;
			}
		}
		if (end < 0) return html;
		const inner = html.slice(m.index + m[0].length, end - 6);
		html = html.slice(0, m.index) + replacer(inner) + html.slice(end);
	}
}

function rewriteHref(href) {
	const neg = href.match(/^https?:\/\/transoff-negabarit\.online\/?([^/#?]*)\/?(#.*)?$/);
	if (neg) return NEG[neg[1]] ?? '/negabarit';
	let h = href.replace(/^https?:\/\/(www\.)?transoff\.ru/, '') || '/';
	const [p, hash = ''] = h.split('#');
	const clean = p.replace(/\/$/, '') || '/';
	if (LINKS[clean]) return LINKS[clean] + (hash ? '#' + hash : '');
	return h;
}

const articles = [];
for (const file of fs.readdirSync(dir).filter((f) => /^m-stati__.+\.html$/.test(f)).sort()) {
	const slug = file.replace(/^m-stati__/, '').replace(/\.html$/, '');
	const html = fs.readFileSync(path.join(dir, file), 'utf8');

	const head = html.match(/<header class="transoff-journal__wrap transoff-journal__article-head">([\s\S]*?)<\/header>/);
	const mainStart = html.indexOf('<main class="transoff-journal__content">');
	const mainEnd = html.indexOf('</main>', mainStart);
	if (!head || mainStart < 0) {
		console.warn(`пропущено: ${file} (не найдена шапка или тело статьи)`);
		continue;
	}

	const category = text(head[1].match(/transoff-journal__eyebrow">([\s\S]*?)<\/span>/)?.[1] ?? '');
	const title = text(head[1].match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? '');
	const lead = text(head[1].match(/transoff-journal__lead">([\s\S]*?)<\/p>/)?.[1] ?? '');
	const meta = text(head[1].match(/transoff-journal__meta">([\s\S]*?)<\/p>/)?.[1] ?? '');
	const dm = meta.match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4})/i);
	const month = dm ? MONTHS.indexOf(dm[2].toLowerCase()) : -1;
	const date = dm && month >= 0 ? `${dm[3]}-${String(month + 1).padStart(2, '0')}-${dm[1].padStart(2, '0')}` : '';
	const dateLabel = dm ? `${+dm[1]} ${dm[2]} ${dm[3]}` : '';
	const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? lead);

	let body = html.slice(mainStart + '<main class="transoff-journal__content">'.length, mainEnd);

	// «Читайте также» и блоки призыва из старой вёрстки на новом сайте собираются отдельно
	const related = [];
	const relatedBlock = body.match(/<section class="transoff-journal__related"[\s\S]*?<\/section>/);
	if (relatedBlock) {
		for (const m of relatedBlock[0].matchAll(/href="\/stati\/([^"#]+)"/g)) related.push(m[1]);
		body = body.replace(relatedBlock[0], '');
	}
	body = cutDiv(body, 'transoff-journal__services');
	body = cutDiv(body, 'transoff-journal__footer-cta');
	body = cutDiv(body, 'inline-cta');
	body = cutDiv(body, 'tbl', (inner) => `<div class="table-scroll" tabindex="0" role="region" aria-label="Таблица, прокрутка по горизонтали">${inner}</div>`);
	body = cutDiv(body, 'kratko', (inner) => `<div class="summary">${inner}</div>`);
	body = cutDiv(body, 'primer', (inner) => `<div class="note">${inner}</div>`);
	body = cutDiv(body, 'vazhno', (inner) => `<div class="note">${inner}</div>`);

	body = body
		.replace(/<img\b[^>]*>/g, '')
		.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
		.replace(/\s(style|data-[a-z-]+|tabindex|loading)="[^"]*"/g, '')
		.replace(/<b>/g, '<strong>')
		.replace(/<\/b>/g, '</strong>')
		.replace(/href="([^"]+)"/g, (_, href) => `href="${rewriteHref(href)}"`)
		.replace(/>\s+</g, '><')
		.trim();

	const unknown = [...body.matchAll(/<div class="([^"]+)"/g)].map((m) => m[1]).filter((c) => !['table-scroll', 'summary', 'note'].includes(c));

	const toc = [...body.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((m) => ({ id: m[1], title: text(m[2]) }));

	articles.push({ slug, title, category, lead, date, dateLabel, description, toc, related, html: body });
	console.log(`${slug}: ${(body.length / 1024).toFixed(1)} КБ, разделов ${toc.length}${unknown.length ? ', незнакомые блоки: ' + [...new Set(unknown)].join(', ') : ''}`);
}

articles.sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync('src/lib/content/articles.json', JSON.stringify(articles, null, '\t'));
console.log(`готово: ${articles.length} статей`);
