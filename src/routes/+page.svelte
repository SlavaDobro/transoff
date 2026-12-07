<script lang="ts">
	import { url } from '#lib/url.ts';
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import Hero from '#lib/components/Hero.svelte';
	import CargoFit from '#lib/components/CargoFit.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import DocStack from '#lib/components/DocStack.svelte';
	import Clients from '#lib/components/Clients.svelte';
	import RouteSteps from '#lib/components/RouteSteps.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp } from '#lib/format.ts';
	import { countUp } from '#lib/count-up.ts';
	import { vehicles } from '#lib/vehicles.ts';
	import type { DivisionId, VehicleId } from '#lib/content/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const rows: Record<DivisionId, { title: string; fleet: VehicleId[]; cargo?: { l: number; h: number } }> = {
		mezhgorod: { title: 'Габаритные грузы по России и СНГ', fleet: ['euro'] },
		negabarit: { title: 'Техника и оборудование на тралах', fleet: ['tral'], cargo: { l: 8.2, h: 3.3 } },
		gorod: { title: 'Доставка внутри города', fleet: ['gazel', 'five'] }
	};

	/** Все машины нарисованы в одном масштабе: ширина рисунка пропорциональна длине машины. */
	const share = (id: VehicleId) => (((vehicles[id].total + 0.6) * 36 + 32) / (20.6 * 36 + 32)) * 100;

	let directions = $state<HTMLElement>();

	/** На телефоне сначала видно шесть преимуществ, остальные по кнопке: список не растягивается на три экрана. */
	const FIRST = 6;
	let allAdvantages = $state(false);

	onMount(() => {
		if (!directions) return;
		gsap.registerPlugin(ScrollTrigger);
		const mm = gsap.matchMedia();
		// машины медленно едут навстречу прокрутке; при «уменьшить движение» стоят на месте
		mm.add('(prefers-reduced-motion: no-preference)', () => {
			gsap.utils.toArray<HTMLElement>('.rig', directions).forEach((rig) => {
				gsap.fromTo(
					rig,
					{ xPercent: 9 },
					{
						xPercent: -9,
						ease: 'none',
						scrollTrigger: { trigger: rig, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
					}
				);
			});
		});
		return () => mm.revert();
	});
</script>

<Seo
	title="Грузоперевозки по России и СНГ для юридических лиц — Трансофф"
	description="Федеральная транспортная компания Трансофф: грузы компаний по России и СНГ, негабарит и доставка внутри города в Москве и других городах. Еврофуры, машины до 5 и 1,5 тонны, сборные грузы, тралы и разрешения."
/>

<Hero />

<section class="fit-section" id="podbor">
	<div class="wrap">
		<CargoFit>
			{#snippet head()}
				<header class="section-head">
					<h2 class="display h-section">Какая машина нужна под ваш груз</h2>
					<p class="lead">
						Введите массу и размеры. Покажем подходящий транспорт и подскажем, потребуется ли
						разрешение на негабарит.
					</p>
				</header>
			{/snippet}
		</CargoFit>
	</div>
</section>

<section class="directions" bind:this={directions}>
	<div class="wrap">
		<header class="section-head">
			<h2 class="display h-section">Три направления в одной компании</h2>
		</header>

		{#each data.nav.divisions as d (d.id)}
			{@const row = rows[d.id]}
			{@const list = data.nav.services.filter((s) => s.division === d.id)}
			<article class="direction">
				<div class="direction-text">
					<a class="sign sign-lg sign-on-light sign-{d.id}" href={url(`/${d.path}`)}>{d.sign}</a>
					<h3 class="display h-block">{row.title}</h3>
					<p>{nbsp(d.lead)}</p>
					{#if list.length}
						<ul class="service-links">
							{#each list as s (s.path)}
								<li><a class="link" href={url(`/${s.path}`)}>{s.title}</a></li>
							{/each}
						</ul>
					{:else}
						<a class="link" href={url(`/${d.path}`)}>Подробнее о направлении</a>
					{/if}
				</div>
				<div class="road" aria-hidden="true">
					<div class="rig">
						{#each row.fleet as id (id)}
							<div style:width="{share(id)}%">
								<Vehicle {id} cargo={row.cargo} over={d.id === 'negabarit'} fit />
							</div>
						{/each}
					</div>
				</div>
			</article>
		{/each}
	</div>
</section>

<section class="facts on-dark" aria-labelledby="facts-title">
	<div class="wrap">
		<h2 class="display h-section facts-title" id="facts-title">Почему выбирают Трансофф</h2>
		<dl>
			{#each data.stats as stat, i (stat.label)}
				<div>
					<dt>{stat.label}</dt>
					<dd class="display nums" use:countUp={i * 120}>{stat.value}</dd>
				</div>
			{/each}
		</dl>
		<ul class="advantages" id="advantages" class:open={allAdvantages}>
			{#each data.advantages as a, i (a.title)}
				<li class:extra={i >= FIRST}>
					<h3>{a.title}</h3>
					<p>{nbsp(a.text)}</p>
				</li>
			{/each}
		</ul>
		{#if data.advantages.length > FIRST}
			<button
				type="button"
				class="more"
				aria-expanded={allAdvantages}
				aria-controls="advantages"
				onclick={() => (allAdvantages = !allAdvantages)}
			>
				{allAdvantages ? 'Свернуть' : `Ещё ${data.advantages.length - FIRST} причин`}
				<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" /></svg>
			</button>
		{/if}
		<Clients />
	</div>
</section>

<section class="process">
	<div class="wrap process-grid">
		<div>
			<h2 class="display h-section">От заявки до подачи машины</h2>
			<div class="steps"><RouteSteps items={data.steps} /></div>
		</div>
		<div>
			<h2 class="display h-block perks-title">Что вы получаете</h2>
			<ul class="perks">
				{#each data.perks as perk (perk.title)}
					<li>
						<h3>{perk.title}</h3>
						<p>{nbsp(perk.text)}</p>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<DocStack />

<section class="journal">
	<div class="wrap">
		<header class="journal-head">
			<h2 class="display h-section">Статьи о перевозках</h2>
			<a class="link" href={url('/stati')}>Все статьи</a>
		</header>
		<ul class="article-list">
			{#each data.articles as article (article.slug)}
				<li>
					<a href={url(`/stati/${article.slug}`)}>
						<span class="meta">{article.category}, <time datetime={article.date}>{article.dateLabel}</time></span>
						<h3>{nbsp(article.title)}</h3>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	section:not(:first-of-type) {
		padding-block: var(--section-y);
	}

	.section-head {
		display: grid;
		gap: 1rem;
		max-width: 46rem;
		margin-bottom: clamp(1.5rem, 1rem + 2vw, 2.5rem);
	}

	.section-head .lead {
		color: var(--color-body);
		max-width: 36rem;
	}

	/* разделитель из огоньков — тот же мотив, что и карта на первом экране */
	.direction {
		border-top: 0 !important;
		background: var(--seam);
	}

	.fit-section {
		background: var(--color-paper);
	}

	/* направления */
	.directions {
		padding-top: 0 !important;
		overflow-x: clip;
	}

	.direction {
		display: grid;
		gap: 2rem;
		padding-block: var(--block-y);
		border-top: 1px solid var(--color-line);
	}

	/* у последнего направления отступ снизу даёт сама секция, не удваиваем */
	.direction:last-child {
		padding-bottom: 0;
	}

	.direction-text {
		display: grid;
		gap: 1rem;
		justify-items: start;
		align-content: start;
	}

	.direction-text p {
		max-width: 34rem;
		color: var(--color-body);
	}

	.service-links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
	}

	.service-links a,
	.direction-text > .link {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 500;
	}

	.road {
		align-self: end;
		min-width: 0;
		color: var(--color-ink);
		--vehicle-fill: var(--color-paper);
	}

	.rig {
		display: flex;
		align-items: flex-end;
	}

	/* факты */
	.facts {
		position: relative;
		background:
			radial-gradient(60% 120% at 80% 0%, rgb(23 58 163 / 0.9), transparent 70%),
			var(--color-night);
		color: #fff;
		padding-block: var(--section-y) !important;
		overflow: hidden;
	}

	.facts::before {
		content: '';
		position: absolute;
		inset: 0;
		background-image: radial-gradient(circle, rgb(127 176 255 / 0.3) 1px, transparent 1.6px);
		background-size: 14px 14px;
		mask-image: linear-gradient(100deg, transparent 20%, #000 90%);
		pointer-events: none;
	}

	.facts .wrap {
		position: relative;
	}

	.facts dl {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 2rem 1.5rem;
	}

	.facts dl > div {
		display: flex;
		flex-direction: column-reverse;
		gap: 0.35rem;
	}

	.facts dd {
		font-size: clamp(2.75rem, 1.8rem + 3.6vw, 5rem);
		font-weight: 300;
		line-height: 1;
		text-shadow: 0 0 2rem rgb(127 176 255 / 0.45);
	}

	.facts dt {
		font-size: 0.9375rem;
		color: var(--color-haze);
	}

	.facts-title {
		margin-bottom: clamp(2rem, 4vw, 3rem);
	}

	/* согласованные преимущества: короткие пункты сеткой под цифрами, разделены линиями, а не карточками */
	.advantages {
		display: grid;
		column-gap: 1.5rem;
		margin-top: clamp(2.5rem, 5vw, 4rem);
	}

	.advantages li {
		padding-block: 1rem 1.25rem;
		border-top: 1px solid rgb(255 255 255 / 0.14);
	}

	.advantages h3 {
		font-weight: 500;
		font-size: 1.0625rem;
		line-height: 1.3;
	}

	.advantages p {
		margin-top: 0.3rem;
		font-size: 0.9375rem;
		line-height: 1.45;
		color: var(--color-haze);
	}

	.more {
		display: none;
	}

	@media (max-width: 47.99rem) {
		.advantages:not(.open) .extra {
			display: none;
		}

		.more {
			display: inline-flex;
			align-items: center;
			gap: 0.5rem;
			min-height: 2.75rem;
			margin-top: 0.5rem;
			padding: 0 1.1rem;
			border: 1px solid rgb(255 255 255 / 0.35);
			border-radius: 999px;
			font-weight: 500;
			font-size: 0.9375rem;
			transition: scale 150ms var(--ease-out);
		}

		.more:active {
			scale: 0.96;
		}

		.more svg {
			width: 1.1rem;
			height: 1.1rem;
			fill: none;
			stroke: currentColor;
			stroke-width: 1.6;
			stroke-linecap: round;
			stroke-linejoin: round;
			transition: rotate 200ms var(--ease-out);
		}

		.more[aria-expanded='true'] svg {
			rotate: 180deg;
		}
	}

	/* порядок работы */
	.process-grid {
		display: grid;
		gap: 3rem;
	}

	.steps {
		display: grid;
		margin-top: clamp(1.5rem, 4vw, 2.5rem);
	}

	.perks h3 {
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.3;
		margin-bottom: 0.3rem;
	}

	.perks p {
		color: var(--color-body);
		max-width: 34rem;
	}

	.perks-title {
		margin-bottom: 1.25rem;
	}

	.perks {
		display: grid;
		gap: 1px;
		border-radius: 1.25rem;
		overflow: hidden;
		background: var(--color-line);
	}

	.perks li {
		padding: 1.25rem 1.4rem;
		background: #fff;
	}

	/* статьи */
	.journal-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: clamp(1.5rem, 4vw, 2.5rem);
	}

	.journal-head a {
		font-weight: 500;
	}

	.article-list a {
		display: grid;
		gap: 0.4rem;
		padding-block: 1.4rem;
		border-top: 1px solid var(--color-line);
		transition: color 150ms var(--ease-out);
	}

	.article-list li:last-child a {
		border-bottom: 1px solid var(--color-line);
	}

	.article-list h3 {
		font-family: var(--font-display);
		font-weight: 350;
		font-size: clamp(1.35rem, 1.15rem + 0.9vw, 1.9rem);
		line-height: 1.15;
		letter-spacing: -0.02em;
		max-width: 26em;
	}

	.meta {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	@media (hover: hover) {
		.article-list a:hover {
			color: var(--color-road);
		}
	}

	@media (min-width: 48rem) {
		.facts dl {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.advantages {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.article-list a {
			grid-template-columns: 16rem minmax(0, 1fr);
			align-items: baseline;
			gap: 2rem;
		}
	}

	@media (min-width: 64rem) {
		.direction {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			gap: 3rem;
			align-items: end;
		}

		.advantages {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}

		.process-grid {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			gap: 5rem;
		}

		.perks-title {
			margin-top: 0.6rem;
		}
	}

	@media (min-width: 80rem) {
		.advantages {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
</style>
