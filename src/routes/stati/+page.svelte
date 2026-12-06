<script lang="ts">
	import { url } from '#lib/url.ts';
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const categories = $derived(['Все', ...new Set(data.articles.map((a) => a.category))]);
	let category = $state('Все');
	const shown = $derived(
		category === 'Все' ? data.articles : data.articles.filter((a) => a.category === category)
	);
</script>

<Seo
	title="Статьи о грузоперевозках для бизнеса — Трансофф"
	description="Практические материалы для грузоотправителей: документы и ЭТрН, стоимость перевозки, выбор экспедитора, страхование, перевозка отраслевых грузов."
/>

<PageHero
	title="Статьи о перевозках"
	lead="Практические материалы для тех, кто отправляет грузы: документы, цены, выбор подрядчика и отраслевые особенности."
/>

<section class="list">
	<div class="wrap">
		<div class="filters" role="group" aria-label="Темы статей">
			{#each categories as c (c)}
				<button type="button" class="chip" aria-pressed={category === c} onclick={() => (category = c)}>{c}</button>
			{/each}
		</div>

		<ul>
			{#each shown as article (article.slug)}
				<li>
					<a href={url(`/stati/${article.slug}`)}>
						<span class="meta">{article.category}, <time datetime={article.date}>{article.dateLabel}</time></span>
						<div class="body">
							<h2>{nbsp(article.title)}</h2>
							<p class="excerpt">{nbsp(article.lead)}</p>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.list {
		padding-block: var(--block-y) var(--section-y);
	}

	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 2rem;
	}

	.chip {
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-edge);
		border-radius: 999px;
		background: #fff;
		font-size: 0.9375rem;
		font-weight: 550;
		transition:
			background-color 150ms var(--ease-out),
			border-color 150ms var(--ease-out),
			color 150ms var(--ease-out);
	}

	.chip[aria-pressed='true'] {
		background: var(--color-ink);
		border-color: var(--color-ink);
		color: #fff;
	}

	li a {
		display: grid;
		gap: 0.5rem;
		padding-block: 1.5rem;
		border-top: 1px solid var(--color-line);
	}

	li:last-child a {
		border-bottom: 1px solid var(--color-line);
	}

	.meta {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.body {
		display: grid;
		gap: 0.6rem;
	}

	h2 {
		font-family: var(--font-display);
		font-weight: 350;
		font-size: clamp(1.7rem, 1.4rem + 1.3vw, 2.5rem);
		line-height: 1.02;
		max-width: 24em;
		transition: color 150ms var(--ease-out);
	}

	.excerpt {
		max-width: 44rem;
		color: var(--color-body);
	}

	@media (hover: hover) {
		li a:hover h2 {
			color: var(--color-road);
		}
	}

	@media (min-width: 56rem) {
		li a {
			grid-template-columns: 16rem minmax(0, 1fr);
			gap: 2rem;
			align-items: baseline;
		}
	}
</style>
