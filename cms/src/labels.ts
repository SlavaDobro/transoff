import type { Core, UID } from '@strapi/strapi';

// Русские подписи полей в админке. Ставятся при запуске, только пока у поля подпись по умолчанию,
// поэтому ручные правки в «Настроить представление» не затираются.
const LABELS: Record<string, Record<string, [label: string, hint?: string]>> = {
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
};

export async function setRussianLabels(strapi: Core.Strapi) {
  const contentTypes = strapi.plugin('content-manager').service('content-types');
  for (const [uid, fields] of Object.entries(LABELS)) {
    const contentType = strapi.contentType(uid as UID.ContentType);
    if (!contentType) continue;
    const { uid: _uid, ...config } = await contentTypes.findConfiguration(contentType);
    let changed = false;
    for (const [field, [label, hint]] of Object.entries(fields)) {
      const meta = config.metadatas?.[field];
      if (!meta) continue;
      if (meta.edit.label === field) {
        meta.edit.label = label;
        if (hint) meta.edit.description = hint;
        changed = true;
      }
      if (meta.list && meta.list.label === field) {
        meta.list.label = label;
        changed = true;
      }
    }
    // Список статей: свежие сверху, без служебных колонок. Ставится один раз, пока список как после установки.
    if (uid === 'api::article.article' && String(config.layouts?.list) === 'id,title,slug,category') {
      config.settings = { ...config.settings, mainField: 'title', defaultSortBy: 'date', defaultSortOrder: 'DESC' };
      config.layouts = { ...config.layouts, list: ['title', 'category', 'date', 'updatedAt'] };
      changed = true;
    }
    if (changed) await contentTypes.updateConfiguration(contentType, config);
  }
}
