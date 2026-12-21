import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Server => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  app: {
    keys: env.array('APP_KEYS')!,
  },
  // Админка стоит за веб-сервером с HTTPS (сервис proxy в docker-compose.yml). Strapi верит его заголовкам
  // X-Forwarded-*: cookie входа получает метку Secure, а попытки входа считаются по адресу посетителя.
  // Порт 1337 наружу закрыт, поэтому подделать эти заголовки снаружи нельзя.
  proxy: { koa: true },
  webhooks: {
    populateRelations: env.bool('WEBHOOKS_POPULATE_RELATIONS', false),
  },
  // Подключение Claude к админке (MCP): POST /mcp, вход по Admin token из настроек админки.
  // Выключить: MCP_ENABLED=false в cms/.env
  mcp: {
    enabled: env.bool('MCP_ENABLED', true),
  },
});

export default config;
