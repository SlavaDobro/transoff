import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// BASE_PATH=/transoff: сборка для GitHub Pages, где сайт живёт в подпапке. На своём домене не задаётся.
const base = (process.env.BASE_PATH ?? '') as '' | `/${string}`;
// DEMO=1: демо-копия без сервера. Форма не отправляет заявки, страницы закрыты от поисковиков.
const demo = process.env.DEMO === '1';

export default defineConfig({
	define: {
		__BASE__: JSON.stringify(base),
		__DEMO__: JSON.stringify(demo)
	},
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			paths: { base, relative: false },
			prerender: { handleHttpError: 'warn', handleMissingId: 'warn' }
		})
	]
});
