<script lang="ts">
	import { url } from '#lib/url.ts';
	import PageHero from '#lib/components/PageHero.svelte';
	import Sections from '#lib/components/Sections.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp, tel } from '#lib/format.ts';
	import { serviceCargo } from '#lib/vehicles.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const s = $derived(data.service);
	const d = $derived(data.division);
	const hasAside = $derived(!!s.vehicle || !!s.specs?.length);
</script>

<Seo title={s.metaTitle} description={s.metaDescription} />

<PageHero
	title={s.title}
	lead={s.lead}
	crumbs={[{ href: '/' + d.path, label: d.sign }]}
	sign={{ id: d.id, label: d.sign, href: '/' + d.path }}
	aside={hasAside ? aside : undefined}
>
	<div class="hero-actions">
		<a class="btn btn-light" href="#raschet">Рассчитать перевозку</a>
		{#if d.phone}
			<a class="hero-phone nums" href={tel(d.phone)}>{d.phone}</a>
		{/if}
	</div>
</PageHero>

{#snippet aside()}
	<div class="spec-card">
		{#if s.vehicle}
			<div class="rig" aria-hidden="true"><Vehicle id={s.vehicle} cargo={serviceCargo[s.path]} over fit /></div>
		{/if}
		{#if s.specs?.length}
			<dl class="nums">
				{#each s.specs as spec (spec.label)}
					<div><dt>{spec.label}</dt><dd>{spec.value}</dd></div>
				{/each}
			</dl>
		{/if}
	</div>
{/snippet}

<Sections sections={s.sections} />

{#if s.faq?.length}
	<Faq items={s.faq} />
{/if}

<section class="siblings">
	<div class="wrap">
		<h2 class="display h-block">Ещё в направлении «{d.sign}»</h2>
		<ul>
			{#each data.siblings as item (item.path)}
				<li>
					<a href={url(`/${item.path}`)}>
						<span class="t">{item.title}</span>
						<span class="n">{nbsp(item.note)}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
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

	.spec-card {
		display: grid;
		gap: 1.5rem;
		--vehicle-fill: var(--color-night);
	}

	.rig {
		color: #fff;
	}

	.spec-card dl {
		display: grid;
		border-top: 1px solid rgb(255 255 255 / 0.2);
	}

	.spec-card dl div {
		display: flex;
		justify-content: space-between;
		gap: 1.5rem;
		padding-block: 0.7rem;
		border-bottom: 1px solid rgb(255 255 255 / 0.2);
	}

	.spec-card dt {
		color: var(--color-haze);
	}

	.spec-card dd {
		font-weight: 550;
		text-align: right;
	}

	.siblings {
		padding-block: var(--block-y) var(--section-y);
	}

	.siblings .wrap {
		display: grid;
		gap: 1.5rem;
	}

	.siblings ul {
		display: grid;
		gap: 1px;
		border-radius: 0.75rem;
		overflow: hidden;
		background: var(--color-line);
	}

	.siblings a {
		display: grid;
		gap: 0.2rem;
		height: 100%;
		padding: 1.25rem 1.4rem;
		background: #fff;
		transition: background-color 150ms var(--ease-out);
	}

	.siblings a:focus-visible {
		outline-offset: -3px;
	}

	.siblings .t {
		font-weight: 550;
	}

	.siblings .n {
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	@media (hover: hover) {
		.siblings a:hover {
			background: var(--color-paper);
		}
	}

	@media (min-width: 48rem) {
		.siblings ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		/* нечётная последняя ячейка занимает всю строку, чтобы не оставалось пустой клетки */
		.siblings li:last-child:nth-child(odd) {
			grid-column: 1 / -1;
		}
	}
</style>
