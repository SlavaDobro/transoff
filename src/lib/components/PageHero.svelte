<script lang="ts">
	import { url } from '#lib/url.ts';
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
		/** Фон направления: разметка трассы, чертёжная сетка или кольца города. Без него сетка огней. */
		tone?: DivisionId;
	};

	let { title, lead, crumbs = [], sign, aside, children, tone }: Props = $props();
</script>

<section class="page-hero on-dark tone-{tone ?? 'lights'}" class:with-aside={!!aside}>
	<div class="wrap">
		{#if crumbs.length}
			<nav class="crumbs" aria-label="Хлебные крошки">
				<ol>
					<li><a href={url('/')}>Главная</a></li>
					{#each crumbs as crumb (crumb.href)}
						<li><a href={url(crumb.href)}>{crumb.label}</a></li>
					{/each}
				</ol>
			</nav>
		{/if}

		<div class="layout">
			<div class="main">
				{#if sign}
					{#if sign.href}
						<a class="sign sign-{sign.id}" href={url(sign.href)}>{sign.label}</a>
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
		position: relative;
		isolation: isolate;
		padding-block: 7rem clamp(2.5rem, 1rem + 3.5vw, 4rem);
		background:
			radial-gradient(70% 110% at 92% 0%, #173aa3 0%, #0c215f 45%, transparent 80%),
			var(--color-night);
		color: #fff;
		overflow: hidden;
	}

	/* сетка огней уходит в темноту к тексту */
	.page-hero::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0;
		background-image: radial-gradient(circle, rgb(127 176 255 / 0.42) 1.1px, transparent 1.7px);
		background-size: 12px 12px;
		mask-image: radial-gradient(55% 80% at 88% 20%, #000 0%, transparent 100%);
	}

	/* межгород: прерывистая разметка полос уходит вправо */
	.tone-mezhgorod::before {
		background-image:
			repeating-linear-gradient(90deg, rgb(127 176 255 / 0.4) 0 2.5rem, transparent 2.5rem 4.5rem),
			repeating-linear-gradient(90deg, rgb(127 176 255 / 0.22) 0 2.5rem, transparent 2.5rem 4.5rem);
		background-size:
			100% 2px,
			100% 2px;
		background-position:
			0 62%,
			2rem 82%;
		background-repeat: no-repeat;
		mask-image: linear-gradient(90deg, transparent 30%, #000 100%);
	}

	/* негабарит: чертёжная сетка, как на проекте перевозки */
	.tone-negabarit::before {
		background-image:
			linear-gradient(rgb(127 176 255 / 0.16) 1px, transparent 1px),
			linear-gradient(90deg, rgb(127 176 255 / 0.16) 1px, transparent 1px),
			linear-gradient(rgb(127 176 255 / 0.07) 1px, transparent 1px),
			linear-gradient(90deg, rgb(127 176 255 / 0.07) 1px, transparent 1px);
		background-size:
			5rem 5rem,
			5rem 5rem,
			1rem 1rem,
			1rem 1rem;
		mask-image: radial-gradient(60% 90% at 85% 40%, #000 0%, transparent 100%);
	}

	/* город: кольца расходятся от центра */
	.tone-gorod::before {
		background-image: repeating-radial-gradient(
			circle at 80% 45%,
			transparent 0 3.9rem,
			rgb(127 176 255 / 0.22) 3.9rem calc(3.9rem + 1px),
			transparent calc(3.9rem + 1px) 4rem
		);
		mask-image: radial-gradient(50% 75% at 80% 45%, #000 0%, transparent 100%);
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
		color: var(--color-mist);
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
