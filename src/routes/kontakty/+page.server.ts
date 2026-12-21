import { getContactsPage } from '#lib/server/contacts.ts';
import type { PageServerLoad } from './$types';

/** Тексты страницы из раздела «Контакты» админки. Телефоны и адрес приходят вместе с навигацией (layout). */
export const load: PageServerLoad = async () => ({ page: await getContactsPage() });
