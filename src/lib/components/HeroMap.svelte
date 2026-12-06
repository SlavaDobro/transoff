<script lang="ts">
	import { url } from '#lib/url.ts';
	import relief from '#lib/map/relief.json';
	import type { DivisionId } from '#lib/content/types.ts';

	/*
	  Рельефная карта России: макет отрендерен в Blender (scripts/relief), поверх него —
	  подписи городов и маршруты, посчитанные той же камерой, поэтому они стоят точно на рельефе.
	  «Межгород» и «Негабарит» рисуют дуги из Москвы, «Город» приближает камеру к Москве
	  и показывает схему: МКАД, ЦКАД, трассы, Обнинск, Калугу, Тулу.
	*/

	type Props = { mode: DivisionId; paused?: boolean };
	let { mode, paused = false }: Props = $props();

	const [VW, VH] = relief.size;
	type City = (typeof relief.cities)[number];

	/** Какие города подписаны в каждом режиме. Остальные остаются тусклыми огоньками. */
	const LABELS: Record<'mezhgorod' | 'negabarit', string[]> = {
		mezhgorod: [
			'moscow', 'spb', 'murmansk', 'arkhangelsk', 'kaliningrad', 'minsk', 'krasnodar', 'rostov', 'volgograd',
			'kazan', 'samara', 'ekb', 'nsk', 'krsk', 'irkutsk', 'khabarovsk', 'vladivostok', 'astana', 'almaty'
		],
		negabarit: ['moscow', 'usinsk', 'surgut', 'urengoy', 'norilsk', 'mirny', 'yakutsk', 'magadan', 'tyumen']
	};
	/** На телефоне карта узкая: подписываем меньше городов, чтобы названия не слипались. */
	const LABELS_NARROW: Record<'mezhgorod' | 'negabarit', string[]> = {
		mezhgorod: ['moscow', 'spb', 'ekb', 'nsk', 'irkutsk', 'vladivostok'],
		negabarit: ['moscow', 'surgut', 'norilsk', 'mirny', 'yakutsk']
	};
	const SIDE_NARROW: Record<string, 'l' | 'r' | 't' | 'b'> = {
		spb: 't', ekb: 'b', obninsk: 't', kaluga: 'b', yaroslavl: 't', vladimir: 'b', tula: 'b', nn: 'l', vladivostok: 'l'
	};
	/** Сторона подписи, чтобы соседние названия не налезали друг на друга. */
	const SIDE: Record<string, 'l' | 'r' | 't' | 'b'> = {
		moscow: 'b', spb: 'l', kaliningrad: 'l', minsk: 'l', krasnodar: 'b', rostov: 't', volgograd: 'b',
		kazan: 't', samara: 'r', ekb: 't', nsk: 'b', krsk: 't', irkutsk: 'b', murmansk: 'r', arkhangelsk: 't',
		astana: 'b', almaty: 'r', khabarovsk: 'l', vladivostok: 'l', usinsk: 't', surgut: 'b', urengoy: 'r',
		norilsk: 'r', mirny: 'b', yakutsk: 't', magadan: 't', tyumen: 'b',
		obninsk: 'l', kaluga: 'l', tula: 'b', yaroslavl: 'r', vladimir: 'r', nn: 'r'
	};

	const moscow = relief.cities.find((c) => c.id === 'moscow')!;
	const sites = relief.cities.filter((c) => c.kind === 'site' && c.id !== 'moscow');

	const points = (d: string) =>
		d
			.replace(/Z$/, '')
			.slice(1)
			.split(' L')
			.map((p) => p.split(',').map(Number));

	/** Подписаны только трассы к городам с сайта: остальные лучи остаются без номеров, чтобы не рябило. */
	const NAMED_ROADS = ['М-2', 'М-3', 'М-7', 'М-8'];
	// подпись трассы ставим на сорок процентов её длины: в конце она легла бы на город
	const highways = relief.scheme.highways.map((h) => {
		const pts = points(h.d);
		const [x, y] = pts[Math.floor(pts.length * 0.42)];
		return { ...h, lx: x, ly: y, named: NAMED_ROADS.includes(h.name) };
	});

	// подпись ЦКАД — на северо-востоке кольца
	const ckad = (() => {
		const r = relief.scheme.rings.find((r) => r.name === 'ЦКАД')!;
		const pts = points(r.d);
		const [x, y] = pts[Math.round(pts.length / 8)];
		return { x, y };
	})();

	// рамка схемы Москвы: соседние города и ЦКАД
	const focus = (() => {
		const pts = [...sites.filter((c) => c.id !== 'nn'), moscow].map((c) => [c.x, c.y]);
		const xs = pts.map((p) => p[0]);
		const ys = pts.map((p) => p[1]);
		const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
		return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
	})();

	let stageW = $state(0);
	let stageH = $state(0);
	let wide = $state(true);
	/** Пикселей экрана на единицу картинки. */
	const u = $derived(stageW ? stageW / VW : 1);
	/** Полный набор подписей помещается, только когда сама карта достаточно широкая (а не окно). */
	const roomy = $derived(stageW >= 880);

	const cam = $derived.by(() => {
		if (mode !== 'gorod' || !stageW) return { k: 1, tx: 0, ty: 0 };
		const k = Math.min((stageW * (wide ? 0.62 : 0.74)) / (focus.w * u), (stageH * 0.62) / (focus.h * u));
		return { k, tx: stageW / 2 - focus.cx * u * k, ty: stageH / 2 - focus.cy * u * k };
	});

	const arcMode = $derived(mode === 'gorod' ? null : mode);
	const labelSet = $derived(arcMode ? (roomy ? LABELS : LABELS_NARROW)[arcMode] : []);
	const side = (id: string) => (!roomy && SIDE_NARROW[id]) || SIDE[id] || 'r';
	const arcTo = $derived(new Set(arcMode ? relief.arcs[arcMode].map((a) => a.to) : []));

	function shown(c: City) {
		if (!labelSet.includes(c.id)) return false;
		return roomy ? c.tier <= 2 : true;
	}

	/** Город, над которым сейчас указатель: его дуга подсвечивается. */
	let hot = $state<string | null>(null);

	function measure(node: HTMLElement) {
		const ro = new ResizeObserver(() => {
			stageW = node.clientWidth;
			stageH = node.clientHeight;
			wide = innerWidth >= 1024;
		});
		ro.observe(node);
		return { destroy: () => ro.disconnect() };
	}

	const pos = (x: number, y: number) => `left:${(x / VW) * 100}%;top:${(y / VH) * 100}%`;
</script>

<div class="map" class:zoomed={mode === 'gorod'} class:paused>
	<div class="stage" use:measure>
		<div class="cam" style:--k={cam.k} style:--tx="{cam.tx}px" style:--ty="{cam.ty}px">
			<img
				class="relief"
				src={url('/map/russia-1400.webp')}
				srcset="/map/russia-800.webp 800w, /map/russia-1400.webp 1400w, /map/russia-2400.webp 2400w"
				sizes="(min-width: 64rem) 70vw, 100vw"
				width={VW}
				height={VH}
				alt=""
				fetchpriority="high"
			/>

			<svg viewBox="0 0 {VW} {VH}" preserveAspectRatio="none" aria-hidden="true">
				{#each Object.entries(relief.arcs) as [m, arcs] (m)}
					<g class="arcs" class:on={arcMode === m}>
						{#each arcs as a, i (a.to)}
							<path class="halo" d={a.d} style:--i={i} stroke-width={7 / u} />
							<path class="arc" class:hot={hot === a.to} d={a.d} pathLength="1" style:--i={i} stroke-width={1.5 / u} />
						{/each}
					</g>
				{/each}

				<g class="scheme" stroke-width={1.2 / (u * cam.k)}>
					{#each highways as h (h.name)}
						<path class="road" d={h.d} />
					{/each}
					{#each relief.scheme.rings as r (r.name)}
						<path class="ring" d={r.d} />
					{/each}
				</g>
			</svg>

			<div class="labels">
				{#if mode !== 'gorod'}
					{#each relief.cities as c (c.id)}
						{#if c.id !== 'moscow'}
							<span
								class="city side-{side(c.id)}"
								class:lit={arcTo.has(c.id) || labelSet.includes(c.id)}
								class:named={shown(c)}
								style={pos(c.x, c.y)}
								role="presentation"
								onpointerenter={() => (hot = c.id)}
								onpointerleave={() => (hot = null)}
							>
								<i></i><b>{c.name}</b>
							</span>
						{/if}
					{/each}
				{:else}
					{#each highways.filter((h) => h.named) as h (h.name)}
						<span class="hw" style={pos(h.lx, h.ly)}><b>{h.name}</b></span>
					{/each}
					{#if roomy}<span class="ringname" style={pos(ckad.x, ckad.y)}><b>ЦКАД</b></span>{/if}
					{#each sites as c (c.id)}
						<span class="city lit named site side-{side(c.id)}" style={pos(c.x, c.y)}><i></i><b>{c.name}</b></span>
					{/each}
				{/if}

				<span class="hub" style={pos(moscow.x, moscow.y)}>
					<i class="beam"></i>
					<i class="pulse"></i>
					<i class="core"></i>
					<b>Москва</b>
				</span>
			</div>
		</div>
	</div>
</div>

<style>
	@property --k {
		syntax: '<number>';
		inherits: true;
		initial-value: 1;
	}

	@property --tx {
		syntax: '<length>';
		inherits: false;
		initial-value: 0px;
	}

	@property --ty {
		syntax: '<length>';
		inherits: false;
		initial-value: 0px;
	}

	/* поле с запасом: при приближении края картинки уходят в мягкую растушёвку, а не обрезаются линией */
	.map {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 3%;
		container-type: size;
		overflow: hidden;
		--fade-x: linear-gradient(to right, transparent, #000 3%, #000 97%, transparent);
		--fade-y: linear-gradient(to bottom, transparent, #000 4%, #000 96%, transparent);
		-webkit-mask-image: var(--fade-x), var(--fade-y);
		-webkit-mask-composite: source-in;
		mask-image: var(--fade-x), var(--fade-y);
		mask-composite: intersect;
	}

	.stage {
		position: relative;
		width: min(100cqw, 100cqh * 2280 / 1035);
		aspect-ratio: 2280 / 1035;
	}

	.cam {
		position: absolute;
		inset: 0;
		transform-origin: 0 0;
		transform: translate(var(--tx), var(--ty)) scale(var(--k));
	}

	.relief {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		user-select: none;
		-webkit-user-drag: none;
	}

	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* дуги маршрутов */
	.arcs {
		opacity: 0;
		transition: opacity 200ms var(--ease-out);
	}

	.arcs.on {
		opacity: 1;
	}

	.halo {
		stroke: rgb(127 176 255 / 0.12);
	}

	.arc {
		stroke: #b9d2ff;
		stroke-opacity: 0.75;
		transition: stroke 200ms var(--ease-out), stroke-opacity 200ms var(--ease-out);
	}

	.arc.hot {
		stroke: #fff;
		stroke-opacity: 1;
	}

	/* схема Москвы */
	.scheme {
		opacity: 0;
		transition: opacity 250ms var(--ease-out);
	}

	.road {
		stroke: rgb(156 192 255 / 0.55);
	}

	.ring {
		stroke: #cfe0ff;
		/* зона внутри колец чуть светлее: видно, где город, а где область */
		fill: rgb(127 176 255 / 0.07);
	}

	/* подписи */
	.labels {
		position: absolute;
		inset: 0;
	}

	.city,
	.hub,
	.hw,
	.ringname {
		position: absolute;
		width: 0;
		height: 0;
		/* подписи не растут вместе с картой при приближении */
		scale: calc(1 / var(--k));
	}

	.city i {
		position: absolute;
		left: -0.1875rem;
		top: -0.1875rem;
		width: 0.375rem;
		height: 0.375rem;
		border-radius: 50%;
		background: #8fb8ff;
		opacity: 0.45;
		transition: opacity 200ms var(--ease-out);
	}

	.city.lit i {
		background: #fff;
		opacity: 1;
		box-shadow:
			0 0 0 0.1875rem rgb(127 176 255 / 0.22),
			0 0 0.75rem 0.125rem rgb(127 176 255 / 0.7);
	}

	.city b,
	.hub b,
	.hw b {
		position: absolute;
		white-space: nowrap;
		font-weight: 450;
		font-size: 0.8125rem;
		line-height: 1;
		color: #eef3ff;
		text-shadow:
			0 0 0.25rem var(--color-night),
			0 0 0.75rem var(--color-night),
			0 0 1.5rem var(--color-night);
		pointer-events: none;
	}

	.city b {
		display: none;
	}

	.city.named b {
		display: block;
	}

	.side-r b {
		left: 0.55rem;
		top: -0.5rem;
	}

	.side-l b {
		right: 0.55rem;
		top: -0.5rem;
	}

	.side-t b {
		left: 0;
		bottom: 0.55rem;
		translate: -50% 0;
	}

	.side-b b {
		left: 0;
		top: 0.55rem;
		translate: -50% 0;
	}

	.city.named {
		pointer-events: auto;
	}

	.city.named::after {
		/* зона наведения больше точки */
		content: '';
		position: absolute;
		inset: -0.75rem;
	}

	.site b {
		font-size: 0.9375rem;
		font-weight: 500;
	}

	.ringname b {
		position: absolute;
		left: 0.3rem;
		bottom: 0.3rem;
		font-size: 0.6875rem;
		font-weight: 500;
		letter-spacing: 0.04em;
		color: #cfe0ff;
		text-shadow: 0 0 0.5rem var(--color-night);
	}

	.hw b {
		translate: -50% -50%;
		padding: 0.125rem 0.375rem;
		border-radius: 999px;
		font-size: 0.6875rem;
		font-weight: 500;
		color: var(--color-navy);
		background: #cfe0ff;
		text-shadow: none;
	}

	/* Москва: опорная точка всех маршрутов — столб света и спокойная пульсация */
	.hub i {
		position: absolute;
		border-radius: 50%;
	}

	.hub .core {
		left: -0.3125rem;
		top: -0.3125rem;
		width: 0.625rem;
		height: 0.625rem;
		background: #fff;
		box-shadow:
			0 0 0 0.25rem rgb(127 176 255 / 0.3),
			0 0 1.25rem 0.375rem rgb(127 176 255 / 0.85);
	}

	.hub .pulse {
		left: -1rem;
		top: -1rem;
		width: 2rem;
		height: 2rem;
		border: 1px solid #b9d2ff;
		opacity: 0;
	}

	.hub .beam {
		left: -0.0625rem;
		bottom: 0;
		width: 0.125rem;
		height: 3.25rem;
		border-radius: 1px;
		background: linear-gradient(to top, #fff, rgb(143 184 255 / 0));
	}

	.hub b {
		left: 0;
		top: 0.75rem;
		translate: -50% 0;
		font-size: 0.9375rem;
		font-weight: 550;
	}

	/* «Город»: камера наезжает на Москву, рельеф уходит в глубину, проступает схема */
	/* рельеф растворяется по ходу наезда: остаётся чистая схема на фоне первого экрана */
	.map.zoomed .relief {
		opacity: 0;
		filter: blur(0.6px);
	}

	.map.zoomed .scheme {
		opacity: 1;
		transition-delay: 450ms;
	}

	.map.zoomed .labels .city,
	.map.zoomed .labels .hw,
	.map.zoomed .labels .ringname {
		animation: appear 300ms var(--ease-out) 550ms both;
	}

	.map.zoomed .hub .beam {
		opacity: 0;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.cam {
			transition:
				--k 1100ms cubic-bezier(0.65, 0, 0.35, 1),
				--tx 1100ms cubic-bezier(0.65, 0, 0.35, 1),
				--ty 1100ms cubic-bezier(0.65, 0, 0.35, 1);
		}

		.relief {
			transition:
				opacity 900ms var(--ease-out),
				filter 900ms var(--ease-out);
			animation: settle 1400ms var(--ease-expo) both;
		}

		/* дуги вычерчиваются из Москвы одна за другой */
		.arcs.on .arc {
			stroke-dasharray: 1 1;
			animation: draw 1100ms var(--ease-out) both;
			animation-delay: calc(300ms + var(--i) * 60ms);
		}

		.arcs.on .halo {
			animation: fade 900ms var(--ease-out) both;
			animation-delay: calc(500ms + var(--i) * 60ms);
		}

		.hub .pulse {
			animation: pulse 2600ms var(--ease-out) infinite 1200ms;
		}

		.paused .hub .pulse {
			animation-play-state: paused;
		}
	}

	@keyframes settle {
		from {
			opacity: 0;
			transform: scale(1.035);
		}
	}

	@keyframes draw {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@keyframes pulse {
		from {
			opacity: 0.8;
			transform: scale(0.5);
		}
		to {
			opacity: 0;
			transform: scale(2.4);
		}
	}

	@media (max-width: 63.99rem) {
		.city b,
		.hub b,
		.hw b {
			font-size: 0.6875rem;
		}

		.site b {
			font-size: 0.75rem;
		}

		.hub .beam {
			height: 2rem;
		}

		/* на узкой схеме номера трасс и подпись кольца не помещаются рядом с городами */
		.hw,
		.ringname {
			display: none;
		}

		.city i {
			width: 0.3125rem;
			height: 0.3125rem;
			left: -0.15625rem;
			top: -0.15625rem;
		}
	}
</style>
