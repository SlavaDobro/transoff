import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Server => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  app: {
    keys: env.array('APP_KEYS')!,
  },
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
