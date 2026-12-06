<script lang="ts">
	/*
	  «Маршрут проверяем до подачи трала»: при прокрутке трал с экскаватором едет по схеме маршрута,
	  и каждое препятствие отмечается проверенным. Без движения (или при «уменьшить движение»)
	  показан весь маршрут сразу, все пункты читаются списком.
	*/
	import { onMount, tick } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { nbsp } from '#lib/format.ts';

	const STOPS = [
		{ x: 200, title: 'Путепроводы', text: 'Сверяем высоту проезда с высотой автопоезда вместе с грузом.' },
		{ x: 380, title: 'Мосты', text: 'Проверяем допустимую массу и нагрузку на ось.' },
		{ x: 565, title: 'ЛЭП', text: 'Смотрим, на какой высоте провода пересекают дорогу.' },
		{
			x: 735,
			title: 'Сезонные ограничения',
			text: 'Весной на многих дорогах снижают допустимую нагрузку на ось. Даты планируем с учётом этого.'
		},
		{ x: 900, title: 'Подъезд к площадке', text: 'Проверяем повороты, грунт и место для разгрузки.' }
	];

	const ROAD = 200;
	const LEN = 130; // длина трала на схеме
	const START = 120;
	const END = 985;

	let p = $state(0);
	let moving = $state(false);
	let track = $state<HTMLElement>();

	/** Передний бампер трала. */
	const front = $derived(START + p * (END - START));
	/** Сколько препятствий трал уже проехал. */
	const passed = $derived(STOPS.filter((s) => s.x < front - 8).length);

	/* на узком экране сцена крупнее экрана, и «камера» едет за тралом */
	let narrow = $state(false);
	const zoom = $derived(moving && narrow ? 2.3 : 1);
	const pan = $derived(
		zoom === 1 ? 0 : Math.min(1 - 1 / zoom, Math.max(0, (front - LEN / 2) / 1000 - 0.5 / zoom))
	);

	onMount(() => {
		if (!track) return;
		gsap.registerPlugin(ScrollTrigger);
		const mm = gsap.matchMedia();
		mm.add('(max-width: 47.99rem)', () => {
			narrow = true;
			return () => {
				narrow = false;
			};
		});
		// на низком экране закреплённая сцена со списком не помещается: показываем весь маршрут сразу
		mm.add('(prefers-reduced-motion: no-preference) and (min-height: 42rem)', () => {
			moving = true;
			const o = { p: 0 };
			let tween: gsap.core.Tween | undefined;
			let alive = true;
			// секция становится высокой только после перерисовки: замеры ScrollTrigger берём после неё
			tick().then(() => {
				if (!alive || !track) return;
				tween = gsap.to(o, {
					p: 1,
					ease: 'none',
					onUpdate: () => {
						p = o.p;
					},
					scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub: 0.5 }
				});
				ScrollTrigger.refresh();
			});
			return () => {
				alive = false;
				tween?.scrollTrigger?.kill();
				tween?.kill();
				moving = false;
				p = 0;
			};
		});
		mm.add('(prefers-reduced-motion: reduce), (max-height: 41.99rem)', () => {
			p = 1;
		});
		return () => mm.revert();
	});
</script>

<section class="survey on-dark" class:moving bind:this={track}>
	<div class="stage">
		<div class="wrap">
			<header>
				<h2 class="display h-section">Маршрут проверяем до подачи трала</h2>
				<p class="lead">
					{nbsp('Логист проходит весь путь заранее: от первого путепровода до ворот объекта. Если где-то не проехать, ищем объезд или меняем схему доставки.')}
				</p>
			</header>

			<div class="view">
				<svg
					class="scene"
					viewBox="0 52 1000 188"
					aria-hidden="true"
					style:width="{zoom * 100}%"
					style:translate="{-pan * 100}% 0"
				>
					<!-- путепровод: сечение пролёта над дорогой -->
					<g class="obstacle" class:done={passed > 0}>
						<rect x="164" y="94" width="72" height="16" rx="2" />
						<path class="pier" d="M168 110 V{ROAD} M232 110 V{ROAD}" />
						<g class="gap">
							<line x1="200" x2="200" y1="113" y2={ROAD - 3} />
							<line x1="195" x2="205" y1="113" y2="113" />
							<line x1="195" x2="205" y1={ROAD - 3} y2={ROAD - 3} />
						</g>
					</g>
	
					<!-- мост через реку -->
					<g class="obstacle" class:done={passed > 1}>
						<path d="M320 {ROAD} Q350 236 380 {ROAD} Q410 236 440 {ROAD}" />
						<line x1="350" x2="350" y1="218" y2={ROAD} />
						<line x1="410" x2="410" y1="218" y2={ROAD} />
						<path class="water" d="M326 230 q9 -4 18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0" />
					</g>
	
					<!-- ЛЭП: две опоры и провисающий провод -->
					<g class="obstacle" class:done={passed > 2}>
						<path d="M500 {ROAD} L508 64 L516 {ROAD} M496 76 L520 76 M502 120 L514 120" />
						<path d="M614 {ROAD} L622 64 L630 {ROAD} M610 76 L634 76 M616 120 L628 120" />
						<path class="wire" d="M498 76 Q565 104 632 76" />
					</g>
	
					<!-- знак ограничения нагрузки на ось -->
					<g class="obstacle" class:done={passed > 3}>
						<line x1="735" x2="735" y1="146" y2={ROAD} />
						<circle cx="735" cy="128" r="18" />
						<text x="735" y="133" text-anchor="middle">т/ось</text>
					</g>
	
					<!-- площадка: ворота и кран -->
					<g class="obstacle" class:done={passed > 4}>
						<path d="M880 {ROAD} V150 M920 {ROAD} V150 M880 156 H920" />
						<path d="M952 {ROAD} V70 M940 78 H996 M952 70 L990 78 M984 78 V104" />
					</g>
	
					<line class="road" x1="0" x2="320" y1={ROAD} y2={ROAD} />
					<line class="road" x1="440" x2="1000" y1={ROAD} y2={ROAD} />
					<line class="road deck" x1="320" x2="440" y1={ROAD} y2={ROAD} />
	
					{#each STOPS as stop, i (stop.title)}
						<circle class="stop" class:done={i < passed} cx={stop.x} cy={ROAD + 18} r="4" />
					{/each}
	
					<!-- трал с экскаватором, едет вправо -->
					<g class="rig" transform="translate({front - LEN} 0)">
						<path class="excavator" d="M16 186 H64 a5 5 0 0 0 0 -10 H16 a5 5 0 0 0 0 10 Z M28 176 V160 H50 V146 H64 V176 Z" />
						<path class="boom" d="M34 162 L20 132 L6 152 L12 163 L19 158" />
						<path d="M0 186 H96 L104 178 H112" />
						<path class="cab" d="M108 188 V160 H124 L130 168 V188 Z" />
						{#each [10, 22, 34, 92, 106, 122] as x (x)}
							<circle class="wheel" cx={x} cy="194" r="6" />
						{/each}
					</g>
				</svg>
			</div>

			<ol class="stops" aria-label="Что проверяем на маршруте">
				{#each STOPS as stop, i (stop.title)}
					<li class:done={i < passed} class:current={moving && i === passed - 1}>
						<h3>{stop.title}</h3>
						<p>{nbsp(stop.text)}</p>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</section>

<style>
	.survey {
		background: var(--color-night);
		color: #fff;
	}

	.stage {
		padding-block: clamp(3.5rem, 7vw, 6rem);
	}

	/* при прокрутке сцена стоит на месте, а трал едет: высота секции задаёт длину пути */
	.moving {
		height: 280vh;
	}

	.moving .stage {
		position: sticky;
		top: 0;
		display: grid;
		align-items: center;
		min-height: 100svh;
		padding-block: 5.5rem 2rem;
	}

	header {
		display: grid;
		gap: 1rem;
		max-width: 46rem;
	}

	.lead {
		color: var(--color-mist);
	}

	.view {
		margin-block: clamp(1.25rem, 3vw, 2.5rem) clamp(1rem, 2.5vw, 1.75rem);
		overflow: hidden;
	}

	.scene {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.scene * {
		vector-effect: non-scaling-stroke;
	}

	.obstacle {
		fill: none;
		stroke: var(--color-haze);
		stroke-opacity: 0.55;
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
		transition:
			stroke 300ms var(--ease-out),
			stroke-opacity 300ms var(--ease-out);
	}

	.obstacle.done {
		stroke: var(--color-beacon);
		stroke-opacity: 1;
	}

	.obstacle text {
		fill: var(--color-haze);
		stroke: none;
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 600;
		transition: fill 300ms var(--ease-out);
	}

	.obstacle.done text {
		fill: var(--color-beacon);
	}

	.pier,
	.water {
		stroke-opacity: 0.6;
	}

	.wire {
		stroke-dasharray: 2 4;
	}

	.gap {
		opacity: 0;
		transition: opacity 300ms var(--ease-out);
	}

	.done .gap {
		opacity: 1;
	}

	.road {
		stroke: #fff;
		stroke-opacity: 0.5;
		stroke-width: 1.5;
	}

	.deck {
		stroke-width: 2.5;
	}

	.stop {
		fill: var(--color-night);
		stroke: var(--color-haze);
		stroke-width: 1.5;
		transition:
			fill 300ms var(--ease-out),
			stroke 300ms var(--ease-out);
	}

	.stop.done {
		fill: var(--color-beacon);
		stroke: var(--color-beacon);
	}

	.rig {
		fill: none;
		stroke: #fff;
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.excavator {
		fill: rgb(156 192 255 / 0.18);
		stroke: var(--color-beacon);
	}

	.boom {
		stroke: var(--color-beacon);
		stroke-width: 2;
	}

	.cab,
	.wheel {
		fill: var(--color-night);
	}

	.stops {
		display: grid;
		gap: 0.75rem 1.5rem;
	}

	.stops li {
		display: grid;
		gap: 0.3rem;
		align-content: start;
		padding-top: 0.9rem;
		border-top: 1px solid rgb(255 255 255 / 0.2);
		color: var(--color-haze);
		transition:
			color 300ms var(--ease-out),
			border-color 300ms var(--ease-out);
	}

	.stops h3 {
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.3;
	}

	.stops h3::before {
		/* ещё не проверено: пустое кольцо, проверено: галочка */
		content: '';
		display: inline-block;
		width: 0.55rem;
		height: 0.55rem;
		margin-right: 0.6rem;
		border: 1.5px solid var(--color-edge);
		border-radius: 50%;
		vertical-align: 0.05em;
		transition: color 300ms var(--ease-out);
	}

	.stops p {
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	.stops li.done {
		color: var(--color-mist);
		border-color: var(--color-beacon);
	}

	.stops li.done h3 {
		color: #fff;
	}

	.stops li.done h3::before {
		content: '✓' / '';
		width: auto;
		height: auto;
		margin-right: 0.45rem;
		border: 0;
		color: var(--color-beacon);
	}

	@media (min-width: 64rem) {
		.stops {
			grid-template-columns: repeat(5, minmax(0, 1fr));
		}
	}

	/* на телефоне во время проезда описание видно только у текущего пункта, чтобы всё помещалось в экран */
	@media (max-width: 63.99rem) {
		.moving .stops {
			gap: 0;
		}

		.moving .stops li {
			padding-block: 0.55rem;
		}

		.moving .stops li:not(.current) p {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
