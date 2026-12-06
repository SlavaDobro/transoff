<script lang="ts">
	import PageHero from '#lib/components/PageHero.svelte';
	import Sections from '#lib/components/Sections.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import RouteSurvey from '#lib/components/RouteSurvey.svelte';
	import CityAccess from '#lib/components/CityAccess.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import MezhgorodPage from '#lib/components/MezhgorodPage.svelte';
	import { nbsp, tel } from '#lib/format.ts';
	import { serviceCargo } from '#lib/vehicles.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const d = $derived(data.division);
	/** У негабарита проверка маршрута встаёт сразу после блока «Не всякая техника — негабарит». */
	const cut = $derived(d.id === 'negabarit' ? d.sections.findIndex((s) => s.type === 'compare') + 1 : -1);
</script>

<Seo title={d.metaTitle} description={d.metaDescription} />

<!-- у «Межгорода» своя раскладка, остальные направления собираются из общих блоков -->
{#if d.id === 'mezhgorod'}
	<MezhgorodPage {d} services={data.services} />
{:else}

<PageHero title={d.title} lead={d.lead} sign={{ id: d.id, label: d.sign }} tone={d.id}>
	{#snippet aside()}
		{#if d.id === 'negabarit'}
			<figure class="gauge-fig">
				<div class="gauge-rig"><Vehicle id="tral" cargo={{ l: 8.2, h: 3.3 }} gauge over /></div>
				<figcaption>{nbsp('С грузом высотой 3,3 м автопоезд выше 4 метров: это негабарит, нужно разрешение. Пришлите размеры, и мы проверим ваш груз.')}</figcaption>
			</figure>
		{:else}
			<CityAccess />
		{/if}
	{/snippet}
	<div class="hero-actions">
		<a class="btn btn-light" href="#raschet">Рассчитать перевозку</a>
		{#if d.phone}
			<a class="hero-phone nums" href={tel(d.phone)}>{d.phone}</a>
		{/if}
		{#each d.messengers ?? [] as m (m.href)}
			<a class="hero-messenger" href={m.href} target="_blank" rel="noopener">{m.label}</a>
		{/each}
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
										{#each s.specs.slice(0, 3) as spec (spec.label)}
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

{#if cut > 0}
	<Sections sections={d.sections.slice(0, cut)} />
	<RouteSurvey />
	<Sections sections={d.sections.slice(cut)} />
{:else}
	<Sections sections={d.sections} />
{/if}

{#if d.faq?.length}
	<Faq items={d.faq} />
{/if}

{/if}

<style>
	.gauge-fig {
		display: grid;
		gap: 1rem;
	}

	.gauge-rig {
		color: #fff;
		--vehicle-fill: var(--color-night);
	}

	.gauge-fig figcaption {
		max-width: 28rem;
		font-size: 0.9375rem;
		color: var(--color-haze);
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

	.hero-messenger {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding-inline: 1rem;
		border: 1px solid rgb(255 255 255 / 0.3);
		border-radius: 999px;
		font-weight: 500;
		transition: border-color 150ms var(--ease-out);
	}

	@media (hover: hover) {
		.hero-messenger:hover {
			border-color: #fff;
		}
	}

	.services {
		padding-block: var(--section-y) 0;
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
