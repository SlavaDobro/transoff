<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { gsap } from 'gsap';
	import map from '#lib/map/russia.json';
	import {
		cityById,
		activeCities,
		mezhgorodRoutes,
		negabaritRoutes,
		labels,
		labelSide,
		routePath
	} from '#lib/map/routes.ts';
	import type { DivisionId } from '#lib/content/types.ts';

	let { mode, paused = false }: { mode: DivisionId; paused?: boolean } = $props();

	const W = map.width;
	const H = map.height;
	/** Во сколько раз увеличивается карта, когда показываем Москву и область. */
	const ZOOM = 30;
	const city = map.city;

	let svg = $state<SVGSVGElement>();
	let ready = $state(false);
	/** Сколько единиц viewBox приходится на один экранный пиксель. */
	let k = $state(1);
	/** Текущее увеличение «мира»: 1 — вся страна, ZOOM — Москва. */
	let zoom = $state(1);
	let offset = $state({ x: 0, y: 0 });
	let wide = $state(true);
	let running = $state(true);

	/** Один экранный пиксель в координатах внутри увеличенной группы. */
	const u = $derived(k / zoom);
	const worldTransform = $derived(`translate(${offset.x} ${offset.y}) scale(${zoom})`);

	const routeSets = [
		{ id: 'mezhgorod', routes: mezhgorodRoutes },
		{ id: 'negabarit', routes: negabaritRoutes }
	] as const;

	/** На узком экране эти подписи налезают на соседние. */
	const crowded = new Set(['urengoy']);
	const shownLabels = $derived(
		mode === 'gorod' ? [] : wide ? labels[mode] : labels[mode].filter((id) => !crowded.has(id))
	);
	const onRoute = $derived(mode === 'gorod' ? new Set<string>() : activeCities[mode]);

	function labelAttrs(id: string) {
		// на узком экране запад карты у самого края: подпись Петербурга ставим над точкой
		const side = !wide && id === 'spb' ? 't' : (labelSide[id] ?? 'r');
		if (side === 'l') return { x: -10, y: 4.5, anchor: 'end' };
		if (side === 't') return { x: 0, y: -11, anchor: 'middle' };
		if (side === 'b') return { x: 0, y: 20, anchor: 'middle' };
		return { x: 10, y: 4.5, anchor: 'start' };
	}

	function pulseDuration(stops: string[]) {
		let length = 0;
		for (let i = 1; i < stops.length; i++) {
			const a = cityById[stops[i - 1]];
			const b = cityById[stops[i]];
			length += Math.hypot(b.x - a.x, b.y - a.y);
		}
		return Math.max(4, Math.round(length / 110));
	}

	const progress = { value: 0 };
	let reduced = false;
	let timeline: gsap.core.Timeline | undefined;

	function setZoom(p: number) {
		// масштаб растёт по экспоненте, тогда приближение ощущается равномерным
		const s = Math.pow(ZOOM, p);
		const targetX = wide ? W * 0.63 : W * 0.5;
		const targetY = wide ? H * 0.47 : H * 0.5;
		const px = city.x + (targetX - city.x) * p;
		const py = city.y + (targetY - city.y) * p;
		zoom = s;
		offset = { x: px - city.x * s, y: py - city.y * s };
	}

	function drawRoutes(id: string, tl: gsap.core.Timeline, at: number | string) {
		if (!svg) return;
		const lines = svg.querySelectorAll(`.routes-${id} .line.road`);
		tl.fromTo(
			lines,
			{ strokeDashoffset: 1 },
			{ strokeDashoffset: 0, duration: 1.1, stagger: 0.07, ease: 'power2.out' },
			at
		);
	}

	function applyMode(next: DivisionId) {
		if (!svg) return;
		timeline?.kill();
		const tl = gsap.timeline();
		timeline = tl;

		if (reduced) {
			progress.value = next === 'gorod' ? 1 : 0;
			setZoom(progress.value);
			gsap.set(svg.querySelectorAll('.line.road, .ring-road, .highway'), { strokeDashoffset: 0 });
			return;
		}

		if (next === 'gorod') {
			tl.to(progress, {
				value: 1,
				duration: 1.5,
				ease: 'power3.inOut',
				onUpdate: () => setZoom(progress.value)
			});
			tl.fromTo(
				svg.querySelectorAll('.ring-road'),
				{ strokeDashoffset: 1 },
				{ strokeDashoffset: 0, duration: 1, stagger: 0.12, ease: 'power2.out' },
				0.75
			);
			tl.fromTo(
				svg.querySelectorAll('.highway'),
				{ strokeDashoffset: 1 },
				{ strokeDashoffset: 0, duration: 0.7, stagger: 0.04, ease: 'power2.out' },
				1.05
			);
		} else {
			const back = progress.value > 0.001;
			if (back) {
				tl.to(progress, {
					value: 0,
					duration: 1.2,
					ease: 'power3.inOut',
					onUpdate: () => setZoom(progress.value)
				});
			}
			drawRoutes(next, tl, back ? 0.7 : 0);
		}
	}

	onMount(() => {
		if (!svg) return;
		const el = svg;
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		const measure = () => {
			const width = el.getBoundingClientRect().width;
			if (width > 0) k = W / width;
			wide = window.matchMedia('(min-width: 64rem)').matches;
			setZoom(progress.value);
		};
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(el);

		const visibility = new IntersectionObserver(([entry]) => (running = entry.isIntersecting));
		visibility.observe(el);

		const ctx = gsap.context(() => {
			if (reduced) {
				ready = true;
				applyMode(mode);
				return;
			}
			const intro = gsap.timeline({ delay: 0.15 });
			gsap.set('.hatch path', { strokeDashoffset: 1 });
			gsap.set('.coast', { opacity: 0 });
			gsap.set('.graticule', { opacity: 0 });
			gsap.set('.dot', { scale: 0, transformOrigin: '50% 50%' });
			gsap.set('.line.road', { strokeDashoffset: 1 });
			tick().then(() => (ready = true));

			intro
				.to('.hatch path', {
					strokeDashoffset: 0,
					duration: 1.5,
					ease: 'power2.out',
					stagger: { each: 0.011, from: 'end' }
				})
				.to('.coast', { opacity: 1, duration: 0.9, ease: 'power1.out' }, 0.5)
				.to('.graticule', { opacity: 1, duration: 1.2, ease: 'power1.out' }, 0.3)
				.to('.dot', { scale: 1, duration: 0.35, ease: 'power2.out', stagger: 0.015 }, 1.1)
				.add(() => {
					if (mode !== 'gorod') {
						const tl = gsap.timeline();
						timeline = tl;
						drawRoutes(mode, tl, 0);
					} else {
						applyMode(mode);
					}
				}, 1.25);
		}, el);

		return () => {
			resize.disconnect();
			visibility.disconnect();
			timeline?.kill();
			ctx.revert();
		};
	});

	let first = true;
	$effect(() => {
		const next = mode;
		if (first) {
			first = false;
			return;
		}
		untrack(() => {
			if (ready) applyMode(next);
		});
	});
</script>

<svg
	bind:this={svg}
	class="map"
	viewBox="0 0 {W} {H}"
	data-mode={mode}
	data-ready={ready}
	data-running={running && !paused}
	style:--u={u}
	role="img"
	aria-label="Схема географии перевозок Трансофф: Россия и страны СНГ"
>
	<defs>
		<clipPath id="ru-clip">
			<path d={map.outline} />
		</clipPath>
	</defs>

	<g class="world" transform={worldTransform}>
		<g class="graticule" aria-hidden="true">
			{#each map.parallels.filter((p) => p.major) as p (p.lat)}
				<path d={p.d} />
			{/each}
			{#each map.meridians as m (m.lon)}
				<path d={m.d} />
			{/each}
		</g>

		<g class="hatch" clip-path="url(#ru-clip)" aria-hidden="true">
			{#each map.parallels as p (p.lat)}
				<path d={p.d} pathLength="1" />
			{/each}
		</g>
		<path class="coast" d={map.outline} aria-hidden="true" />

		{#each routeSets as set (set.id)}
			<g class="routes routes-{set.id}" aria-hidden="true">
				{#each set.routes as route (route.id)}
					{@const d = routePath(route.stops)}
					<path class="glow" {d} />
					<path class="line {route.kind}" {d} pathLength="1" />
					{#if route.kind === 'road'}
						<path
							class="pulse"
							{d}
							pathLength="1"
							style:animation-duration="{pulseDuration(route.stops)}s"
						/>
					{/if}
				{/each}
			</g>
		{/each}

		<g class="cities" aria-hidden="true">
			{#each map.cities as c (c.id)}
				{@const label = labelAttrs(c.id)}
				<g
					class="city tier-{c.tier}"
					class:hub={c.id === 'moscow'}
					class:labelled={shownLabels.includes(c.id)}
					class:off={!onRoute.has(c.id)}
					transform="translate({c.x} {c.y}) scale({u})"
				>
					{#if c.id === 'moscow'}
						<circle class="beat" r="5" />
					{/if}
					<circle class="dot" r={c.id === 'moscow' ? 5 : 3} />
					<text x={label.x} y={label.y} text-anchor={label.anchor}>{c.name}</text>
				</g>
			{/each}
		</g>

		<g class="town-map" aria-hidden="true">
			{#each city.highways as h (h.name)}
				<line class="highway" x1={h.x1} y1={h.y1} x2={h.x2} y2={h.y2} pathLength="1" />
			{/each}
			{#each city.rings as ring (ring.name)}
				<circle
					class="ring-road"
					class:main={ring.name === 'МКАД'}
					cx={city.x}
					cy={city.y}
					r={ring.r}
					pathLength="1"
				/>
			{/each}
			<circle class="orbit" cx={city.x} cy={city.y} r={city.rings[2].r} pathLength="1" />

			{#each city.highways as h (h.name)}
				<g transform="translate({h.lx} {h.ly}) scale({u})">
					<text class="road-name" text-anchor="middle" y="4">{h.name}</text>
				</g>
			{/each}
			<g transform="translate({city.x} {city.y + city.rings[2].r}) scale({u})">
				<text class="ring-name" text-anchor="middle" y="18">МКАД</text>
			</g>
			<g transform="translate({city.x} {city.y - city.rings[3].r}) scale({u})">
				<text class="ring-name" text-anchor="middle" y="-8">ЦКАД</text>
			</g>
			{#each city.towns as town (town.name)}
				<g class="town" transform="translate({town.x} {town.y}) scale({u})">
					<circle r="2.5" />
					<text x={town.left ? -8 : 8} y="4" text-anchor={town.left ? 'end' : 'start'}>{town.name}</text>
				</g>
			{/each}
		</g>
	</g>
</svg>

<noscript>
	<style>
		.map[data-ready='false'] .world {
			opacity: 1 !important;
		}
	</style>
</noscript>

<style>
	.map {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
		--accent: var(--color-sky);
		--px: calc(var(--u) * 1px);
	}

	.map[data-mode='negabarit'] {
		--accent: var(--color-beacon);
	}

	.map[data-mode='gorod'] {
		--accent: #fff;
	}

	/* пока скрипт не выставил начальные состояния, карту не показываем */
	.map[data-ready='false'] .world {
		opacity: 0;
	}

	path,
	line,
	circle {
		fill: none;
	}

	.graticule path {
		stroke: var(--color-haze);
		stroke-opacity: 0.13;
		stroke-width: var(--px);
	}

	.hatch path {
		stroke: var(--color-sky);
		stroke-opacity: 0.34;
		stroke-width: var(--px);
		stroke-dasharray: 1;
	}

	.coast {
		stroke: var(--color-sky);
		stroke-opacity: 0.85;
		stroke-width: calc(var(--px) * 1.1);
		stroke-linejoin: round;
		fill: var(--color-sky);
		fill-opacity: 0.045;
	}

	.hatch,
	.coast,
	.graticule {
		transition: opacity 700ms var(--ease-in-out);
	}

	.map[data-mode='gorod'] .hatch {
		opacity: 0.45;
	}

	/* маршруты */
	.routes {
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 180ms var(--ease-out),
			visibility 0s 180ms;
	}

	.map[data-mode='mezhgorod'] .routes-mezhgorod,
	.map[data-mode='negabarit'] .routes-negabarit {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 300ms var(--ease-out),
			visibility 0s;
	}

	.routes .line {
		stroke: var(--accent);
		stroke-width: calc(var(--px) * 1.6);
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.routes .line.road {
		stroke-dasharray: 1;
	}

	.routes .line.multi {
		stroke-dasharray: 0.018 0.022;
		stroke-linecap: butt;
	}

	.routes .glow {
		stroke: var(--accent);
		stroke-opacity: 0.13;
		stroke-width: calc(var(--px) * 7);
		stroke-linecap: round;
	}

	.routes .pulse {
		stroke: #fff;
		stroke-width: calc(var(--px) * 3);
		stroke-linecap: round;
		stroke-dasharray: 0.0001 0.9999;
		animation: run linear infinite;
		animation-delay: 2.2s;
		animation-fill-mode: backwards;
		stroke-dashoffset: 1;
	}

	.map[data-running='false'] .pulse,
	.map[data-running='false'] .orbit,
	.map[data-running='false'] .beat {
		animation-play-state: paused;
	}

	@keyframes run {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}

	/* города страны */
	.city {
		transition: opacity 250ms var(--ease-out);
	}

	.city.off {
		opacity: 0.4;
	}

	.map[data-mode='gorod'] .city {
		opacity: 0;
	}

	.city .dot {
		fill: var(--color-night);
		stroke: var(--accent);
		stroke-width: 1.5;
		transition: stroke 300ms var(--ease-out);
	}

	.city.hub .dot {
		fill: var(--accent);
		stroke: var(--color-night);
		stroke-width: 2;
		transition: fill 300ms var(--ease-out);
	}

	.city .beat {
		stroke: var(--accent);
		stroke-width: 1.5;
		transform-box: fill-box;
		transform-origin: center;
		animation: beat 2.6s var(--ease-out) infinite;
	}

	@keyframes beat {
		from {
			transform: scale(1);
			opacity: 0.9;
		}
		70%,
		to {
			transform: scale(4.2);
			opacity: 0;
		}
	}

	text {
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 500;
		fill: #dbe8f2;
		paint-order: stroke;
		stroke: var(--color-night);
		stroke-width: 4px;
		stroke-linejoin: round;
	}

	.city text {
		opacity: 0;
		transition: opacity 250ms var(--ease-out);
	}

	.city.labelled text {
		opacity: 1;
		transition-delay: 500ms;
	}

	.city.hub text {
		font-size: 15px;
		font-weight: 650;
		fill: #fff;
	}

	/* Москва и область */
	.town-map {
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 250ms var(--ease-out),
			visibility 0s 250ms;
	}

	.map[data-mode='gorod'] .town-map {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 500ms var(--ease-out) 600ms,
			visibility 0s;
	}

	.ring-road {
		stroke: #fff;
		stroke-opacity: 0.55;
		stroke-width: var(--px);
		stroke-dasharray: 1;
	}

	.ring-road.main {
		stroke-opacity: 1;
		stroke-width: calc(var(--px) * 2);
	}

	.highway {
		stroke: var(--color-sky);
		stroke-opacity: 0.6;
		stroke-width: var(--px);
		stroke-dasharray: 1;
	}

	.orbit {
		stroke: var(--color-beacon);
		stroke-width: calc(var(--px) * 4);
		stroke-linecap: round;
		stroke-dasharray: 0.0001 0.2499;
		animation: run 22s linear infinite;
	}

	.road-name {
		font-size: 11px;
		fill: var(--color-sky);
	}

	.ring-name {
		font-size: 12px;
		font-weight: 650;
		fill: #fff;
	}

	.town circle {
		fill: #fff;
	}

	.town text {
		font-size: 12px;
	}

	@media (max-width: 47.99rem) {
		.city.tier-2 text,
		.city.tier-3 text,
		.road-name {
			display: none;
		}

		text {
			font-size: 11px;
		}

		.city.hub text {
			font-size: 12px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pulse,
		.orbit,
		.beat {
			display: none;
		}
	}
</style>
