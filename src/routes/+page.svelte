<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import Hero from '#lib/components/Hero.svelte';
	import CargoFit from '#lib/components/CargoFit.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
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
		gorod: { title: 'Доставка по городу и области', fleet: ['gazel', 'five'] }
	};

	/** Все машины нарисованы в одном масштабе: ширина рисунка пропорциональна длине машины. */
	const share = (id: VehicleId) => (((vehicles[id].total + 0.6) * 36 + 32) / (20.6 * 36 + 32)) * 100;

	let directions = $state<HTMLElement>();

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
	description="Трансофф: габаритные, негабаритные и городские перевозки для бизнеса на одном сайте. Еврофуры, машины до 5 и 1,5 тонны, сборные грузы, тралы и разрешения."
/>

<Hero />

<section class="fit-section" id="podbor">
	<div class="wrap">
		<header class="section-head">
			<h2 class="display h-section">Какая машина нужна под ваш груз</h2>
			<p class="lead">
				Введите массу и размеры. Покажем подходящий транспорт и подскажем, потребуется ли
				разрешение на негабарит.
			</p>
		</header>
		<CargoFit />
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
					<a class="sign sign-lg sign-on-light sign-{d.id}" href="/{d.path}">{d.sign}</a>
					<h3 class="display h-block">{row.title}</h3>
					<p>{nbsp(d.lead)}</p>
					{#if list.length}
						<ul class="service-links">
							{#each list as s (s.path)}
								<li><a class="link" href="/{s.path}">{s.title}</a></li>
							{/each}
						</ul>
					{:else}
						<a class="link" href="/{d.path}">Подробнее о направлении</a>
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

<section class="facts on-dark">
	<div class="wrap">
		<dl>
			{#each data.stats as stat, i (stat.label)}
				<div>
					<dt>{stat.label}</dt>
					<dd class="display nums" use:countUp={i * 120}>{stat.value}</dd>
				</div>
			{/each}
		</dl>
	</div>
</section>

<section class="process">
	<div class="wrap process-grid">
		<div>
			<h2 class="display h-section">От заявки до подачи машины</h2>
			<ol class="steps">
				{#each data.steps as step, i (step.title)}
					<li>
						<span class="num display" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
						<div>
							<h3>{step.title}</h3>
							<p>{nbsp(step.text)}</p>
						</div>
					</li>
				{/each}
			</ol>
		</div>
		<div>
			<h2 class="display h-block perks-title">Что получает клиент</h2>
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

<section class="reviews" aria-labelledby="reviews-title">
	<div class="wrap">
		<h2 class="display h-section" id="reviews-title">Отзывы клиентов</h2>
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex: область с прокруткой должна быть доступна с клавиатуры -->
	<ul class="review-list" tabindex="0" aria-label="Отзывы, прокрутка по горизонтали">
		{#each data.reviews as review (review.name)}
			<li>
				<blockquote>
					<p>{nbsp(review.text)}</p>
					<footer>{review.name}</footer>
				</blockquote>
			</li>
		{/each}
	</ul>
</section>

<section class="journal">
	<div class="wrap">
		<header class="journal-head">
			<h2 class="display h-section">Статьи о перевозках</h2>
			<a class="link" href="/stati">Все статьи</a>
		</header>
		<ul class="article-list">
			{#each data.articles as article (article.slug)}
				<li>
					<a href="/stati/{article.slug}">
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
		padding-block: clamp(4rem, 9vw, 8rem);
	}

	.section-head {
		display: grid;
		gap: 1rem;
		max-width: 46rem;
		margin-bottom: clamp(2rem, 5vw, 3.5rem);
	}

	.section-head .lead {
		color: var(--color-body);
		max-width: 36rem;
	}

	/* разделитель из огоньков — тот же мотив, что и карта на первом экране */
	.direction,
	.steps li {
		border-top: 0 !important;
		background: radial-gradient(circle, var(--color-edge) 1.1px, transparent 1.6px) 0 0 / 9px 3px repeat-x;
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
		padding-block: clamp(2rem, 5vw, 3.5rem);
		border-top: 1px solid var(--color-line);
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
		padding-block: clamp(3.5rem, 7vw, 6rem) !important;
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

	.facts div {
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

	/* порядок работы */
	.process-grid {
		display: grid;
		gap: 3rem;
	}

	.steps {
		display: grid;
		margin-top: clamp(1.5rem, 4vw, 2.5rem);
	}

	.steps li {
		display: grid;
		grid-template-columns: 3.75rem minmax(0, 1fr);
		gap: 1rem;
		padding-block: 1.25rem;
		border-top: 1px solid var(--color-line);
	}

	.num {
		font-size: 2.5rem;
		font-weight: 300;
		line-height: 1;
		color: var(--color-road);
	}

	.steps h3,
	.perks h3 {
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.3;
		margin-bottom: 0.3rem;
	}

	.steps p,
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

	/* отзывы */
	.reviews {
		background: var(--color-fog);
	}

	.review-list {
		display: flex;
		gap: 1rem;
		margin-top: clamp(1.5rem, 4vw, 2.5rem);
		padding-inline: max(clamp(1rem, 4vw, 4.5rem), (100vw - 96rem) / 2 + clamp(1rem, 4vw, 4.5rem));
		padding-block: 0.25rem 1rem;
		overflow-x: auto;
		scroll-snap-type: x proximity;
		scroll-padding-inline: clamp(1rem, 4vw, 4.5rem);
		scrollbar-width: thin;
	}

	.review-list li {
		flex: none;
		width: min(26rem, 84vw);
		scroll-snap-align: start;
	}

	blockquote {
		display: grid;
		gap: 1.25rem;
		align-content: space-between;
		height: 100%;
		padding: 1.75rem;
		border-radius: 1.25rem;
		background: #fff;
		box-shadow: 0 1px 0 rgb(11 26 74 / 0.04), 0 18px 40px -28px rgb(11 26 74 / 0.35);
	}

	blockquote footer {
		font-weight: 550;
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

		.process-grid {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			gap: 5rem;
		}

		.perks-title {
			margin-top: 0.6rem;
		}
	}
</style>
