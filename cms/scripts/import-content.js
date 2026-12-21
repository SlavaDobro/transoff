'use strict';
// Переносит в админку тексты и фото сайта (контакты, вакансии, услуги, главная, «О компании», направления, страница списка статей, политика) из seed/content.json (так они были в коде сайта на момент переноса).
// Запуск на сервере из корня репозитория:
//   docker compose exec -T cms node scripts/import-content.js
// Раздел, в котором в админке уже есть хоть одна запись, не трогает: повторный запуск ничего не затрёт.
// Исключение: поля из списка ADDED, которые появились в разделе после первого переноса. Их скрипт заполняет, пока они пустые.
// Потом кладёт в медиатеку фото сайта (список в ключе media того же файла) и ставит их в пустые поля фото
// разделов «О компании», «Межгород», «Город» и в обложки закреплённых статей. Поле, где фото уже есть, не трогает.
// Файлы скрипт берёт у сайта по адресу SITE_URL (в Docker это http://web:3000), поэтому сайт должен быть запущен.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStrapi } = require('@strapi/strapi');

const SECTIONS = [
  { uid: 'api::contact.contact', key: 'contact', name: 'Контакты' },
  { uid: 'api::vacancies-page.vacancies-page', key: 'vacancies', name: 'Вакансии' },
  { uid: 'api::service.service', key: 'services', name: 'Услуги' },
  { uid: 'api::home-page.home-page', key: 'home', name: 'Главная' },
  { uid: 'api::about-page.about-page', key: 'about', name: 'О компании' },
  { uid: 'api::mezhgorod-page.mezhgorod-page', key: 'mezhgorod', name: 'Направление: Межгород' },
  { uid: 'api::negabarit-page.negabarit-page', key: 'negabarit', name: 'Направление: Негабарит' },
  { uid: 'api::gorod-page.gorod-page', key: 'gorod', name: 'Направление: Город' },
  { uid: 'api::articles-page.articles-page', key: 'articlesPage', name: 'Статьи: страница списка' },
  { uid: 'api::policy-page.policy-page', key: 'policyPage', name: 'Политика конфиденциальности' },
];

// Поля, которые добавили в разделы после первого переноса. Пустое поле сайт заменяет текстом из кода,
// поэтому заполнить его из seed безопасно: на сайте ничего не меняется, а сотрудник видит текст в админке.
const ADDED = {
  home: [
    'heroTitle', 'heroSubtitle', 'heroMezhgorod', 'heroNegabarit', 'heroGorod', 'heroFacts', 'fitTitle', 'fitText',
    'directionsTitle', 'directionMezhgorod', 'directionNegabarit', 'directionGorod', 'advantagesTitle',
    'clientsTitle', 'processTitle', 'perksTitle', 'articlesTitle', 'metaTitle', 'metaDescription',
  ],
  about: ['valuesTitle', 'reviewsTitle', 'metaTitle', 'metaDescription'],
  contact: ['footerText', 'lead', 'directText', 'metaTitle'],
  vacancies: ['metaTitle'],
};

// Разделы с полями фото. Какие поля заполнять, написано в seed: media.<key>.
const MEDIA_PAGES = [
  { uid: 'api::home-page.home-page', key: 'home', name: 'Главная' },
  { uid: 'api::about-page.about-page', key: 'about', name: 'О компании' },
  { uid: 'api::mezhgorod-page.mezhgorod-page', key: 'mezhgorod', name: 'Направление: Межгород' },
  { uid: 'api::gorod-page.gorod-page', key: 'gorod', name: 'Направление: Город' },
];
const ARTICLE = 'api::article.article';

/** В разделе нет правок, которые сотрудник ещё не опубликовал: так же считает статус сама админка. */
const inSync = (draft, published) => Boolean(published) && new Date(draft.updatedAt) <= new Date(published.updatedAt);

const isEmpty = (v) => (Array.isArray(v) ? !v.length : !v);

/** Сохраняет новые данные (what: «фото» или «новые поля») в черновик и публикует, если этим не выпустит на сайт чужие недописанные правки. */
async function save(app, uid, draft, data, name, what) {
  const docs = app.documents(uid);
  const published = await docs.findFirst({ filters: { documentId: draft.documentId }, status: 'published', fields: ['updatedAt'] });
  await docs.update({ documentId: draft.documentId, data });
  if (inSync(draft, published)) {
    await docs.publish({ documentId: draft.documentId });
    console.log(`${name}: ${what} добавлены и опубликованы (${Object.keys(data).join(', ')}).`);
  } else {
    console.log(`${name}: ${what} добавлены в черновик (${Object.keys(data).join(', ')}). В разделе есть неопубликованные правки: откройте его в админке и нажмите «Опубликовать».`);
  }
}

async function importMedia(app, media) {
  const site = (process.env.SITE_URL || 'http://web:3000').replace(/\/+$/, '');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'transoff-media-'));
  const ids = new Map(); // путь на сайте → id файла в медиатеке

  /** Файл в медиатеке: уже загруженный под этим именем или скачанный с сайта. */
  async function fileId({ file, alt, caption, focalPoint }) {
    if (ids.has(file)) return ids.get(file);
    const name = path.posix.basename(file);
    // повторный запуск и кадр, общий для двух страниц: второй раз файл не загружается
    let saved = await app.db.query('plugin::upload.file').findOne({ where: { name } });
    if (!saved) {
      const res = await fetch(site + file, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`${site + file}: HTTP ${res.status}`);
      const filepath = path.join(tmp, name);
      fs.writeFileSync(filepath, Buffer.from(await res.arrayBuffer()));
      [saved] = await app.plugin('upload').service('upload').upload({
        data: { fileInfo: { name, alternativeText: alt, caption: caption ?? null, focalPoint: focalPoint ?? null } },
        files: { filepath, originalFilename: name, mimetype: 'image/webp', size: fs.statSync(filepath).size },
      });
    }
    ids.set(file, saved.id);
    return saved.id;
  }

  /** Закреплённые статьи: обложка статье, у которой её нет, и список статей для «О компании». */
  async function pinned(list) {
    const articles = app.documents(ARTICLE);
    const found = [];
    for (const { slug, cover } of list) {
      const draft = await articles.findFirst({ filters: { slug }, populate: ['cover'] });
      if (!draft) {
        console.log(`Статьи «${slug}» в админке нет: в закреплённые не попала.`);
        continue;
      }
      if (!draft.cover) await save(app, ARTICLE, draft, { cover: await fileId(cover) }, `Статья «${slug}»`, 'фото');
      found.push({ documentId: draft.documentId });
    }
    return { set: found };
  }

  try {
    for (const { uid, key, name } of MEDIA_PAGES) {
      const spec = media[key];
      const draft = await app.documents(uid).findFirst({ populate: Object.keys(spec) });
      if (!draft) {
        console.log(`${name}: раздел пуст, фото не добавляю.`);
        continue;
      }
      const data = {};
      for (const [field, value] of Object.entries(spec)) {
        const current = draft[field];
        if (Array.isArray(current) ? current.length : current) continue; // в поле уже что-то стоит
        if (field === 'pinnedArticles') data[field] = await pinned(value);
        else if (Array.isArray(value)) {
          data[field] = [];
          for (const photo of value) data[field].push(await fileId(photo));
        } else data[field] = await fileId(value);
      }
      if (Object.keys(data).length) await save(app, uid, draft, data, name, 'фото');
      else console.log(`${name}: фото уже есть, пропускаю.`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

async function main() {
  const appDir = path.resolve(__dirname, '..');
  const seed = JSON.parse(fs.readFileSync(path.join(appDir, 'seed', 'content.json'), 'utf8'));
  const app = await createStrapi({ appDir, distDir: path.join(appDir, 'dist') }).load();
  app.log.level = 'warn';

  for (const { uid, key, name } of SECTIONS) {
    const docs = app.documents(uid);
    if (await docs.findFirst()) {
      // раздел уже перенесён: дописываем только поля, которые появились позже и ещё пусты
      const fields = Array.isArray(seed[key]) ? [] : (ADDED[key] ?? []).filter((f) => !isEmpty(seed[key][f]));
      const draft = fields.length ? await docs.findFirst({ populate: fields.filter((f) => typeof seed[key][f] === 'object') }) : null;
      const data = Object.fromEntries(fields.filter((f) => isEmpty(draft[f])).map((f) => [f, seed[key][f]]));
      if (Object.keys(data).length) await save(app, uid, draft, data, name, 'новые поля');
      else console.log(`${name}: уже заполнены, пропускаю.`);
      continue;
    }
    // одиночный раздел в seed объектом, список записей массивом
    const items = Array.isArray(seed[key]) ? seed[key] : [seed[key]];
    for (const data of items) {
      const doc = await docs.create({ data });
      await docs.publish({ documentId: doc.documentId });
    }
    console.log(`${name}: перенесены и опубликованы${items.length > 1 ? ` (${items.length})` : ''}.`);
  }
  try {
    await importMedia(app, seed.media);
  } catch (err) {
    // тексты уже на месте; фото доберутся при следующем запуске, загруженные файлы второй раз не загружаются
    console.error(`Фото перенесены не все: ${err.message}. Проверьте, что сайт запущен, и запустите скрипт ещё раз.`);
    process.exitCode = 1;
  }
  await app.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
