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
    email: ['Общая почта', 'В политике конфиденциальности почта оператора записана отдельно. Если она тоже меняется, скажите разработчику.'],
    address: ['Адрес офиса', 'Через запятые: город, улица, дом, корпус, бизнес-центр. Страница «Контакты» делит адрес по запятым.'],
    metro: ['Метро'],
    socials: ['Соцсети', 'В подвале сайта.'],
    divisions: ['Прямые линии направлений', 'Если у направления нет своего телефона, на сайте показывается общий.'],
  },
  'api::service.service': {
    navTitle: ['Название в меню'],
    division: ['Направление'],
    slug: ['Адрес страницы', 'transoff.ru/<направление>/<адрес>. Латиница, цифры и дефисы. Если сменить адрес, старые ссылки на страницу перестанут работать.'],
    position: ['Порядок', 'Чем меньше число, тем выше услуга в меню и на странице направления.'],
    navNote: ['Подпись в меню', 'Одна строка: чем услуга отличается от соседних.'],
    title: ['Заголовок страницы'],
    lead: ['Текст под заголовком'],
    metaTitle: ['Заголовок для поисковиков', 'До 60 знаков. Название вкладки браузера и ссылки в Яндексе и Google.'],
    metaDescription: ['Описание для поисковиков', 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.'],
    vehicle: ['Рисунок машины', 'Схема транспорта у заголовка. Пусто: без рисунка.'],
    specs: [
      'Характеристики и цена',
      'Строки рядом с заголовком. Строку «Стоимость» страница Межгорода показывает как цену, а размеры из «Разрешений и сопровождения» рисуют рамку габарита на странице Негабарита.',
    ],
    sections: ['Разделы страницы', 'Блоки идут на странице в этом порядке.'],
    faq: ['Вопросы и ответы'],
    createdAt: ['Создано'],
    updatedAt: ['Изменено'],
  },
  'api::home-page.home-page': {
    stats: ['Цифры', 'Крупные цифры на главной и на странице «О компании». Значение коротко: 10+, ТОП-100, 99,9%.'],
    advantages: ['Преимущества', 'Сетка преимуществ на главной.'],
  },
  'api::about-page.about-page': {
    lead: ['Текст под заголовком «О компании»'],
    title: ['Заголовок блока «Кто мы»'],
    intro: ['Текст блока «Кто мы»', 'Абзацы разделяйте пустой строкой.'],
    ceoName: ['Директор: имя'],
    ceoRole: ['Директор: должность'],
    ceoQuote: ['Директор: слова'],
    ceoTelegramLabel: ['Директор: подпись ссылки на Telegram'],
    ceoTelegramHref: ['Директор: ссылка на Telegram', 'Полный адрес, например https://t.me/antonshaulov. Фото директора меняет разработчик.'],
    cultureTitle: ['Культура: заголовок'],
    cultureText: ['Культура: текст'],
    cultureItems: ['Культура: подписи к фото', 'Четыре пункта по порядку к четырём фото. Текст должен говорить о том, что видно на кадре. Если пунктов меньше, у оставшихся фото прежние подписи. Фото меняет разработчик.'],
    articlesTitle: ['Заголовок карусели статей'],
    monthTitle: ['Заказы за месяц: заголовок'],
    monthText: ['Заказы за месяц: текст'],
    monthFacts: ['Заказы за месяц: факты', 'Каждый факт с новой строки.'],
    fleetTitle: ['Заголовок блока автопарка', 'Фото автопарка меняет разработчик.'],
    values: ['Ценности'],
    reviews: ['Отзывы клиентов'],
  },
  'api::mezhgorod-page.mezhgorod-page': {
    title: ['Заголовок страницы'],
    lead: ['Текст под заголовком'],
    metaTitle: ['Заголовок для поисковиков', 'До 60 знаков. Название вкладки браузера и ссылки в Яндексе и Google.'],
    metaDescription: ['Описание для поисковиков', 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.'],
    points: ['Пункты направления', 'Каждый пункт с новой строки. Показываются в меню и подвале сайта.'],
    choose: ['Блок «Как выбрать перевозку»', 'Тексты для вкладок машин. Пункт подставляется к услуге, у которой название в меню совпадает с заголовком пункта.'],
    start: ['Блок «Как начинаем работу»', 'Эти же шаги показываются на главной.'],
    perks: ['Блок «Что вы получаете»', 'Эти же пункты показываются на главной.'],
    cost: ['Блок «Из чего складывается стоимость»', 'Каждый пункт в виде «Слагаемое: пояснение». До двоеточия крупно, после мелко.'],
    terms: ['Блок «Условия работы»', 'Пункт с суммой в «млн ₽» выносится крупной цифрой.'],
    geo: ['Блок «География»'],
    faq: ['Вопросы и ответы'],
  },
  'api::negabarit-page.negabarit-page': {
    title: ['Заголовок страницы'],
    lead: ['Текст под заголовком'],
    metaTitle: ['Заголовок для поисковиков', 'До 60 знаков. Название вкладки браузера и ссылки в Яндексе и Google.'],
    metaDescription: ['Описание для поисковиков', 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.'],
    points: ['Пункты направления', 'Каждый пункт с новой строки. Показываются в меню и подвале сайта.'],
    intro: ['Блок «Считаем под ваш груз»', 'Абзац, который начинается с «Чтобы начать», стоит подписью у блока расчёта. Абзац со словом «заказов» выделен рядом.'],
    cargo: ['Блок «Что перевозим»'],
    notOversize: ['Блок «Не всякая техника считается негабаритом»'],
    steps: ['Блок «Порядок работы»'],
    price: ['Блок «Из чего складывается цена»'],
    industries: ['Блок «Для каких отраслей возим»'],
    remote: ['Блок «Месторождения, промышленные площадки, удалённые объекты»'],
    multimodal: ['Блок «Мультимодальная доставка»'],
    service: ['Блок «Сервис»'],
    space: ['Блок «Личный кабинет Transoff Space»'],
    faq: ['Вопросы и ответы'],
  },
  'api::gorod-page.gorod-page': {
    title: ['Заголовок страницы'],
    lead: ['Текст под заголовком'],
    metaTitle: ['Заголовок для поисковиков', 'До 60 знаков. Название вкладки браузера и ссылки в Яндексе и Google.'],
    metaDescription: ['Описание для поисковиков', 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.'],
    points: ['Пункты направления', 'Каждый пункт с новой строки. Показываются в меню и подвале сайта.'],
    geo: ['Блок «Не только Москва»'],
    fleet: ['Блок «Какая машина подходит для города»', 'Три колонки. В первой машина и грузоподъёмность через запятую, например «Газель и аналоги, до 1,5 т»: число после «до» показывается крупно.'],
    windows: ['Блок «Окна выгрузки и время подачи»'],
    moscow: ['Блок «Въезд грузовиков в Москву»'],
    brief: ['Блок «Что сообщить логисту»'],
    faq: ['Вопросы и ответы'],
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
  'shared.spec': { label: ['Название'], value: ['Значение', 'Например: 20 тонн, от 39 ₽/км.'] },
  'shared.faq': { question: ['Вопрос'], answer: ['Ответ'] },
  'shared.stat': { value: ['Цифра'], label: ['Подпись'] },
  'shared.point': { title: ['Заголовок'], text: ['Текст'] },
  'shared.review': { name: ['Имя клиента'], text: ['Отзыв'] },
  'sections.item': { title: ['Заголовок пункта', 'В шагах обязателен, в обычном списке можно оставить пустым.'], text: ['Текст'] },
  'sections.text': { title: ['Заголовок'], paragraphs: ['Текст', 'Абзацы разделяйте пустой строкой.'] },
  'sections.list': { title: ['Заголовок'], intro: ['Вступление', 'Необязательно. Абзац перед списком.'], items: ['Пункты'] },
  'sections.steps': { title: ['Заголовок'], intro: ['Вступление', 'Необязательно. Абзац перед шагами.'], items: ['Шаги', 'Нумеруются по порядку.'] },
  'sections.table': {
    title: ['Заголовок'],
    intro: ['Вступление', 'Необязательно. Абзац перед таблицей.'],
    head: ['Шапка таблицы', 'Каждая колонка с новой строки.'],
    rows: ['Строки таблицы'],
    note: ['Примечание под таблицей'],
  },
  'sections.table-row': { cells: ['Ячейки', 'Каждая ячейка с новой строки, в том же порядке, что колонки шапки.'] },
  'sections.compare': {
    title: ['Заголовок'],
    intro: ['Вступление', 'Необязательно.'],
    leftTitle: ['Левая колонка: заголовок'],
    leftItems: ['Левая колонка: пункты', 'Каждый пункт с новой строки.'],
    rightTitle: ['Правая колонка: заголовок'],
    rightItems: ['Правая колонка: пункты', 'Каждый пункт с новой строки.'],
    note: ['Примечание'],
  },
};

// Вид списков: какие колонки и в каком порядке. Ставится один раз, пока список такой, каким его делает Strapi после установки.
const LISTS: Record<string, { untouched: string; mainField: string; sortBy: string; order: 'ASC' | 'DESC'; list: string[] }> = {
  'api::article.article': {
    untouched: 'id,title,slug,category',
    mainField: 'title',
    sortBy: 'date',
    order: 'DESC',
    list: ['title', 'category', 'date', 'updatedAt'],
  },
  'api::service.service': {
    untouched: 'id,navTitle,division,slug',
    mainField: 'navTitle',
    sortBy: 'position',
    order: 'ASC',
    list: ['navTitle', 'division', 'position', 'updatedAt'],
  },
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
    const view = LISTS[uid];
    if (view && String(config.layouts?.list) === view.untouched) {
      config.settings = { ...config.settings, mainField: view.mainField, defaultSortBy: view.sortBy, defaultSortOrder: view.order };
      config.layouts = { ...config.layouts, list: view.list };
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
