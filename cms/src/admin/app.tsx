import type { StrapiApp } from '@strapi/strapi/admin';

// Админка Трансофф: интерфейс на русском (английский остаётся запасным)
export default {
  config: {
    locales: ['ru'],
  },
  bootstrap(_app: StrapiApp) {},
};
