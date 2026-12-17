'use strict';
// Переносит статьи сайта (src/lib/content/articles.json) в админку.
// Запуск на сервере из корня репозитория:
//   docker compose exec -T cms node scripts/import-articles.js < src/lib/content/articles.json
// Статьи, которые уже есть в админке (тот же адрес), не трогает: повторный запуск ничего не затрёт.
const path = require('node:path');
const { createStrapi } = require('@strapi/strapi');

const UID = 'api::article.article';

async function main() {
  const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
  const appDir = path.resolve(__dirname, '..');
  const app = await createStrapi({ appDir, distDir: path.join(appDir, 'dist') }).load();
  app.log.level = 'warn';
  const docs = app.documents(UID);

  const ids = {};
  const created = [];
  for (const a of input) {
    const existing = await docs.findFirst({ filters: { slug: a.slug }, fields: ['slug'] });
    if (existing) {
      ids[a.slug] = existing.documentId;
      continue;
    }
    const doc = await docs.create({
      data: {
        title: a.title,
        slug: a.slug,
        category: a.category,
        date: a.date,
        lead: a.lead,
        description: a.description,
        body: a.html,
      },
    });
    ids[a.slug] = doc.documentId;
    created.push(a);
  }

  for (const a of created) {
    const related = (a.related || []).map((slug) => ids[slug]).filter(Boolean);
    if (related.length) await docs.update({ documentId: ids[a.slug], data: { related } });
    await docs.publish({ documentId: ids[a.slug] });
  }

  console.log(`Готово: добавлено ${created.length}, уже были ${input.length - created.length}.`);
  await app.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
