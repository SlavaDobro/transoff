import { factories } from '@strapi/strapi';

// Сайт читает статьи без ключа (публичный доступ, его включает src/public-access.ts).
// Через этот адрес отдаются только опубликованные статьи: параметр status=draft игнорируется,
// чтобы черновики не попали наружу, когда админка будет доступна из интернета.
export default factories.createCoreController('api::article.article', () => ({
  async find(ctx) {
    ctx.query = { ...ctx.query, status: 'published' };
    return super.find(ctx);
  },
  async findOne(ctx) {
    ctx.query = { ...ctx.query, status: 'published' };
    return super.findOne(ctx);
  },
}));
