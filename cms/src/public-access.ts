import type { Core } from '@strapi/strapi';

// Что сайт может читать без ключа: опубликованные статьи, услуги, контакты и вакансии. Права выдаются роли Public при запуске,
// если их ещё нет. Убрать доступ можно в админке: Настройки → Users & Permissions → Роли → Public.
const PUBLIC_ACTIONS = [
  'api::article.article.find',
  'api::article.article.findOne',
  'api::contact.contact.find',
  'api::vacancies-page.vacancies-page.find',
  'api::service.service.find',
];

export async function grantPublicRead(strapi: Core.Strapi) {
  const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!role) return;
  const permissions = strapi.db.query('plugin::users-permissions.permission');
  for (const action of PUBLIC_ACTIONS) {
    const exists = await permissions.findOne({ where: { action, role: role.id } });
    if (!exists) await permissions.create({ data: { action, role: role.id } });
  }
}
