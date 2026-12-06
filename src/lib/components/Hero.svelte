<script lang="ts">
	import HeroGlobe from './HeroGlobe.svelte';
	import type { DivisionId } from '#lib/content/types.ts';

	type Tab = {
		id: DivisionId;
		sign: string;
		text: string;
		href: string;
		link: string;
		legend: string;
	};

	const tabs: Tab[] = [
		{
			id: 'mezhgorod',
			sign: 'Межгород',
			text: 'Габаритные грузы по России и СНГ. Отдельная машина от 1,5 до 20 тонн или место в сборном рейсе.',
			href: '/mezhgorod',
			link: 'Перевозки по трассе',
			legend: 'Магистрали по России и СНГ из Москвы и Обнинска'
		},
		{
			id: 'negabarit',
			sign: 'Негабарит',
			text: 'Техника и оборудование, которые не помещаются в обычный кузов. Подбираем трал, маршрут и разрешения.',
			href: '/negabarit',
			link: 'Негабаритные перевозки',
			legend: 'Удалённые объекты и месторождения'
		},
		{
			id: 'gorod',
			sign: 'Город',
			text: 'Доставка по Москве и области для бизнеса: машины до 1,5 и до 5 тонн, подача к окну погрузки.',
			href: '/gorod',
			link: 'Городские перевозки',
			legend: 'Москва, область, Обнинск, Калуга, Тула'
		}
	];

	const facts = [
		{ value: '10+', label: 'лет на рынке' },
		{ value: '1000+', label: 'корпоративных клиентов' },
		{ value: '99,9%', label: 'доставок в срок' }
	];

	const titleWords = ['Грузоперевозки', 'по России', 'и СНГ'];

	let mode = $state<DivisionId>('mezhgorod');
	const active = $derived(tabs.find((t) => t.id === mode) ?? tabs[0]);
	/** Посетитель остановил движение на карте. */
	let paused = $state(false);

	let tabEls: HTMLButtonElement[] = $state([]);
	let thumb = $state({ x: 0, w: 0 });

	function placeThumb() {
		const el = tabEls[tabs.findIndex((t) => t.id === mode)];
		if (el) thumb = { x: el.offsetLeft, w: el.offsetWidth };
	}

	$effect(() => {
		void mode;
		placeThumb();
		// ширина кнопок меняется, когда загрузится шрифт
		document.fonts?.ready.then(placeThumb);
	});

</script>

<svelte:window onresize={placeThumb} />

<section class="hero on-dark" data-mode={mode}>
	<div class="wrap copy">
		<h1 class="display h-hero">
			{#each titleWords as word, i (word)}
				<span class="w" style:--i={i}><span>{word}</span></span>{' '}
			{/each}
			<span class="w sub" style:--i={titleWords.length}><span>для юридических лиц</span></span>
		</h1>

		<div class="panel" aria-live="polite">
			{#key mode}
				<p class="panel-text">{active.text}</p>
			{/key}
		</div>

		<div class="actions">
			<a class="btn btn-light" href="#raschet">Рассчитать перевозку</a>
			<a class="btn btn-ghost" href={active.href}>{active.link}</a>
		</div>
	</div>

	<div class="map-area" aria-hidden="true">
		<HeroGlobe {mode} {paused} />
	</div>

	<div class="wrap dock">
		<div class="tabs" role="group" aria-label="Направления перевозок">
			<span class="thumb" style:translate="{thumb.x}px 0" style:width="{thumb.w}px" aria-hidden="true"></span>
			{#each tabs as tab, i (tab.id)}
				<button
					bind:this={tabEls[i]}
					type="button"
					class="tab"
					aria-pressed={mode === tab.id}
					onclick={() => (mode = tab.id)}
				>
					{tab.sign}
				</button>
			{/each}
		</div>

		<p class="legend" aria-hidden="true">{#key mode}<span>{active.legend}</span>{/key}</p>

		<dl class="facts nums">
			{#each facts as f (f.label)}
				<div>
					<dt>{f.label}</dt>
					<dd>{f.value}</dd>
				</div>
			{/each}
		</dl>

		<button
			class="motion"
			type="button"
			onclick={() => (paused = !paused)}
		>
			<span class="glyph" class:play={paused} aria-hidden="true"></span>
			{paused ? 'Запустить' : 'Пауза'}<span class="sr-only"> движение на карте</span>
		</button>
	</div>
</section>

<style>
	.hero {
		/* левый край текста (как у .wrap) и ширина колонки текста: по ним глобус встаёт справа */
		--edge: calc(max(0px, (100% - 96rem) / 2) + clamp(1rem, 4vw, 4.5rem));
		--copy: max(30rem, 7.1 * clamp(2.6rem, 1.4rem + 3.2vw, 4.5rem));
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-rows: 1fr auto;
		min-height: max(100svh, 46rem);
		padding-top: 6.5rem;
		background:
			radial-gradient(85% 75% at 68% 42%, #173aa3 0%, #0c215f 46%, transparent 100%),
			var(--color-night);
		color: #fff;
		overflow: hidden;
	}

	.copy {
		position: relative;
		z-index: 1;
		display: grid;
		gap: 1.5rem;
		/* текст стоит на одной оси с центром глобуса */
		align-content: center;
		justify-items: start;
		padding-bottom: clamp(1.5rem, 4vh, 2.75rem);
		pointer-events: none;
	}

	.copy > * {
		pointer-events: auto;
	}

	h1 {
		max-width: 9.5em;
		text-shadow: 0 0 2.5rem var(--color-night);
	}

	/* слова выезжают снизу по очереди: единственное появление текста на экране */
	.w {
		display: inline-block;
		overflow: hidden;
		vertical-align: top;
		/* место под нижние выносные элементы букв, чтобы маска их не срезала */
		padding-bottom: 0.1em;
		margin-bottom: -0.1em;
	}

	.w > span {
		display: inline-block;
	}

	.sub {
		display: block;
		margin-top: 0.35em;
		font-size: 0.4em;
		font-weight: 400;
		letter-spacing: -0.01em;
		color: var(--color-haze);
	}

	@media (prefers-reduced-motion: no-preference) {
		.w > span {
			animation: rise 900ms var(--ease-expo) both;
			animation-delay: calc(250ms + var(--i) * 90ms);
		}

		.panel,
		.actions {
			animation: fade 700ms var(--ease-expo) both;
			animation-delay: 700ms;
		}
	}

	@keyframes rise {
		from {
			transform: translateY(105%);
		}
	}

	@keyframes fade {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}

	/* высота под самый длинный текст вкладки, чтобы заголовок и кнопки не прыгали */
	.panel {
		max-width: 30rem;
		min-height: 3lh;
		font-size: clamp(1.0625rem, 1rem + 0.3vw, 1.25rem);
		line-height: 1.5;
	}

	.panel-text {
		color: var(--color-mist);
		animation: swap 300ms var(--ease-out) both;
	}

	@keyframes swap {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.actions .btn-ghost {
		border-color: rgb(255 255 255 / 0.35);
	}

	/* карта вписывается в этот прямоугольник справа от колонки текста; холст с ореолом шире него.
	   По высоте прямоугольник совпадает с полосой текста, поэтому центр шара и середина текста на одной линии. */
	.map-area {
		position: absolute;
		top: 5.5rem;
		bottom: 6rem;
		left: calc(var(--edge) + var(--copy) + clamp(2.5rem, 4vw, 5rem));
		right: 0;
		pointer-events: none;
	}

	.dock {
		position: relative;
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem 2rem;
		padding-block: 1rem clamp(1.25rem, 3vh, 2rem);
	}

	.dock::before {
		content: '';
		position: absolute;
		inset: 0 clamp(1rem, 4vw, 4.5rem) auto;
		height: 1px;
		background: rgb(255 255 255 / 0.12);
	}

	.tabs {
		position: relative;
		display: inline-grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		padding: 0.3rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.07);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.14);
	}

	.thumb {
		position: absolute;
		top: 0.3rem;
		bottom: 0.3rem;
		left: 0;
		border-radius: 999px;
		background: #fff;
		transition:
			translate 400ms var(--ease-expo),
			width 400ms var(--ease-expo);
	}

	.tab {
		position: relative;
		min-height: 2.75rem;
		padding: 0 1.35rem;
		border-radius: 999px;
		color: var(--color-haze);
		font-weight: 500;
		transition: color 200ms var(--ease-out);
	}

	.tab[aria-pressed='true'] {
		color: var(--color-navy);
	}

	.tab:not(:disabled):active {
		scale: 0.96;
	}

	@media (hover: hover) {
		.tab[aria-pressed='false']:hover {
			color: #fff;
		}
	}

	/* подпись забирает свободное место и переносится внутри себя, а не роняет всю полосу на вторую строку */
	.legend {
		flex: 1 1 0;
		min-width: 9rem;
		max-width: 22rem;
		font-size: 0.875rem;
		line-height: 1.4;
		text-wrap: balance;
		color: var(--color-haze);
	}

	.legend span {
		display: block;
		animation: swap 300ms var(--ease-out) both;
	}

	.facts {
		display: flex;
		gap: clamp(1.25rem, 2.5vw, 2.5rem);
		margin-left: auto;
	}

	.facts div {
		display: flex;
		flex-direction: column-reverse;
	}

	.facts dd {
		font-size: 1.5rem;
		font-weight: 350;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.facts dt {
		font-size: 0.8125rem;
		color: var(--color-haze);
	}

	.motion {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 0.25rem;
		color: var(--color-haze);
		font-size: 0.875rem;
		white-space: nowrap;
		transition: color 150ms var(--ease-out);
	}

	.glyph {
		width: 0.5rem;
		height: 0.625rem;
		border-inline: 0.1875rem solid currentColor;
	}

	.glyph.play {
		width: 0;
		height: 0;
		border-block: 0.3125rem solid transparent;
		border-inline: 0.5rem solid currentColor;
		border-right-width: 0;
	}

	@media (hover: hover) {
		.motion:hover {
			color: #fff;
		}
	}

	/* при «уменьшить движение» машины на карте и так стоят */
	@media (prefers-reduced-motion: reduce) {
		.motion {
			display: none;
		}

		.thumb {
			transition: none;
		}
	}

	@media (max-width: 79.99rem) {
		.facts {
			display: none;
		}

		.motion {
			margin-left: auto;
		}
	}

	@media (max-width: 63.99rem) {
		.hero {
			grid-template-rows: auto auto auto;
			min-height: 0;
			padding-top: 5.5rem;
		}

		.copy {
			align-content: start;
			padding-bottom: 0;
		}

		h1 {
			text-shadow: none;
		}

		.panel {
			min-height: 4lh;
		}

		.map-area {
			position: relative;
			inset: auto;
			/* Россия вписывается по ширине: площадка чуть выше обычной полосы */
			aspect-ratio: 1.5;
			margin: 0.25rem 0 0;
		}

		.dock {
			gap: 0.75rem 1rem;
		}

		.tabs {
			width: 100%;
		}

		.tab {
			padding: 0 0.5rem;
		}

		.legend {
			flex: 1;
		}

		.motion {
			margin-left: 0;
		}
	}
</style>
