<script lang="ts">
	import { base, url } from '#lib/url.ts';
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const a = $derived(data.article);
	// ссылки между статьями в тексте ведут от корня сайта, в подпапке к ним добавляется её путь
	const html = $derived(base ? a.html.replace(/href="(\/[^"]*)"/g, (_, href: string) => `href="${url(href)}"`) : a.html);

	const jsonLd = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'Article',
			headline: a.title,
			description: a.description,
			datePublished: a.date,
			author: { '@type': 'Organization', name: 'Трансофф' },
			publisher: { '@type': 'Organization', name: 'Трансофф' }
		}).replace(/</g, '\\u003c')
	);
</script>

<Seo title="{a.title} — Трансофф" description={a.description} />
<svelte:head>
	{@html `<script type="application/ld+json">${jsonLd}</` + `script>`}
</svelte:head>

<PageHero title={a.title} lead={a.lead} crumbs={[{ href: '/stati', label: 'Статьи' }]}>
	<p class="meta">{a.category}. Редакция Трансофф, <time datetime={a.date}>{a.dateLabel}</time></p>
</PageHero>

<div class="wrap layout">
	{#if a.toc.length}
		<nav class="toc" aria-label="Содержание статьи">
			<p>Содержание</p>
			<ol>
				{#each a.toc as item (item.id)}
					<li><a href="#{item.id}">{item.title}</a></li>
				{/each}
			</ol>
		</nav>
	{/if}

	<article class="prose">
		<!-- HTML статьи очищен скриптом импорта: только текстовая разметка с нашего же сайта -->
		{@html html}
	</article>
</div>

{#if data.related.length}
	<section class="related">
		<div class="wrap">
			<h2 class="display h-block">Читайте также</h2>
			<ul>
				{#each data.related as item (item.slug)}
					<li>
						<a href={url(`/stati/${item.slug}`)}>
							<span class="n">{item.category}</span>
							<span class="t">{nbsp(item.title)}</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</section>
{/if}

<style>
	.meta {
		font-size: 0.9375rem;
		color: var(--color-haze);
	}

	.layout {
		display: grid;
		gap: 2rem;
		padding-block: var(--block-y) var(--section-y);
	}

	.toc {
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	.toc p {
		margin-bottom: 0.6rem;
		font-weight: 550;
	}

	.toc ol {
		display: grid;
		border-left: 2px solid var(--color-line);
	}

	.toc a {
		display: block;
		padding: 0.7rem 0 0.7rem 1rem;
		line-height: 1.35;
		color: var(--color-muted);
		transition: color 150ms var(--ease-out);
	}

	@media (hover: hover) {
		.toc a:hover {
			color: var(--color-ink);
		}
	}

	.prose {
		min-width: 0;
	}

	/* контейнеры со скруглением и прокруткой обрезают внешнюю обводку фокуса */
	.toc a:focus-visible,
	.related a:focus-visible {
		outline-offset: -3px;
	}

	.related {
		padding-block: 0 var(--section-y);
	}

	.related .wrap {
		display: grid;
		gap: 1.5rem;
	}

	.related ul {
		display: grid;
		gap: 1px;
		border-radius: 0.75rem;
		overflow: hidden;
		background: var(--color-line);
	}

	.related a {
		display: grid;
		gap: 0.4rem;
		align-content: start;
		height: 100%;
		padding: 1.25rem 1.4rem;
		background: #fff;
	}

	.related .n {
		font-size: 0.8125rem;
		color: var(--color-muted);
	}

	.related .t {
		font-weight: 550;
		line-height: 1.35;
	}

	@media (hover: hover) {
		.related a:hover {
			background: var(--color-paper);
		}
	}

	@media (min-width: 48rem) {
		.related ul {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (min-width: 64rem) {
		.layout {
			grid-template-columns: 16rem minmax(0, 44rem);
			gap: 4rem;
			justify-content: center;
		}

		.toc {
			position: sticky;
			top: 6.5rem;
			align-self: start;
			max-height: calc(100svh - 8rem);
			overflow-y: auto;
		}
	}
</style>
