<script lang="ts">
	import PageHero from '#lib/components/PageHero.svelte';
	import Sections from '#lib/components/Sections.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp, tel } from '#lib/format.ts';
	import { serviceCargo } from '#lib/vehicles.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const d = $derived(data.division);
</script>

<Seo title={d.metaTitle} description={d.metaDescription} />

<PageHero title={d.title} lead={d.lead} sign={{ id: d.id, label: d.sign }}>
	{#snippet aside()}
		<ul class="points">
			{#each d.points as point (point)}
				<li>{nbsp(point)}</li>
			{/each}
		</ul>
	{/snippet}
	<div class="hero-actions">
		<a class="btn btn-light" href="#raschet">Рассчитать перевозку</a>
		{#if d.phone}
			<a class="hero-phone nums" href={tel(d.phone)}>{d.phone}</a>
		{/if}
	</div>
</PageHero>

{#if data.services.length}
	<section class="services">
		<div class="wrap">
			<h2 class="display h-section">Услуги направления</h2>
			<ul>
				{#each data.services as s (s.path)}
					<li>
						<a href="/{s.path}">
							<div class="service-text">
								<h3 class="display h-block">{s.title}</h3>
								<p>{nbsp(s.note)}</p>
								{#if s.specs.length}
									<dl class="nums">
										{#each s.specs as spec (spec.label)}
											<div><dt>{spec.label}</dt><dd>{spec.value}</dd></div>
										{/each}
									</dl>
								{/if}
							</div>
							{#if s.vehicle}
								<div class="service-rig" aria-hidden="true"><Vehicle id={s.vehicle} cargo={serviceCargo[s.path]} over /></div>
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</section>
{/if}

<Sections sections={d.sections} />

{#if d.faq?.length}
	<Faq items={d.faq} />
{/if}

<style>
	.points {
		display: grid;
		border-top: 1px solid rgb(255 255 255 / 0.2);
	}

	.points li {
		padding-block: 0.9rem;
		border-bottom: 1px solid rgb(255 255 255 / 0.2);
		color: var(--color-mist);
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem 1.75rem;
		margin-top: 0.75rem;
	}

	.hero-phone {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-family: var(--font-display);
		font-weight: 350;
		font-size: 2rem;
		line-height: 1;
	}

	.services {
		padding-block: clamp(3rem, 7vw, 6rem) 0;
	}

	.services ul {
		margin-top: clamp(1.5rem, 4vw, 2.5rem);
	}

	.services a {
		display: grid;
		gap: 1.5rem;
		padding-block: clamp(1.5rem, 3vw, 2.25rem);
		border-top: 1px solid var(--color-line);
		transition: background-color 150ms var(--ease-out);
	}

	.services li:last-child a {
		border-bottom: 1px solid var(--color-line);
	}

	.service-text {
		display: grid;
		gap: 0.6rem;
		align-content: start;
	}

	.service-text h3 {
		transition: color 150ms var(--ease-out);
	}

	.service-text p {
		color: var(--color-body);
		max-width: 30rem;
	}

	.service-text dl {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 2rem;
		margin-top: 0.5rem;
		font-size: 0.9375rem;
	}

	.service-text dt {
		font-size: 0.8125rem;
		color: var(--color-muted);
	}

	.service-text dd {
		font-weight: 550;
	}

	.service-rig {
		align-self: end;
		--vehicle-fill: var(--color-paper);
	}

	@media (hover: hover) {
		.services a:hover h3 {
			color: var(--color-road);
		}
	}

	@media (min-width: 56rem) {
		.services a {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			gap: 3rem;
			align-items: end;
		}
	}
</style>
