import type { Core } from '@strapi/strapi';
import { setRussianLabels } from './labels';
import { grantPublicRead } from './public-access';

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await setRussianLabels(strapi);
    await grantPublicRead(strapi);
  },
};
