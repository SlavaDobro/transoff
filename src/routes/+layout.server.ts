import { nav } from '#lib/content/site.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({ nav });
