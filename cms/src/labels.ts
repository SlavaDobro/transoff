import type { Core, UID } from '@strapi/strapi';

// Русские подписи полей в админке. Ставятся при запуске, только пока у поля подпись по умолчанию,
// поэтому ручные правки в «Настроить представление» не затираются.
type Labels = Record<string, [label: string, hint?: string]>;

const CONTENT_TYPES: Record<string, Labels> = {
  'api::article.article': {
    title: ['Заголовок'],
    slug: ['Адрес страницы', 'Часть ссылки: transoff.ru/stati/<адрес>. Латиница, цифры и дефисы.'],
    category: ['Рубрика'],
    date: ['Дата публикации'],
    lead: ['Подводка', 'Пара предложений под заголовком статьи.'],
    description: ['Описание для поисковиков', 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.'],
    body: [
      'Текст статьи',
      'HTML-блоки сайта: div.summary, div.note, div.check, div.steps, details.faq, div.table-scroll. Подзаголовки h2 попадают в оглавление.',
    ],
    related: ['Читайте также'],
    createdAt: ['Создано'],
    updatedAt: ['Изменено'],
  },
  'api::contact.contact': {
    phone: ['Общий телефон', 'Как показывать на сайте, например 8 (800) 201-77-89. Ссылка для звонка соберётся сама.'],
    email: ['Общая почта'],
    address: ['Адрес офиса', 'Через запятые: город, улица, дом, корпус, бизнес-центр. Страница «Контакты» делит адрес по запятым.'],
    metro: ['Метро'],
    socials: ['Соцсети', 'В подвале сайта.'],
    divisions: ['Прямые линии направлений', 'Если у направления нет своего телефона, на сайте показывается общий.'],
  },
  'api::vacancies-page.vacancies-page': {
    lead: ['Текст под заголовком'],
    items: ['Вакансии', 'Порядок здесь = порядок на странице. Нет ни одной: на сайте «Сейчас открытых вакансий нет».'],
    contact: ['Куда откликаться', 'Почта и телефон, например hr@transoff.ru, 8 (920) 095-31-48.'],
  },
};

const COMPONENTS: Record<string, Labels> = {
  'shared.link': { label: ['Название'], href: ['Ссылка', 'Полный адрес, например https://t.me/transoffrus'] },
  'contacts.division-line': {
    division: ['Направление'],
    phone: ['Телефон', 'Пусто: на сайте общий телефон.'],
    email: ['Почта', 'Пусто: на сайте общая почта.'],
    messengers: ['Мессенджеры'],
  },
  'vacancies.item': { title: ['Должность'], text: ['Описание'] },
};

function apply(config: any, labels: Labels): boolean {
  let changed = false;
  for (const [field, [label, hint]] of Object.entries(labels)) {
    const meta = config.metadatas?.[field];
    if (!meta) continue;
    if (meta.edit?.label === field) {
      meta.edit.label = label;
      if (hint) meta.edit.description = hint;
      changed = true;
    }
    if (meta.list?.label === field) {
      meta.list.label = label;
      changed = true;
    }
  }
  return changed;
}

export async function setRussianLabels(strapi: Core.Strapi) {
  const cm = strapi.plugin('content-manager');

  const contentTypes = cm.service('content-types');
  for (const [uid, labels] of Object.entries(CONTENT_TYPES)) {
    const contentType = strapi.contentType(uid as UID.ContentType);
    if (!contentType) continue;
    const { uid: _uid, ...config } = await contentTypes.findConfiguration(contentType);
    let changed = apply(config, labels);
    // Список статей: свежие сверху, без служебных колонок. Ставится один раз, пока список как после установки.
    if (uid === 'api::article.article' && String(config.layouts?.list) === 'id,title,slug,category') {
      config.settings = { ...config.settings, mainField: 'title', defaultSortBy: 'date', defaultSortOrder: 'DESC' };
      config.layouts = { ...config.layouts, list: ['title', 'category', 'date', 'updatedAt'] };
      changed = true;
    }
    if (changed) await contentTypes.updateConfiguration(contentType, config);
  }

  const components = cm.service('components');
  for (const [uid, labels] of Object.entries(COMPONENTS)) {
    const component = strapi.components[uid as UID.Component];
    if (!component) continue;
    const { uid: _uid, category: _category, ...config } = await components.findConfiguration(component);
    if (apply(config, labels)) await components.updateConfiguration(component, config);
  }
}
