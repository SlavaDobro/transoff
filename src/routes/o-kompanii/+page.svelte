<script lang="ts">
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo
	title="О компании Трансофф — грузоперевозки для юридических лиц"
	description="Трансофф: транспортно-логистическая компания для бизнеса. Собственный автопарк, перевозки по России и СНГ, головной офис в Москве."
/>

<PageHero title="О компании" lead={data.about.lead}>
	{#snippet aside()}
		<dl class="stats">
			{#each data.stats as stat (stat.label)}
				<div>
					<dt>{stat.label}</dt>
					<dd class="display nums">{stat.value}</dd>
				</div>
			{/each}
		</dl>
	{/snippet}
</PageHero>

<section class="about">
	<div class="wrap grid-2">
		<h2 class="display h-block">{nbsp(data.about.title)}</h2>
		<div class="text">
			{#each data.about.paragraphs as p, i (i)}
				<p>{nbsp(p)}</p>
			{/each}
		</div>
	</div>
</section>

<section class="values">
	<div class="wrap grid-2">
		<h2 class="display h-block">На чём держится работа</h2>
		<ul>
			{#each data.about.values as value (value.title)}
				<li>
					<h3>{value.title}</h3>
					<p>{nbsp(value.text)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.stats {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.75rem 1.5rem;
	}

	.stats div {
		display: flex;
		flex-direction: column-reverse;
		gap: 0.3rem;
	}

	.stats dd {
		font-size: clamp(2.5rem, 1.9rem + 2.2vw, 3.75rem);
		line-height: 0.9;
		white-space: nowrap;
	}

	.stats dt {
		font-size: 0.9375rem;
		color: var(--color-haze);
	}

	.about {
		padding-block: clamp(3rem, 7vw, 6rem) clamp(2.5rem, 5vw, 4.5rem);
	}

	.values {
		padding-bottom: clamp(4rem, 8vw, 7rem);
	}

	.values .grid-2 {
		padding-top: clamp(2.5rem, 5vw, 4.5rem);
		border-top: 1px solid var(--color-line);
	}

	.grid-2 {
		display: grid;
		gap: 1.5rem;
	}

	.text {
		display: grid;
		gap: 1em;
		max-width: 42rem;
		font-size: 1.0625rem;
	}

	.values ul {
		display: grid;
		gap: 0 2.5rem;
	}

	.values li {
		display: grid;
		gap: 0.35rem;
		align-content: start;
		padding-block: 1.1rem;
		border-top: 1px solid var(--color-line);
	}

	.values h3 {
		font-weight: 550;
		font-size: 1.0625rem;
	}

	.values p {
		color: var(--color-body);
	}

	@media (min-width: 48rem) {
		.values ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 64rem) {
		.grid-2 {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			gap: 3rem;
		}
	}
</style>
