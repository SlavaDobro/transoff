// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** Подпапка сайта: '' на своём домене, '/transoff' на GitHub Pages. */
	const __BASE__: string;
	/** Демо-копия без сервера (GitHub Pages). */
	const __DEMO__: boolean;

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
