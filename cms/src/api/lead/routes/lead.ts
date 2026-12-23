import { factories } from '@strapi/strapi';

// Сайт только добавляет заявки. В них телефоны и имена, поэтому адресов для чтения, правки и удаления нет:
// сотрудники видят заявки в самой админке, после входа.
export default factories.createCoreRouter('api::lead.lead', { only: ['create'] });
