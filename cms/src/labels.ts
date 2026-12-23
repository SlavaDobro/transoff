import type { Core, UID } from '@strapi/strapi';

// Русские подписи полей в админке. Ставятся при запуске, только пока у поля подпись по умолчанию,
// поэтому ручные правки в «Настроить представление» не затираются.
// Третьим идут прежние подсказки поля: если в админке стоит одна из них, она заменяется новой.
// Поле, которое добавили в раздел позже, Strapi дописывает в конец формы: placeNewFields ставит его на место по схеме.
type Labels = Record<string, [label: string, hint?: string, oldHints?: string[]]>;

const FILE_CARD =
  'Свойства файла: три точки на нём → Edit. Alternative text слышат незрячие и читают поисковики. Значок рамки над фото открывает Crop & Focus area: кружок ставят на то, что нельзя обрезать.';

const META_TITLE = 'До 60 знаков. Название вкладки браузера и ссылки в Яндексе и Google.';
const META_DESCRIPTION = 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.';
// У новых полей с текстом пустое значение значит прежний текст сайта (из кода): так сайт не пустеет до переноса.

const CONTENT_TYPES: Record<string, Labels> = {
  'api::article.article': {
    title: ['Заголовок'],
    slug: ['Адрес страницы', 'Часть ссылки: transoff.ru/stati/<адрес>. Латиница, цифры и дефисы.'],
    category: ['Рубрика'],
    date: ['Дата публикации'],
    lead: ['Подводка', 'Пара предложений под заголовком статьи.'],
    cover: ['Обложка', `Горизонтальный кадр 3:2, от 1600 пикселей по ширине. Нужна статье, чтобы закрепить её на странице «О компании». ${FILE_CARD}`],
    description: ['Описание для поисковиков', 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.'],
    body: [
      'Текст статьи',
      'HTML-блоки сайта: div.summary, div.note, div.check, div.steps, details.faq, div.table-scroll. Подзаголовки h2 попадают в оглавление.',
    ],
    related: ['Читайте также'],
    createdAt: ['Создано'],
    updatedAt: ['Изменено'],
  },
  'api::lead.lead': {
    at: ['Когда пришла'],
    kind: ['Вид заявки'],
    verdict: ['Проверка на спам', 'Подозрительная заявка не уходит в CRM. Если это клиент, перенесите её в CRM вручную.'],
    reasons: ['Почему подозрительная'],
    phone: ['Телефон'],
    name: ['Имя'],
    contact: ['Как ответить'],
    company: ['Компания'],
    division: ['Направление'],
    from: ['Откуда'],
    to: ['Куда'],
    cargo: ['Груз'],
    mass: ['Масса, т'],
    dims: ['Габариты, м'],
    date: ['Дата погрузки'],
    details: ['Подробности'],
    page: ['Страница сайта', 'С какой страницы отправили форму.'],
    utm_source: ['Источник рекламы (utm_source)', 'Метки из рекламной ссылки. Пусто, если человек пришёл без них.'],
    utm_medium: ['Тип рекламы (utm_medium)'],
    utm_campaign: ['Кампания (utm_campaign)'],
    utm_content: ['Объявление (utm_content)'],
    utm_term: ['Ключевая фраза (utm_term)'],
    session_id: ['Сессия Calltouch', 'Пусто, пока на сайте нет счётчика Calltouch.'],
    createdAt: ['Создано'],
    updatedAt: ['Изменено'],
  },
  'api::contact.contact': {
    phone: ['Общий телефон', 'Как показывать на сайте, например 8 (800) 201-77-89. Ссылка для звонка соберётся сама.'],
    email: [
      'Общая почта',
      'В политике конфиденциальности почта оператора записана отдельно: раздел «Политика конфиденциальности».',
      ['В политике конфиденциальности почта оператора записана отдельно. Если она тоже меняется, скажите разработчику.'],
    ],
    address: ['Адрес офиса', 'Через запятые: город, улица, дом, корпус, бизнес-центр. Страница «Контакты» делит адрес по запятым.'],
    metro: ['Метро'],
    socials: ['Соцсети', 'В подвале сайта.'],
    footerText: ['Строка в подвале', 'Под логотипом в подвале сайта.'],
    divisions: ['Прямые линии направлений', 'Если у направления нет своего телефона, на сайте показывается общий.'],
    lead: ['Страница «Контакты»: текст под заголовком'],
    directText: ['Страница «Контакты»: текст у прямых линий'],
    metaTitle: ['Страница «Контакты»: заголовок для поисковиков', `${META_TITLE} Описание для поисковиков сайт собирает сам из телефона и метро.`],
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
    heroTitle: ['Первый экран: заголовок', 'Каждая строка здесь это часть заголовка: она появляется отдельно и не рвётся при переносе.'],
    heroSubtitle: ['Первый экран: подзаголовок'],
    heroMezhgorod: ['Первый экран: текст «Межгород»', 'Виден под заголовком, пока выбрана кнопка «Межгород».'],
    heroNegabarit: ['Первый экран: текст «Негабарит»'],
    heroGorod: ['Первый экран: текст «Город»'],
    heroFacts: ['Первый экран: цифры', 'Три цифры внизу первого экрана, видны только на компьютере. Значение коротко: 10+, 99,9%.'],
    fitTitle: ['Подбор машины: заголовок'],
    fitText: ['Подбор машины: текст'],
    directionsTitle: ['Направления: заголовок блока'],
    directionMezhgorod: ['Направления: заголовок «Межгород»', 'Строка под названием направления. Текст и список услуг под ней берутся из раздела направления и из услуг.'],
    directionNegabarit: ['Направления: заголовок «Негабарит»'],
    directionGorod: ['Направления: заголовок «Город»'],
    advantagesTitle: ['Преимущества: заголовок блока', 'Над цифрами и сеткой преимуществ.'],
    stats: ['Цифры', 'Крупные цифры на главной и на странице «О компании». Значение коротко: 10+, ТОП-100, 99,9%.'],
    advantages: ['Преимущества', 'Сетка преимуществ на главной.'],
    clientsTitle: ['Клиенты: заголовок'],
    clientLogos: [
      'Клиенты: логотипы',
      'Белый знак на прозрачном фоне, WebP или PNG, высота от 180 пикселей. Порядок как здесь. Название компании впишите в Alternative text файла (три точки на файле → Edit): его слышат незрячие. Пусто: на сайте прежние логотипы.',
    ],
    processTitle: ['Заголовок блока шагов', 'Сами шаги берутся из раздела «Направление: Межгород», блок «Как начинаем работу».'],
    perksTitle: ['Заголовок блока выгод', 'Сами пункты берутся из раздела «Направление: Межгород», блок «Что вы получаете».'],
    articlesTitle: ['Заголовок блока статей', 'Над тремя последними статьями.'],
    metaTitle: ['Заголовок для поисковиков', META_TITLE],
    metaDescription: ['Описание для поисковиков', META_DESCRIPTION],
  },
  'api::about-page.about-page': {
    lead: ['Текст под заголовком «О компании»'],
    title: ['Заголовок блока «Кто мы»'],
    intro: ['Текст блока «Кто мы»', 'Абзацы разделяйте пустой строкой.'],
    ceoName: ['Директор: имя'],
    ceoRole: ['Директор: должность'],
    ceoQuote: ['Директор: слова'],
    ceoTelegramLabel: ['Директор: подпись ссылки на Telegram'],
    ceoTelegramHref: [
      'Директор: ссылка на Telegram',
      'Полный адрес, например https://t.me/antonshaulov.',
      ['Полный адрес, например https://t.me/antonshaulov. Фото директора меняет разработчик.'],
    ],
    ceoPhoto: ['Директор: фото', 'Квадратный кадр, лицо по центру: на сайте фото в круге. Пусто: на сайте прежнее фото.'],
    cultureTitle: ['Культура: заголовок'],
    cultureText: ['Культура: текст'],
    cultureItems: [
      'Культура: подписи к фото',
      'Четыре пункта по порядку к четырём фото. Текст должен говорить о том, что видно на кадре. Если пунктов меньше, у оставшихся фото прежние подписи.',
      ['Четыре пункта по порядку к четырём фото. Текст должен говорить о том, что видно на кадре. Если пунктов меньше, у оставшихся фото прежние подписи. Фото меняет разработчик.'],
    ],
    culturePhotos: ['Культура: фото', `Четыре горизонтальных кадра 3:2 по порядку к четырём подписям. Если кадров меньше, на остальных местах прежние фото. ${FILE_CARD}`],
    pinnedArticles: [
      'Закреплённые статьи',
      'Карусель под «Корпоративной культурой», порядок как здесь. Статья без обложки в карусель не попадёт. Пусто: на сайте прежние статьи.',
    ],
    articlesTitle: ['Заголовок карусели статей'],
    monthTitle: ['Заказы за месяц: заголовок'],
    monthText: ['Заказы за месяц: текст'],
    monthFacts: ['Заказы за месяц: факты', 'Каждый факт с новой строки.'],
    fleetTitle: ['Заголовок блока автопарка', '', ['Фото автопарка меняет разработчик.']],
    fleetPhotos: ['Фото автопарка', `Лента фото под заголовком, порядок как здесь. Подпись под фото берётся из поля Caption файла. Пусто: на сайте прежние фото. ${FILE_CARD}`],
    valuesTitle: ['Ценности: заголовок блока'],
    values: ['Ценности'],
    reviewsTitle: ['Отзывы: заголовок блока'],
    reviews: ['Отзывы клиентов'],
    metaTitle: ['Заголовок для поисковиков', META_TITLE],
    metaDescription: ['Описание для поисковиков', META_DESCRIPTION],
  },
  'api::mezhgorod-page.mezhgorod-page': {
    title: ['Заголовок страницы'],
    lead: ['Текст под заголовком'],
    metaTitle: ['Заголовок для поисковиков', 'До 60 знаков. Название вкладки браузера и ссылки в Яндексе и Google.'],
    metaDescription: ['Описание для поисковиков', 'До 200 знаков. Показывается в Яндексе и Google под ссылкой.'],
    points: ['Пункты направления', 'Каждый пункт с новой строки. Показываются в меню и подвале сайта.'],
    fleetPhotos: ['Фото машин', `Лента «Наши еврофуры», порядок как здесь. Подпись под фото берётся из поля Caption файла. Пусто: на сайте прежние фото. ${FILE_CARD}`],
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
    fleetPhotos: ['Фото машин', `Лента «Наши машины для города», порядок как здесь. Подпись под фото берётся из поля Caption файла. Пусто: на сайте прежние фото. ${FILE_CARD}`],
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
    metaTitle: ['Заголовок для поисковиков', `${META_TITLE} Описание для поисковиков сайт собирает сам из названий вакансий.`],
  },
  'api::articles-page.articles-page': {
    title: ['Заголовок страницы'],
    lead: ['Текст под заголовком'],
    metaTitle: ['Заголовок для поисковиков', META_TITLE],
    metaDescription: ['Описание для поисковиков', META_DESCRIPTION],
  },
  'api::policy-page.policy-page': {
    title: ['Заголовок страницы'],
    body: ['Текст политики', 'HTML: заголовки разделов в h2, абзацы в p, списки в ul и li. Текст без HTML сайт разобьёт на абзацы по пустым строкам. Почта оператора и адрес сайта записаны прямо в тексте.'],
    metaTitle: ['Название вкладки браузера', 'Страница закрыта от поисковиков, поэтому описания для них у неё нет.'],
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
const LISTS: Record<string, { untouched: string | string[]; mainField: string; sortBy: string; order: 'ASC' | 'DESC'; list: string[] }> = {
  'api::article.article': {
    untouched: 'id,title,slug,category',
    mainField: 'title',
    sortBy: 'date',
    order: 'DESC',
    list: ['title', 'category', 'date', 'updatedAt'],
  },
  'api::lead.lead': {
    // второй вариант: список, который ставился до проверки на спам
    untouched: ['id,at,kind,verdict', 'at,phone,name,from,to,division,kind'],
    mainField: 'phone',
    sortBy: 'at',
    order: 'DESC',
    list: ['at', 'verdict', 'phone', 'name', 'from', 'to', 'division', 'kind'],
  },
  'api::service.service': {
    untouched: 'id,navTitle,division,slug',
    mainField: 'navTitle',
    sortBy: 'position',
    order: 'ASC',
    list: ['navTitle', 'division', 'position', 'updatedAt'],
  },
};

function apply(config: any, labels: Labels, fresh: string[] = []): boolean {
  let changed = false;
  for (const [field, [label, hint, oldHints]] of Object.entries(labels)) {
    const meta = config.metadatas?.[field];
    if (!meta) continue;
    if (meta.edit?.label === field) {
      fresh.push(field);
      meta.edit.label = label;
      if (hint) meta.edit.description = hint;
      changed = true;
    } else if (meta.edit && oldHints?.includes(meta.edit.description)) {
      meta.edit.description = hint ?? '';
      changed = true;
    }
    if (meta.list?.label === field) {
      meta.list.label = label;
      changed = true;
    }
  }
  return changed;
}

type Cell = { name: string; size: number };

/**
 * Ставит новые поля формы туда, где они стоят в schema.json: сразу после поля, которое идёт перед ними.
 * Остальные поля не переставляет. После свежей установки менять нечего: форма и так собрана по схеме.
 */
function placeNewFields(config: any, schemaOrder: string[], fresh: string[]): boolean {
  if (!Array.isArray(config.layouts?.edit)) return false;
  const cells: Cell[] = config.layouts.edit.flat();
  const before = cells.map((c) => c.name).join();
  for (const name of schemaOrder) {
    if (!fresh.includes(name)) continue;
    const from = cells.findIndex((c) => c.name === name);
    if (from < 0) continue;
    const [cell] = cells.splice(from, 1);
    let after = -1;
    for (let i = schemaOrder.indexOf(name) - 1; i >= 0 && after < 0; i--) after = cells.findIndex((c) => c.name === schemaOrder[i]);
    cells.splice(after + 1, 0, cell);
  }
  if (cells.map((c) => c.name).join() === before) return false;
  // ряды собираются так же, как их собирает сама админка: подряд, пока ширина ряда не больше 12
  const rows: Cell[][] = [];
  for (const cell of cells) {
    const row = rows[rows.length - 1];
    if (row && row.reduce((sum, c) => sum + c.size, 0) + cell.size <= 12) row.push(cell);
    else rows.push([cell]);
  }
  config.layouts.edit = rows;
  return true;
}

export async function setRussianLabels(strapi: Core.Strapi) {
  const cm = strapi.plugin('content-manager');

  const contentTypes = cm.service('content-types');
  for (const [uid, labels] of Object.entries(CONTENT_TYPES)) {
    const contentType = strapi.contentType(uid as UID.ContentType);
    if (!contentType) continue;
    const { uid: _uid, ...config } = await contentTypes.findConfiguration(contentType);
    const fresh: string[] = [];
    let changed = apply(config, labels, fresh);
    if (placeNewFields(config, Object.keys(contentType.attributes), fresh)) changed = true;
    const view = LISTS[uid];
    if (view && [view.untouched].flat().includes(String(config.layouts?.list))) {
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
