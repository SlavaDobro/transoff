<script lang="ts">
	/*
	  Текст политики на сервере из админки (раздел «Политика конфиденциальности»), в демо из src/lib/content/policy.ts.
	  Это HTML: заголовки h2, абзацы p, списки ul. Оформление задаёт .prose из app.css.
	*/
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const policy = $derived(data.policy);
</script>

<Seo title={policy.metaTitle} description={policy.metaDescription} />
<svelte:head><meta name="robots" content="noindex" /></svelte:head>

<PageHero title={policy.title} />

<section class="wrap body">
	<div class="prose">
		{@html policy.body}
	</div>
</section>

<style>
	.body {
		padding-block: var(--block-y) var(--section-y);
	}

	.prose {
		max-width: 46rem;
	}
</style>
