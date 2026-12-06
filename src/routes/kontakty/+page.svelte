<script lang="ts">
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { tel } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const c = $derived(data.nav.company);
	const lines = $derived(data.nav.divisions.filter((d) => d.phone));
</script>

<Seo
	title="Контакты Трансофф — телефоны, почта, адрес офиса"
	description="Контакты транспортной компании Трансофф: общая линия 8 (800) 201-77-89, прямые телефоны логистов по направлениям, офис в Москве у метро Белорусская."
/>

<PageHero title="Контакты" lead="Общая линия принимает любые заявки. Если направление уже понятно, быстрее позвонить логистам напрямую." />

<section class="contacts">
	<div class="wrap">
		<ul class="lines">
			<li>
				<p class="label">Общая линия</p>
				<a class="big nums" href={c.phoneHref}>{c.phone}</a>
				<a class="link" href="mailto:{c.email}">{c.email}</a>
			</li>
			<li>
				<p class="label">Руководитель отдела продаж</p>
				<a class="big nums" href={c.sales.phoneHref}>{c.sales.phone}</a>
			</li>
			{#each lines as d (d.id)}
				<li>
					<a class="sign sign-sm sign-on-light sign-{d.id}" href="/{d.path}">{d.sign}</a>
					<a class="big nums" href={tel(d.phone ?? '')}>{d.phone}</a>
					{#if d.email}<a class="link" href="mailto:{d.email}">{d.email}</a>{/if}
					{#if d.messengers?.length}
						<p class="messengers">
							{#each d.messengers as m (m.href)}
								<a class="link" href={m.href} target="_blank" rel="noopener">{m.label}</a>
							{/each}
						</p>
					{/if}
				</li>
			{/each}
		</ul>

		<div class="office">
			<h2 class="display h-block">Офис в Москве</h2>
			<address>{c.address}<br />{c.metro}</address>
			<ul class="socials">
				{#each c.socials as social (social.href)}
					<li><a class="link" href={social.href} target="_blank" rel="noopener">{social.label}</a></li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<style>
	.contacts {
		padding-block: clamp(2.5rem, 6vw, 5rem) clamp(4rem, 8vw, 7rem);
	}

	.lines {
		display: grid;
		gap: 1px;
		border-radius: 1.25rem;
		overflow: hidden;
		background: var(--color-line);
	}

	.lines li {
		display: grid;
		gap: 0.6rem;
		justify-items: start;
		align-content: start;
		padding: clamp(1.25rem, 3vw, 2rem);
		background: #fff;
	}

	.label {
		font-family: var(--font-display);
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.6;
	}

	.big {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-family: var(--font-display);
		font-weight: 350;
		font-size: clamp(1.625rem, 1.3rem + 1.1vw, 2.25rem);
		line-height: 1;
		white-space: nowrap;
	}

	.messengers {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5rem;
		font-weight: 500;
	}

	.messengers a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}

	.office {
		display: grid;
		gap: 1rem;
		margin-top: clamp(2.5rem, 6vw, 4rem);
	}

	address {
		font-style: normal;
		font-size: 1.0625rem;
		max-width: 30rem;
	}

	.socials {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
		font-weight: 500;
	}

	.socials a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}

	@media (min-width: 56rem) {
		.lines {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
