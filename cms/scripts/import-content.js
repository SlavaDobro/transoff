'use strict';
// Переносит в админку контакты и вакансии из seed/content.json (так они были в коде сайта на момент переноса).
// Запуск на сервере из корня репозитория:
//   docker compose exec -T cms node scripts/import-content.js
// Раздел, который в админке уже заполнен, не трогает: повторный запуск ничего не затрёт.
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi } = require('@strapi/strapi');

const SECTIONS = [
  { uid: 'api::contact.contact', key: 'contact', name: 'Контакты' },
  { uid: 'api::vacancies-page.vacancies-page', key: 'vacancies', name: 'Вакансии' },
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
    const doc = await docs.create({ data: seed[key] });
    await docs.publish({ documentId: doc.documentId });
    console.log(`${name}: перенесены и опубликованы.`);
  }
  await app.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
