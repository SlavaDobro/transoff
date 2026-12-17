import { factories } from '@strapi/strapi';

// Сайт читает без ключа, но только опубликованную версию: status=draft игнорируется.
export default factories.createCoreController('api::mezhgorod-page.mezhgorod-page', () => ({
  async find(ctx) {
    ctx.query = { ...ctx.query, status: 'published' };
    return super.find(ctx);
  },
}));
