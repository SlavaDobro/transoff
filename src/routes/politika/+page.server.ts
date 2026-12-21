import { getPolicy } from '#lib/server/pages.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ policy: await getPolicy() });
