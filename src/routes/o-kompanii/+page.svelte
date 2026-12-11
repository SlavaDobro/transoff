<script lang="ts">
	/*
	  «О компании» в трёх сценах:
	  кто мы (текст и слово директора);
	  поле из 1000 огоньков, по одному на заказ за месяц: при прокрутке строки загораются по очереди,
	  как табло (CSS scroll-driven animations; без поддержки или при «уменьшить движение» поле горит сразу);
	  автопарк в одном масштабе на одной дороге, ценности и отзывы клиентов.
	*/
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import { url } from '#lib/url.ts';
	import { nbsp } from '#lib/format.ts';
	import { vehicles, ru } from '#lib/vehicles.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const about = $derived(data.about);
	const ceo = $derived(about.ceo);

	/** 1000 огоньков: 20 строк по 50. */
	const ROWS = 20;

	/** Машины своего парка в одном масштабе. Ширина ячейки пропорциональна длине машины. */
	const FLEET = [
		{ id: 'gazel', load: 'до 1,5 т' },
		{ id: 'five', load: 'до 5 т' },
		{ id: 'euro', load: 'до 20 т' }
	] as const;

	/* фото из автопарка заказчика, static/fleet */
	const PHOTOS = [
		{
			name: 'kolonna',
			w: [800, 1280],
			size: [1280, 852],
			sizes: '(min-width: 48rem) 62vw, 100vw',
			caption: 'Еврофуры до 20 т',
			alt: 'Колонна белых еврофур Трансофф с логотипом на тентах вдоль леса'
		},
		{
			name: 'tyagachi',
			w: [640, 1000],
			size: [1000, 665],
			sizes: '(min-width: 48rem) 31vw, 50vw',
			caption: 'Тягачи Foton',
			alt: 'Пять тягачей Foton Трансофф стоят в ряд, вид спереди'
		},
		{
			name: 'gazon',
			w: [640, 1000],
			size: [1000, 750],
			sizes: '(min-width: 48rem) 31vw, 50vw',
			caption: 'ГАЗон Next',
			alt: 'ГАЗон Next Трансофф с тентованным кузовом и логотипом'
		}
	] as const;
</script>

<Seo
	title="О компании Трансофф — грузоперевозки для юридических лиц"
	description="Трансофф: федеральная транспортная компания для бизнеса. Больше 100 машин, больше 1000 заказов в месяц, перевозки по России и СНГ, головной офис в Москве."
/>

<PageHero title="О компании" lead={about.lead}>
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

<!--
  Слово директора. Фигура стоит на стопке «летящих листов» из знака Трансофф:
  передний лист тёмный, с огоньками, как ночная карта, задние уходят вниз-влево.
  Голова и рука выходят за край листа, а рука показывает на цитату.
  При прокрутке задние листы отлетают дальше, как в логотипе при наведении.
-->
<section class="word" aria-labelledby="word-title">
	<div class="wrap word-grid">
		<figure class="stage">
			<span class="sheet sheet-back" aria-hidden="true"></span>
			<span class="sheet sheet-mid" aria-hidden="true"></span>
			<span class="sheet sheet-front" aria-hidden="true"></span>
			<img
				src={url('/team/anton-shaulov-900.webp')}
				srcset="{url('/team/anton-shaulov-520.webp')} 520w, {url('/team/anton-shaulov-900.webp')} 900w"
				sizes="(min-width: 64rem) 26rem, 80vw"
				width="900"
				height="1231"
				alt={ceo.photoAlt}
				loading="lazy"
				decoding="async"
			/>
		</figure>
		<div class="word-text">
			<h2 class="visually-hidden" id="word-title">Слово генерального директора</h2>
			<blockquote class="display quote">
				<p>{nbsp(ceo.quote)}</p>
			</blockquote>
			<div class="byline">
				<p class="byline-name display">{ceo.name}</p>
				<p class="byline-role">{ceo.role}</p>
				<a class="link byline-tg" href={ceo.telegram.href} target="_blank" rel="noopener">
					<svg viewBox="0 0 24 24" aria-hidden="true"
						><path d="M21 4.5 2.9 11.4c-.9.4-.9 1.4 0 1.7l4.6 1.4 1.8 5.4c.2.7 1 .9 1.5.4l2.6-2.4 4.7 3.5c.6.4 1.4.1 1.6-.6L22.4 6c.3-1.1-.5-1.9-1.4-1.5Zm-3.4 3.3-8.3 7.5-.4 3.5-1.4-4.4 10.1-6.6Z" /></svg
					>
					{ceo.telegram.label}
				</a>
			</div>
		</div>
	</div>
</section>

<!-- месяц огней -->
<section class="month on-dark" aria-labelledby="month-title">
	<div class="wrap month-grid">
		<div class="month-text">
			<h2 class="display h-section" id="month-title">{about.month.title}</h2>
			<p class="lead">{nbsp(about.month.text)}</p>
			<ul class="facts">
				{#each about.month.facts as fact (fact)}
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
		<div class="grid-2">
			<h2 class="display h-block">{about.fleet.title}</h2>
			<p class="text fleet-text">{nbsp(about.fleet.text)}</p>
		</div>

		<!-- настоящие машины автопарка: колонна еврофур крупно, рядом тягачи и ГАЗон -->
		<div class="photos">
			{#each PHOTOS as p (p.name)}
				<figure class="photo photo-{p.name}">
					<img
						src={url(`/fleet/${p.name}-${p.w[1]}.webp`)}
						srcset="{url(`/fleet/${p.name}-${p.w[0]}.webp`)} {p.w[0]}w, {url(`/fleet/${p.name}-${p.w[1]}.webp`)} {p.w[1]}w"
						sizes={p.sizes}
						width={p.size[0]}
						height={p.size[1]}
						alt={p.alt}
						loading="lazy"
						decoding="async"
					/>
					<figcaption>{p.caption}</figcaption>
				</figure>
			{/each}
		</div>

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
			{#each about.values as value (value.title)}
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
			{#each data.reviews as r (r.name)}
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

	/* слово директора */
	.word {
		padding-bottom: var(--section-y);
		overflow: clip;
	}

	.word-grid {
		display: grid;
		gap: 2rem;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.word-text {
		display: grid;
		gap: clamp(1.5rem, 1rem + 1.5vw, 2.5rem);
		align-content: center;
	}

	.quote {
		max-width: 34rem;
		font-size: clamp(1.375rem, 1rem + 1.4vw, 2.125rem);
		font-weight: 330;
		line-height: 1.3;
		letter-spacing: -0.01em;
		color: var(--color-ink);
		text-wrap: pretty;
	}

	/* кавычки берём из общего правила для цитат, цвет и интерлиньяж свои */
	.quote p {
		color: inherit;
		line-height: inherit;
	}

	.byline {
		display: grid;
		max-width: 34rem;
		gap: 0.2rem;
		justify-items: start;
		padding-top: 1.25rem;
		background: var(--seam);
	}

	.byline-name {
		font-size: 1.5rem;
		line-height: 1.2;
		color: var(--color-ink);
	}

	.byline-role {
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	.byline-tg {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		margin-top: 0.5rem;
	}

	.byline-tg svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: currentColor;
	}

	/*
	  Сцена: размер задаёт сама фотография. Листы занимают нижние три четверти,
	  поэтому голова оказывается над передним листом.
	*/
	.stage {
		position: relative;
		isolation: isolate;
		justify-self: center;
		width: min(100%, 19rem);
		aspect-ratio: 900 / 1231;
		/* задние листы сдвинуты вниз, оставляем им место */
		margin: 0 0 2.5rem;
	}

	.stage img {
		position: relative;
		z-index: 3;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: bottom;
		filter: drop-shadow(0 1.5rem 2rem rgb(7 15 51 / 0.28));
	}

	.sheet {
		position: absolute;
		inset: 24% -6% 0 4%;
		/* наклон как у листов в знаке */
		clip-path: polygon(24% 0, 100% 0, 76% 100%, 0 100%);
		border-radius: 0.5rem;
	}

	.sheet-front {
		z-index: 2;
		background:
			radial-gradient(circle, rgb(127 176 255 / 0.45) 1px, transparent 1.6px) 0 0 / 12px 12px,
			radial-gradient(90% 70% at 70% 15%, rgb(47 92 220 / 0.85), transparent 70%),
			var(--color-night);
	}

	.sheet-mid {
		z-index: 1;
		background: #c3cee6;
		translate: -9% 5%;
	}

	.sheet-back {
		z-index: 0;
		background: color-mix(in srgb, var(--color-edge) 55%, var(--color-paper));
		translate: -18% 10%;
	}

	/* при прокрутке стопка «летит»: задние листы отходят дальше */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			.sheet-mid,
			.sheet-back {
				animation: linear both;
				animation-timeline: view();
				animation-range: entry 10% cover 60%;
			}

			.sheet-mid {
				animation-name: fly-mid;
			}

			.sheet-back {
				animation-name: fly-back;
			}
		}
	}

	@keyframes fly-mid {
		from {
			translate: -2% 1%;
		}
	}

	@keyframes fly-back {
		from {
			translate: -4% 2%;
		}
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

	.fleet-text {
		color: var(--color-body);
	}

	/* мозаика: большое фото колонны слева, два поменьше справа друг над другом */
	.photos {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
		margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
	}

	.photo {
		position: relative;
		margin: 0;
		overflow: hidden;
		border-radius: 1rem;
		background: var(--color-night);
	}

	.photo-kolonna {
		grid-column: 1 / -1;
	}

	.photo img {
		display: block;
		width: 100%;
		height: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
	}

	/* подпись на тёмной плашке поверх фото, читается на любом участке снимка */
	.photo figcaption {
		position: absolute;
		left: 0.625rem;
		bottom: 0.625rem;
		padding: 0.3rem 0.7rem;
		border-radius: 999px;
		background: rgb(7 15 51 / 0.72);
		font-size: 0.8125rem;
		font-weight: 500;
		color: #fff;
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
		.photos {
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
			grid-template-rows: repeat(2, minmax(0, 1fr));
		}

		.photo-kolonna {
			grid-column: 1;
			grid-row: 1 / span 2;
		}

		.photo img {
			aspect-ratio: auto;
		}

		.photo-kolonna img {
			aspect-ratio: 3 / 2;
		}

		.photo figcaption {
			left: 1rem;
			bottom: 1rem;
			font-size: 0.875rem;
		}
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

		/* цитата слева, фигура справа: рука показывает на текст */
		.word-grid {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			gap: 4rem;
		}

		.stage {
			grid-column: 2;
			grid-row: 1;
			width: min(100%, 26rem);
			margin-bottom: 0;
		}

		.word-text {
			grid-column: 1;
			grid-row: 1;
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
