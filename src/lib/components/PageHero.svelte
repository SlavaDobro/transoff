<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { DivisionId } from '#lib/content/types.ts';
	import { nbsp } from '#lib/format.ts';

	type Props = {
		title: string;
		lead?: string;
		crumbs?: { href: string; label: string }[];
		sign?: { id: DivisionId; label: string; href?: string };
		/** Правая колонка: схема машины, параметры, контакты. */
		aside?: Snippet;
		children?: Snippet;
	};

	let { title, lead, crumbs = [], sign, aside, children }: Props = $props();
</script>

<section class="page-hero on-dark" class:with-aside={!!aside}>
	<div class="wrap">
		{#if crumbs.length}
			<nav class="crumbs" aria-label="Хлебные крошки">
				<ol>
					<li><a href="/">Главная</a></li>
					{#each crumbs as crumb (crumb.href)}
						<li><a href={crumb.href}>{crumb.label}</a></li>
					{/each}
				</ol>
			</nav>
		{/if}

		<div class="layout">
			<div class="main">
				{#if sign}
					{#if sign.href}
						<a class="sign sign-{sign.id}" href={sign.href}>{sign.label}</a>
					{:else}
						<span class="sign sign-{sign.id}">{sign.label}</span>
					{/if}
				{/if}
				<h1 class="display h-page">{nbsp(title)}</h1>
				{#if lead}<p class="lead">{nbsp(lead)}</p>{/if}
				{@render children?.()}
			</div>
			{#if aside}
				<div class="aside">{@render aside()}</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.page-hero {
		padding-block: 6.5rem clamp(2.5rem, 6vw, 5rem);
		background:
			radial-gradient(90% 120% at 100% 0%, #0a3a5f 0%, transparent 65%),
			var(--color-night);
		color: #fff;
	}

	.crumbs ol {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.5rem;
		margin-bottom: clamp(1rem, 3.5vw, 2.5rem);
		font-size: 0.875rem;
		color: var(--color-haze);
	}

	.crumbs li + li::before {
		content: '/';
		margin-right: 0.5rem;
		opacity: 0.6;
	}

	.crumbs a {
		display: inline-block;
		padding-block: 0.7rem;
	}

	@media (hover: hover) {
		.crumbs a:hover {
			color: #fff;
		}
	}

	.layout {
		display: grid;
		gap: 2.5rem;
	}

	.main {
		display: grid;
		gap: 1.25rem;
		justify-items: start;
		align-content: start;
		min-width: 0;
	}

	h1 {
		max-width: 12em;
	}

	.lead {
		max-width: 38rem;
		color: #dbe8f2;
	}

	.aside {
		min-width: 0;
		align-self: end;
	}

	@media (min-width: 64rem) {
		.with-aside .layout {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			gap: 4rem;
		}
	}
</style>
