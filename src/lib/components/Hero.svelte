<script lang="ts">
	import HeroMap from './HeroMap.svelte';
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
			legend: 'Магистральные направления'
		},
		{
			id: 'negabarit',
			sign: 'Негабарит',
			text: 'Техника и оборудование, которые не помещаются в обычный кузов. Подбираем трал, маршрут и разрешения.',
			href: '/negabarit',
			link: 'Негабаритные перевозки',
			legend: 'Сплошная линия: автотранспорт. Пунктир: река или железная дорога'
		},
		{
			id: 'gorod',
			sign: 'Город',
			text: 'Доставка по Москве и области для бизнеса: машины до 1,5 и до 5 тонн, подача к окну погрузки.',
			href: '/gorod',
			link: 'Городские перевозки',
			legend: 'Москва и область'
		}
	];

	let mode = $state<DivisionId>('mezhgorod');
	const active = $derived(tabs.find((t) => t.id === mode) ?? tabs[0]);

	let tabEls: HTMLButtonElement[] = $state([]);
	/** Посетитель остановил бегущие по маршрутам импульсы. */
	let paused = $state(false);

	function onKeydown(event: KeyboardEvent, index: number) {
		const dir = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!dir) return;
		event.preventDefault();
		const next = (index + dir + tabs.length) % tabs.length;
		mode = tabs[next].id;
		tabEls[next]?.focus();
	}
</script>

<section class="hero on-dark" data-mode={mode}>
	<div class="map-holder">
		<HeroMap {mode} {paused} />
	</div>

	<div class="wrap inner">
		<h1 class="display h-hero">
			Грузоперевозки <br />по России и СНГ
			<span class="sub">для юридических лиц</span>
		</h1>

		<div class="switch">
			<div class="tabs" role="tablist" aria-label="Направления перевозок">
				{#each tabs as tab, i (tab.id)}
					<button
						bind:this={tabEls[i]}
						type="button"
						role="tab"
						id="hero-tab-{tab.id}"
						class="tab sign sign-lg sign-{tab.id}"
						aria-selected={mode === tab.id}
						aria-controls="hero-panel"
						tabindex={mode === tab.id ? 0 : -1}
						onclick={() => (mode = tab.id)}
						onkeydown={(e) => onKeydown(e, i)}
					>
						{tab.sign}
					</button>
				{/each}
			</div>

			<div class="panel" id="hero-panel" role="tabpanel" aria-labelledby="hero-tab-{mode}">
				{#key mode}
					<div class="panel-body">
						<p>{active.text}</p>
						<a class="link" href={active.href}>{active.link}</a>
					</div>
				{/key}
			</div>
		</div>
	</div>

	<div class="legend wrap">
		<p aria-hidden="true">{#key mode}<span>{active.legend}</span>{/key}</p>
		<button
			class="motion"
			type="button"
			aria-label={paused ? 'Запустить анимацию карты' : 'Пауза анимации карты'}
			onclick={() => (paused = !paused)}
		>
			<span class="glyph" class:play={paused} aria-hidden="true"></span>
			{paused ? 'Запустить' : 'Пауза'}
		</button>
	</div>
</section>

<style>
	.hero {
		position: relative;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		min-height: max(100svh, 44rem);
		padding-top: 5.5rem;
		padding-bottom: clamp(1.5rem, 4vh, 3rem);
		background:
			radial-gradient(120% 90% at 78% 30%, #0a3a5f 0%, transparent 60%),
			var(--color-night);
		color: #fff;
		overflow: hidden;
	}

	.map-holder {
		position: absolute;
		z-index: -1;
		top: clamp(4.5rem, 9vh, 6.5rem);
		right: -3vw;
		width: min(86vw, 150svh);
		/* карта уходит в фон под заголовком, чтобы текст читался */
		mask-image: radial-gradient(ellipse 62% 70% at 0% 100%, rgb(0 0 0 / 0.12) 0 52%, #000 86%);
	}

	.inner {
		display: grid;
		gap: clamp(1.25rem, 3vh, 2.25rem);
	}

	h1 {
		max-width: 11em;
		text-shadow: 0 0 2rem var(--color-night);
	}

	.sub {
		display: block;
		margin-top: 0.3em;
		font-size: 0.42em;
		font-weight: 520;
		line-height: 1;
		color: var(--color-sky);
		letter-spacing: 0.01em;
	}

	.switch {
		display: grid;
		gap: 1.25rem 2.5rem;
		align-items: center;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.9rem;
	}

	/* невыбранный знак — только контур; выбранный «зажигается» своим цветом */
	.tab {
		transition:
			background-color 200ms var(--ease-out),
			color 200ms var(--ease-out),
			border-color 200ms var(--ease-out),
			box-shadow 200ms var(--ease-out),
			scale 150ms var(--ease-out);
	}

	.tab[aria-selected='false'] {
		background: color-mix(in srgb, var(--color-night) 55%, transparent);
		color: #dbe8f2;
		border-color: transparent;
		box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--color-haze) 60%, transparent);
	}

	.tab:active {
		scale: 0.96;
	}

	@media (hover: hover) {
		.tab[aria-selected='false']:hover {
			box-shadow: 0 0 0 1.5px #fff;
			color: #fff;
		}
	}

	.panel {
		max-width: 34rem;
		min-height: 5.75rem;
	}

	.panel-body {
		display: grid;
		gap: 0.5rem;
		justify-items: start;
		animation: swap 300ms var(--ease-out) both;
	}

	.panel p {
		color: #dbe8f2;
		font-size: 1.0625rem;
		line-height: 1.45;
	}

	.panel a {
		font-weight: 600;
	}

	@keyframes swap {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}

	.legend {
		position: absolute;
		top: 4.75rem;
		left: 0;
		right: 0;
		display: flex;
		flex-direction: row-reverse;
		align-items: center;
		gap: 0.25rem 1.25rem;
		font-size: 0.8125rem;
		color: var(--color-haze);
		pointer-events: none;
	}

	.motion {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		color: var(--color-haze);
		white-space: nowrap;
		pointer-events: auto;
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

	/* при «уменьшить движение» импульсы и так стоят */
	@media (prefers-reduced-motion: reduce) {
		.motion {
			display: none;
		}
	}

	.legend span {
		animation: swap 300ms var(--ease-out) both;
	}

	@media (min-width: 64rem) {
		.switch {
			grid-template-columns: auto minmax(0, 1fr);
		}
	}

	@media (max-width: 63.99rem) {
		.hero {
			justify-content: flex-start;
			min-height: 0;
			padding-top: 4.75rem;
		}

		.map-holder {
			position: relative;
			top: auto;
			right: auto;
			/* сдвиг вправо оставляет место подписям западных городов */
			width: 100%;
			margin: 1.75rem 0 0.5rem 5%;
		}

		.legend {
			top: 4.25rem;
			flex-direction: row;
			justify-content: space-between;
			align-items: flex-start;
		}

		.legend p {
			padding-top: 0.75rem;
		}

		.map-holder {
			mask-image: none;
		}

		h1 {
			text-shadow: none;
		}

		.tabs {
			gap: 0.75rem;
		}

		.panel {
			min-height: 8.5rem;
		}
	}
</style>
