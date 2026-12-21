<script lang="ts">
	/*
	  «О компании» в трёх сценах:
	  кто мы, корпоративная культура, слово директора и закреплённые статьи;
	  поле из 1000 огоньков, по одному на заказ за месяц: при прокрутке строки загораются по очереди,
	  как табло (CSS scroll-driven animations; без поддержки или при «уменьшить движение» поле горит сразу);
	  автопарк в одном масштабе на одной дороге, ценности и отзывы клиентов.
	*/
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import Culture from '#lib/components/Culture.svelte';
	import PinnedArticles from '#lib/components/PinnedArticles.svelte';
	import FleetStrip from '#lib/components/FleetStrip.svelte';
	import { aboutShots } from '#lib/content/fleet.ts';
	import { nbsp } from '#lib/format.ts';
	import { vehicles, ru } from '#lib/vehicles.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const about = $derived(data.about);

	/** 1000 огоньков: 20 строк по 50. */
	const ROWS = 20;

	/** Машины своего парка в одном масштабе. Ширина ячейки пропорциональна длине машины. */
	const FLEET = [
		{ id: 'gazel', load: 'до 1,5 т' },
		{ id: 'five', load: 'до 5 т' },
		{ id: 'euro', load: 'до 20 т' }
	] as const;

</script>

<Seo
	title="О компании Трансофф — грузоперевозки для юридических лиц"
	description="Трансофф: федеральная транспортная компания для бизнеса. Больше 100 машин, больше 1000 заказов в месяц, перевозки по России и СНГ, головной офис в Москве."
/>

<PageHero title="О компании" lead={about.lead}>
	{#snippet aside()}
		<dl class="stats">
			{#each data.stats as stat, ix (ix)}
				<div>
					<dt>{stat.label}</dt>
					<dd class="display nums">{stat.value}</dd>
				</div>
			{/each}
		</dl>
	{/snippet}
</PageHero>

<!-- кто мы -->
<section class="intro">
	<div class="wrap grid-2">
		<h2 class="display h-block">{nbsp(about.title)}</h2>
		<div class="text">
			{#each about.intro as p, i (i)}
				<p>{nbsp(p)}</p>
			{/each}
		</div>
	</div>
</section>

<!-- корпоративная культура и слово директора -->
<Culture culture={about.culture} ceo={about.ceo} />

<!-- закреплённые статьи -->
<PinnedArticles title={about.articles.title} articles={data.pinned} />

<!-- месяц огней -->
<section class="month on-dark" aria-labelledby="month-title">
	<div class="wrap month-grid">
		<div class="month-text">
			<h2 class="display h-section" id="month-title">{about.month.title}</h2>
			<p class="lead">{nbsp(about.month.text)}</p>
			<ul class="facts">
				{#each about.month.facts as fact, ix (ix)}
					<li>{nbsp(fact)}</li>
				{/each}
			</ul>
		</div>
		<div class="board" aria-hidden="true">
			{#each { length: ROWS } as _, i (i)}
				<span class="lights" style:--i={i}></span>
			{/each}
		</div>
	</div>
</section>

<!-- автопарк -->
<section class="fleet">
	<div class="wrap">
		<h2 class="display h-block">{about.fleet.title}</h2>
	</div>

	<!-- стоянка: настоящие машины автопарка в один ряд, кадры целиком -->
	<div class="lot-gap">
		<FleetStrip shots={about.fleet.shots ?? aboutShots} label="Фото машин автопарка Трансофф" />
	</div>

	<div class="wrap">
		<figure class="lineup">
			<ul class="road">
				{#each FLEET as f (f.id)}
					{@const v = vehicles[f.id]}
					<li class="car car-{f.id}">
						<Vehicle id={f.id} fit bodyLabel="кузов {ru(v.body?.l ?? 0)} м" />
						<p><span class="car-name">{v.name}</span> <span class="nums">{f.load}</span></p>
					</li>
				{/each}
			</ul>
			<figcaption>Газель, 5-тонник и еврофура в одном масштабе</figcaption>
		</figure>
	</div>
</section>

<!-- ценности -->
<section class="values">
	<div class="wrap grid-2">
		<h2 class="display h-block">На чём держится работа</h2>
		<ul>
			{#each about.values as value, ix (ix)}
				<li>
					<h3>{value.title}</h3>
					<p>{nbsp(value.text)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- отзывы -->
<section class="reviews" aria-labelledby="reviews-title">
	<div class="wrap">
		<h2 class="display h-block" id="reviews-title">Что пишут клиенты</h2>
		<ul class="quotes">
			{#each data.reviews as r, ix (ix)}
				<li>
					<blockquote>
						<p>{nbsp(r.text)}</p>
					</blockquote>
					<p class="who">{r.name}</p>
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

	/* кто мы */
	.intro {
		padding-block: var(--section-y);
	}

	/* месяц огней */
	.month {
		position: relative;
		padding-block: var(--section-y);
		background:
			radial-gradient(60% 100% at 85% 50%, rgb(23 58 163 / 0.75), transparent 70%),
			var(--color-night);
		color: #fff;
		/* clip, а не hidden: hidden делает полосу контейнером прокрутки, и поле огоньков перестаёт следить за страницей */
		overflow: clip;
	}

	.month-grid {
		display: grid;
		gap: 2.5rem;
		align-items: center;
	}

	.month-text {
		display: grid;
		gap: 1.25rem;
		align-content: start;
	}

	.month .lead {
		max-width: 32rem;
		color: var(--color-mist);
	}

	.facts {
		display: grid;
		gap: 0.6rem;
		margin-top: 0.5rem;
	}

	.facts li {
		position: relative;
		padding-left: 1.25rem;
		color: var(--color-mist);
	}

	.facts li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.55em;
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		background: var(--color-beacon);
		box-shadow: 0 0 0.5rem rgb(156 192 255 / 0.8);
	}

	/* поле: 20 строк по 50 огоньков */
	.board {
		display: grid;
		width: 100%;
	}

	.lights {
		position: relative;
		display: block;
		aspect-ratio: 50 / 1;
		background: radial-gradient(circle, rgb(157 179 232 / 0.3) 0 22%, transparent 30%) 0 0 / 2% 100% repeat-x;
	}

	.lights::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(
				circle,
				#e6efff 0 20%,
				rgb(127 176 255 / 0.55) 30%,
				transparent 55%
			)
			0 0 / 2% 100% repeat-x;
	}

	/* строки загораются по очереди слева направо, как табло */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			.board {
				view-timeline: --board block;
			}

			.lights::after {
				animation: fill linear both;
				animation-timeline: --board;
				animation-range: cover calc(18% + var(--i) * 1.6%) cover calc(19.6% + var(--i) * 1.6%);
			}
		}
	}

	@keyframes fill {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}

	/* автопарк */
	.fleet {
		padding-block: var(--section-y) var(--block-y);
	}

	.lot-gap {
		margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
	}

	.lineup {
		display: grid;
		gap: 0.75rem;
		margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
	}

	.road {
		display: grid;
		/* доли = ширина рисунка Vehicle с fit: (длина машины + 0,6 м) × 36 + 32, тогда масштаб у всех один */
		grid-template-columns: minmax(0, 287.6fr) minmax(0, 352.4fr);
		gap: 1.5rem 1rem;
		align-items: end;
		color: var(--color-ink);
		--vehicle-fill: var(--color-paper);
	}

	.car {
		display: grid;
		gap: 0.5rem;
		min-width: 0;
	}

	.car-euro {
		grid-column: 1 / -1;
	}

	.car p {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.6rem;
		font-size: 0.9375rem;
	}

	.car-name {
		font-weight: 550;
	}

	.car .nums {
		color: var(--color-muted);
	}

	.lineup figcaption {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	/* ценности */
	.values {
		padding-block: var(--block-y);
	}

	.values .grid-2 {
		padding-top: var(--block-y);
		background: var(--seam);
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

	/* отзывы */
	.reviews {
		padding-block: var(--block-y) var(--section-y);
	}

	.reviews .wrap {
		display: grid;
		gap: clamp(1.5rem, 1rem + 2vw, 2.5rem);
		padding-top: var(--block-y);
		background: var(--seam);
	}

	.quotes {
		columns: 1;
		column-gap: 1.25rem;
	}

	.quotes li {
		display: grid;
		gap: 0.9rem;
		break-inside: avoid;
		margin-bottom: 1.25rem;
		padding: clamp(1.25rem, 2.5vw, 1.75rem);
		border-radius: 1.25rem;
		background: #fff;
		box-shadow: 0 20px 40px -32px rgb(3 8 30 / 0.45);
	}

	blockquote p {
		color: var(--color-body);
		line-height: 1.55;
	}

	blockquote p::before {
		content: '«';
	}

	blockquote p::after {
		content: '»';
	}

	.who {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-weight: 550;
		font-size: 0.9375rem;
	}

	.who::before {
		content: '';
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--color-road);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.5);
	}

	@media (min-width: 48rem) {
		.values ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.quotes {
			columns: 2;
		}
	}

	@media (min-width: 64rem) {
		.grid-2 {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			gap: 3rem;
		}

		.month-grid {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			gap: 4rem;
		}

		/* все три машины на одной дороге, ширина по длине машины */
		.road {
			grid-template-columns: minmax(0, 287.6fr) minmax(0, 352.4fr) minmax(0, 654.8fr);
			gap: 2rem;
		}

		.car-euro {
			grid-column: auto;
		}

		.quotes {
			columns: 3;
		}
	}
</style>
