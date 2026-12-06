/** Три направления компании. Кодируются цветом дорожных знаков: синий — трасса, жёлтый — негабарит, белый — город. */
export type DivisionId = 'mezhgorod' | 'negabarit' | 'gorod';

/** Схематичный рисунок транспорта, который показывается на странице. */
export type VehicleId = 'gazel' | 'five' | 'euro' | 'tral' | 'sbor';

export type Spec = { label: string; value: string };

export type Section =
	/** Обычный текстовый блок: заголовок и абзацы. */
	| { type: 'text'; title: string; paragraphs: string[] }
	/** Список преимуществ, условий или видов груза. Порядок пунктов не важен. */
	| { type: 'list'; title: string; intro?: string; items: { title?: string; text: string }[] }
	/** Последовательные шаги. Порядок важен, пункты нумеруются. */
	| { type: 'steps'; title: string; intro?: string; items: { title: string; text: string }[] }
	/** Таблица. */
	| { type: 'table'; title: string; intro?: string; head: string[]; rows: string[][]; note?: string }
	/** Сравнение двух вариантов бок о бок. */
	| {
			type: 'compare';
			title: string;
			intro?: string;
			left: { title: string; items: string[] };
			right: { title: string; items: string[] };
			note?: string;
	  };

export type Faq = { q: string; a: string };

export type Service = {
	/** Адрес страницы без ведущего слэша, например `mezhgorod/evrofura`. */
	path: string;
	division: DivisionId;
	/** Короткое название для меню и списков. */
	navTitle: string;
	/** Одна строка для меню: чем эта услуга отличается от соседних. */
	navNote: string;
	/** Заголовок H1. */
	title: string;
	metaTitle: string;
	metaDescription: string;
	/** Вводный абзац под заголовком. */
	lead: string;
	vehicle?: VehicleId;
	/** Ключевые параметры транспорта или услуги, 3–5 строк. */
	specs?: Spec[];
	sections: Section[];
	faq?: Faq[];
	/** С каких старых адресов перенесена страница, для редиректов. */
	legacy?: string[];
};

export type Division = {
	id: DivisionId;
	path: string;
	/** Надпись на «знаке». */
	sign: string;
	title: string;
	metaTitle: string;
	metaDescription: string;
	lead: string;
	/** Что входит в направление, 3–4 коротких пункта. */
	points: string[];
	/** Прямая линия логистов направления, если она отличается от общей. */
	phone?: string;
	email?: string;
	/** Мессенджеры логистов направления. */
	messengers?: { label: string; href: string }[];
	sections: Section[];
	faq?: Faq[];
};

export type Article = {
	slug: string;
	title: string;
	category: string;
	lead: string;
	/** ISO-дата публикации. */
	date: string;
	dateLabel: string;
	description: string;
	toc: { id: string; title: string }[];
	/** Очищенный HTML тела статьи. */
	html: string;
};
