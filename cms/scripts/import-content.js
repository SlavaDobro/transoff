'use strict';
// Переносит в админку тексты сайта (контакты, вакансии, услуги, главная, «О компании», направления) из seed/content.json (так они были в коде сайта на момент переноса).
// Запуск на сервере из корня репозитория:
//   docker compose exec -T cms node scripts/import-content.js
// Раздел, в котором в админке уже есть хоть одна запись, не трогает: повторный запуск ничего не затрёт.
const fs = require('node:fs');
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
];

async function main() {
  const appDir = path.resolve(__dirname, '..');
  const seed = JSON.parse(fs.readFileSync(path.join(appDir, 'seed', 'content.json'), 'utf8'));
  const app = await createStrapi({ appDir, distDir: path.join(appDir, 'dist') }).load();
  app.log.level = 'warn';

  for (const { uid, key, name } of SECTIONS) {
    const docs = app.documents(uid);
    if (await docs.findFirst()) {
      console.log(`${name}: уже заполнены, пропускаю.`);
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
  await app.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
