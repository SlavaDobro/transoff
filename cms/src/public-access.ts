import type { Core } from '@strapi/strapi';

// Что сайт может читать без ключа: опубликованные статьи, услуги, страницы направлений, главная, «О компании», контакты, вакансии, страница списка статей и политика. Права выдаются роли Public при запуске,
// если их ещё нет. Заявки сайт может только добавлять (create), прочитать их без входа нельзя. Убрать доступ можно в админке: Настройки → Users & Permissions → Роли → Public.
const PUBLIC_ACTIONS = [
  'api::article.article.find',
  'api::article.article.findOne',
  'api::contact.contact.find',
  'api::vacancies-page.vacancies-page.find',
  'api::service.service.find',
  'api::home-page.home-page.find',
  'api::about-page.about-page.find',
  'api::mezhgorod-page.mezhgorod-page.find',
  'api::negabarit-page.negabarit-page.find',
  'api::gorod-page.gorod-page.find',
  'api::articles-page.articles-page.find',
  'api::policy-page.policy-page.find',
  'api::lead.lead.create',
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
