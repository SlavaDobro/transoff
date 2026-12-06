<script lang="ts">
	import { page } from '$app/state';
	import { route } from '#lib/url.ts';

	let { title, description }: { title: string; description: string } = $props();

	const url = $derived('https://transoff.ru' + route(page.url.pathname).replace(/\/$/, ''));
</script>

<svelte:head>
	<title>{title}</title>
	{#if __DEMO__}<meta name="robots" content="noindex, nofollow" />{/if}
	<meta name="description" content={description} />
	<link rel="canonical" href={url || 'https://transoff.ru/'} />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="ru_RU" />
	<meta property="og:site_name" content="Трансофф" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
</svelte:head>
