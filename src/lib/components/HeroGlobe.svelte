<script lang="ts">
	import { onMount } from 'svelte';
	import data from '#lib/map/globe.json';
	import HeroMap from './HeroMap.svelte';
	import { arc, basis, createGlobe, dir, dot, path, project, type Globe, type Vec3, type View } from '#lib/map/globe.ts';
	import type { DivisionId } from '#lib/content/types.ts';

	/*
	  Глобус с рельефом России. Текстуры собраны из тех же высот и в тех же цветах, что макет
	  из Blender (scripts/relief). «Межгород» и «Негабарит» поворачивают шар к своим городам
	  и проводят дуги из Москвы, «Город» ныряет к Москве: рельеф гаснет, проступает схема
	  с МКАД, ЦКАД и трассами. Шар можно покрутить мышью или пальцем.
	  Без WebGL2 показываем плоскую карту HeroMap.
	*/

	type Props = { mode: DivisionId; paused?: boolean };
	let { mode, paused = false }: Props = $props();

	type Side = 'l' | 'r' | 't' | 'b';
	/** На шаре европейская часть мелкая: подписаны опорные города, остальные огоньки называют себя при наведении. */
	const LABELS: Record<'mezhgorod' | 'negabarit', string[]> = {
		mezhgorod: [
			'spb', 'murmansk', 'arkhangelsk', 'kaliningrad', 'minsk', 'krasnodar', 'volgograd', 'kazan', 'ekb', 'nsk',
			'krsk', 'irkutsk', 'khabarovsk', 'vladivostok', 'astana', 'almaty'
		],
		negabarit: ['usinsk', 'surgut', 'urengoy', 'norilsk', 'mirny', 'yakutsk', 'magadan']
	};
	const LABELS_NARROW: Record<'mezhgorod' | 'negabarit', string[]> = {
		mezhgorod: ['spb', 'ekb', 'nsk', 'irkutsk', 'vladivostok'],
		negabarit: ['surgut', 'norilsk', 'mirny', 'yakutsk', 'magadan']
	};
	const SIDE: Record<string, Side> = {
		spb: 't', kaliningrad: 'l', minsk: 'l', krasnodar: 'b', rostov: 'l', volgograd: 'b', kazan: 't', samara: 'r',
		ekb: 't', nsk: 'b', krsk: 't', irkutsk: 't', murmansk: 'r', arkhangelsk: 'r', astana: 'b', almaty: 'r',
		khabarovsk: 'l', vladivostok: 'l', usinsk: 't', surgut: 'b', urengoy: 'l', norilsk: 'r', mirny: 'b',
		yakutsk: 't', magadan: 'r', obninsk: 'l', kaluga: 'l', tula: 'b', yaroslavl: 'r', vladimir: 'r', nn: 'l'
	};
	const SIDE_NARROW: Record<string, Side> = {
		spb: 't', ekb: 'b', vladivostok: 'l', obninsk: 'l', kaluga: 'b', yaroslavl: 't', vladimir: 'b', tula: 'b', nn: 'l'
	};
	const NAMED_ROADS = ['М-2', 'М-3', 'М-7', 'М-8'];

	const city = Object.fromEntries(data.cities.map((c) => [c.id, { ...c, w: dir(c.ll[0], c.ll[1]) }]));
	const moscow = city.moscow;
	const sites = data.cities.filter((c) => c.kind === 'site' && c.id !== 'moscow').map((c) => city[c.id]);
	const arcs = Object.fromEntries(
		Object.entries(data.arcs).map(([m, ids]) => [m, ids.map((id) => ({ to: id, pts: arc(moscow.w, city[id].w) }))])
	);
	const toW = (ll: number[][]) => ll.map(([lo, la]) => dir(lo, la));
	const rings = data.rings.map((r) => ({ name: r.name, pts: toW(r.ll) }));
	const roads = data.highways.map((h) => {
		const pts = toW(h.ll);
		return { name: h.name, pts, label: pts[Math.floor(pts.length * 0.42)], named: NAMED_ROADS.includes(h.name) };
	});
	const ckad = rings[1].pts[Math.round(rings[1].pts.length / 8)];

	/** Крайние точки России: камера подбирает приближение так, чтобы страна и дуги заняли всю площадку. */
	const EXTENT = [
		[20, 55], [33, 69.5], [58, 76], [104, 77.5], [140, 72], [177, 66], [160, 53], [131.5, 43], [38, 44], [47, 42]
	].map(([lo, la]) => dir(lo, la));

	// куда смотрит шар в каждом режиме; «Город» приближается к области между Калугой и Ярославлем
	const AIM = {
		mezhgorod: { lon: 82, lat: 57 },
		negabarit: { lon: 104, lat: 62 },
		gorod: { lon: 38.3, lat: 55.85 }
	};

	let box = $state({ w: 0, h: 0 });
	let wide = $state(true);
	/** Холст больше площадки карты (PAD с каждой стороны), чтобы ореолу было куда светить. */
	const PAD = 0.12;
	const area = $derived({ w: box.w / (1 + 2 * PAD), h: box.h / (1 + 2 * PAD) });
	/** Радиус шара целиком: от него считается приближение. */
	const r0 = $derived(Math.min(area.h, area.w) * 0.47);
	const roomy = $derived(area.w >= 800);
	/** Радиус шара для «Города»: схема занимает около двух третей площадки. */
	const rCity = $derived(Math.min((area.w * 0.62) / 0.041, (area.h * 0.62) / 0.06));

	const arcMode = $derived(mode === 'gorod' ? null : mode);
	const labelSet = $derived(arcMode ? (roomy ? LABELS : LABELS_NARROW)[arcMode] : []);
	const side = (id: string) => (!roomy && SIDE_NARROW[id]) || SIDE[id] || 'r';

	type Pt = { x: number; y: number; a: number };
	let ov = $state<{
		pts: Record<string, Pt>;
		arcs: { to: string; d: string }[];
		rings: string[];
		roads: string[];
		hw: Record<string, Pt>;
		ckad: Pt | null;
		globe: { cx: number; cy: number; r: number };
	} | null>(null);

	let hot = $state<string | null>(null);
	let failed = $state(false);
	let ready = $state(false);
	let canvas = $state<HTMLCanvasElement>();
	let host = $state<HTMLElement>();

	// --- состояние камеры -----------------------------------------------------------------------
	let cur = { lon: AIM.mezhgorod.lon, lat: AIM.mezhgorod.lat, k: 1, dim: 0, ox: 0, oy: 0 };
	let tw: { from: typeof cur; to: typeof cur; t0: number; dur: number } | null = null;
	let user = { lon: 0, lat: 0, vlon: 0, vlat: 0 };
	let dragging = $state(false);
	let reduce = false;
	let visible = true;
	let raf = 0;
	let driftT = 0;
	let last = 0;
	let gl: Globe | null = null;
	let dpr = 1;

	const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
	const fade = (z: number) => Math.min(1, Math.max(0, (z - 0.04) / 0.18));

	/**
	 * Россия, СНГ и дуги режима вписываются в площадку: шар получается больше поля,
	 * от него остаётся дуга горизонта с ореолом, а страна занимает почти весь кадр.
	 */
	function fit(lon: number, lat: number, m: 'mezhgorod' | 'negabarit') {
		const b = basis(lon, lat);
		const pts = [...EXTENT, ...arcs[m].flatMap((a) => a.pts)];
		let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
		for (const w of pts) {
			const x = dot(w, b.east), y = dot(w, b.north), z = dot(w, b.center);
			if (z < 0 && x * x + y * y < 1) continue;
			x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
		}
		const R = Math.min((area.w * (wide ? 0.84 : 0.84)) / (x1 - x0), (area.h * 0.8) / (y1 - y0));
		if (!(R > 0) || !Number.isFinite(R)) return { k: 1, ox: 0, oy: 0 };
		// на широком экране слева заголовок: кадр чуть сдвинут вправо
		const shift = wide ? area.w * 0.05 : 0;
		return { k: R / Math.max(r0, 1), ox: (-(x0 + x1) / 2) * R + shift, oy: ((y0 + y1) / 2) * R };
	}

	function goal() {
		const a = AIM[mode];
		if (mode === 'gorod') return { lon: a.lon, lat: a.lat, k: rCity / Math.max(r0, 1), dim: 1, ox: 0, oy: 0 };
		return { lon: a.lon, lat: a.lat, dim: 0, ...fit(a.lon, a.lat, mode) };
	}

	function start() {
		if (!raf && gl && ready) raf = requestAnimationFrame(frame);
	}

	// смена режима: плавный поворот и наезд, пользовательский поворот сбрасывается
	$effect(() => {
		void mode;
		void box.w;
		void box.h;
		if (!r0) return;
		const to = goal();
		const from = { ...cur, lon: cur.lon + user.lon, lat: cur.lat + user.lat, k: cur.k > 0 ? cur.k : 1 };
		user = { lon: 0, lat: 0, vlon: 0, vlat: 0 };
		if (reduce || !ready) {
			cur = to;
			tw = null;
		} else {
			// масштаб тянем по логарифму, чтобы нырок к Москве шёл равномерно
			tw = { from, to, t0: performance.now(), dur: mode === 'gorod' || from.k > 1.5 ? 1500 : 1100 };
		}
		start();
	});

	$effect(() => {
		void paused;
		start();
	});

	function frame(now: number) {
		raf = 0;
		if (!gl || !box.w) return;
		const dt = last ? Math.min(64, now - last) : 16;
		last = now;

		let moving = false;
		if (tw) {
			const t = Math.min(1, (now - tw.t0) / tw.dur);
			const e = ease(t);
			const lk = Math.log(tw.from.k) + (Math.log(tw.to.k) - Math.log(tw.from.k)) * e;
			cur = {
				lon: tw.from.lon + (tw.to.lon - tw.from.lon) * e,
				lat: tw.from.lat + (tw.to.lat - tw.from.lat) * e,
				k: Math.exp(lk),
				ox: tw.from.ox + (tw.to.ox - tw.from.ox) * e,
				oy: tw.from.oy + (tw.to.oy - tw.from.oy) * e,
				dim: tw.from.dim + (tw.to.dim - tw.from.dim) * Math.min(1, Math.max(0, (e - 0.25) / 0.6))
			};
			if (t >= 1) tw = null;
			moving = true;
		}

		// инерция после того, как шар отпустили
		if (!dragging && (Math.abs(user.vlon) > 0.002 || Math.abs(user.vlat) > 0.002)) {
			user.lon += user.vlon * dt;
			user.lat += user.vlat * dt;
			const f = Math.pow(0.94, dt / 16);
			user.vlon *= f;
			user.vlat *= f;
			moving = true;
		}
		// Россия не уходит с глаз: шар крутится в пределах ±70° по долготе и ±25° по широте
		user.lon = Math.max(-70, Math.min(70, user.lon));
		user.lat = Math.max(-25, Math.min(Math.min(25, 80 - cur.lat), user.lat));

		// лёгкое покачивание, пока на шар смотрят
		const drifting = !reduce && !paused && !dragging && mode !== 'gorod' && !tw;
		if (drifting) driftT += dt;
		const drift = reduce ? 0 : Math.sin((driftT / 26000) * Math.PI * 2) * 2.5;

		const v: View = {
			lon: cur.lon + user.lon + drift,
			lat: cur.lat + user.lat,
			r: r0 * cur.k,
			cx: box.w / 2 + cur.ox,
			cy: box.h / 2 + cur.oy
		};
		const b = basis(v.lon, v.lat);
		gl.draw(v, b, cur.dim, dpr);
		overlay(v, b);

		if ((moving || drifting || dragging) && visible) raf = requestAnimationFrame(frame);
		else last = 0;
	}

	function overlay(v: View, b: ReturnType<typeof basis>) {
		const pt = (w: Vec3): Pt => {
			const p = project(w, b, v);
			return { x: p.x, y: p.y, a: fade(p.z) };
		};
		const pts: Record<string, Pt> = {};
		for (const id in city) pts[id] = pt(city[id].w);
		const hw: Record<string, Pt> = {};
		for (const r of roads) if (r.named) hw[r.name] = pt(r.label);
		const near = cur.k > 4;
		ov = {
			pts,
			arcs: arcMode ? arcs[arcMode].map((a) => ({ to: a.to, d: path(a.pts, b, v) })) : [],
			rings: near ? rings.map((r) => path(r.pts, b, v, true)) : [],
			roads: near ? roads.map((r) => path(r.pts, b, v)) : [],
			hw,
			ckad: pt(ckad),
			globe: { cx: v.cx, cy: v.cy, r: v.r }
		};
	}

	// --- поворот мышью и пальцем ------------------------------------------------------------
	let px = 0;
	let py = 0;
	let pt0 = 0;
	function down(e: PointerEvent) {
		if (mode === 'gorod' || e.button > 0) return;
		e.preventDefault();
		dragging = true;
		px = e.clientX;
		py = e.clientY;
		pt0 = performance.now();
		user.vlon = user.vlat = 0;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		start();
	}
	function move(e: PointerEvent) {
		if (!dragging) return;
		const now = performance.now();
		const k = 180 / Math.PI / (r0 * cur.k);
		const dlon = -(e.clientX - px) * k;
		const dlat = (e.clientY - py) * k;
		user.lon += dlon;
		user.lat += dlat;
		const dt = Math.max(16, now - pt0);
		const cap = (x: number) => Math.max(-0.08, Math.min(0.08, x));
		user.vlon = cap(dlon / dt);
		user.vlat = cap(dlat / dt);
		px = e.clientX;
		py = e.clientY;
		pt0 = now;
	}
	function up() {
		dragging = false;
		start();
	}

	function measure(node: HTMLElement) {
		const ro = new ResizeObserver(() => {
			box = { w: node.clientWidth, h: node.clientHeight };
			wide = innerWidth >= 1024;
			dpr = Math.min(2, devicePixelRatio || 1);
			gl?.resize(Math.round(box.w * dpr), Math.round(box.h * dpr));
			start();
		});
		ro.observe(node);
		return { destroy: () => ro.disconnect() };
	}

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!canvas) return;
		gl = createGlobe(canvas, '/map/globe-base.webp', '/map/globe-ru.webp');
		if (!gl) {
			failed = true;
			return;
		}
		dpr = Math.min(2, devicePixelRatio || 1);
		gl.resize(Math.round(box.w * dpr), Math.round(box.h * dpr));
		gl.ready.then(
			() => {
				ready = true;
				cur = goal();
				start();
			},
			() => (failed = true)
		);

		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			start();
		});
		if (host) io.observe(host);
		const vis = () => {
			visible = !document.hidden;
			start();
		};
		document.addEventListener('visibilitychange', vis);
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			document.removeEventListener('visibilitychange', vis);
			gl?.dispose();
		};
	});

	const at = (p: Pt | undefined) => (p ? `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)` : 'none');
</script>

<svelte:head>
	<link rel="preload" as="image" href="/map/globe-ru.webp" fetchpriority="high" />
	<link rel="preload" as="image" href="/map/globe-base.webp" />
</svelte:head>

{#if failed}
	<HeroMap {mode} {paused} />
{:else}
	<div class="globe" class:ready class:zoomed={mode === 'gorod'} class:paused bind:this={host} use:measure>
		<canvas bind:this={canvas}></canvas>

		{#if ov && ready}
			{#if mode !== 'gorod'}
				<!-- круг под шаром ловит перетаскивание; всё остальное поле пропускает клики к тексту -->
				<div
					class="grab"
					class:dragging
					style:left="{ov.globe.cx - ov.globe.r}px"
					style:top="{ov.globe.cy - ov.globe.r}px"
					style:width="{ov.globe.r * 2}px"
					style:height="{ov.globe.r * 2}px"
					onpointerdown={down}
					onpointermove={move}
					onpointerup={up}
					onpointercancel={up}
					role="presentation"
				></div>
			{/if}

			<svg aria-hidden="true">
				{#key arcMode}
					<g class="arcs">
						{#each ov.arcs as a, i (a.to)}
							<path class="halo" d={a.d} style:--i={i} />
							<path class="arc" class:hot={hot === a.to} d={a.d} pathLength="1" style:--i={i} />
						{/each}
					</g>
				{/key}
				<g class="scheme">
					{#each ov.roads as d, i (i)}<path class="road" {d} />{/each}
					{#each ov.rings as d, i (i)}<path class="ring" {d} />{/each}
				</g>
			</svg>

			<div class="labels">
				{#if mode !== 'gorod'}
					{#each data.cities as c (c.id)}
						{#if c.id !== 'moscow'}
							{@const p = ov.pts[c.id]}
							{@const lit = arcMode ? data.arcs[arcMode].includes(c.id) : false}
							<span
								class="city side-{side(c.id)}"
								class:lit
								class:named={lit && labelSet.includes(c.id)}
								style:transform={at(p)}
								style:opacity={p.a}
								style:visibility={p.a > 0 ? 'visible' : 'hidden'}
								role="presentation"
								onpointerenter={() => (hot = c.id)}
								onpointerleave={() => (hot = null)}
								onpointerdown={down}
								onpointermove={move}
								onpointerup={up}
								onpointercancel={up}
							>
								<i></i><b>{c.name}</b>
							</span>
						{/if}
					{/each}
				{:else}
					{#each roads.filter((r) => r.named) as r (r.name)}
						<span class="hw" style:transform={at(ov.hw[r.name])}><b>{r.name}</b></span>
					{/each}
					{#if roomy && ov.ckad}<span class="ringname" style:transform={at(ov.ckad)}><b>ЦКАД</b></span>{/if}
					{#each sites as c (c.id)}
						<span class="city lit named site side-{side(c.id)}" style:transform={at(ov.pts[c.id])}>
							<i></i><b>{c.name}</b>
						</span>
					{/each}
				{/if}

				<span class="hub" style:transform={at(ov.pts.moscow)} style:opacity={ov.pts.moscow.a}>
					<i class="beam"></i>
					<i class="pulse"></i>
					<i class="core"></i>
					<b>Москва</b>
				</span>
			</div>
		{/if}
	</div>
{/if}

<style>
	.globe {
		position: absolute;
		user-select: none;
		-webkit-user-select: none;
		/* то же, что PAD в скрипте: поле на 12 % шире площадки с каждой стороны */
		inset: -12%;
		overflow: hidden;
		/* края поля уходят в растушёвку: при нырке к Москве шар больше поля */
		--fade-x: linear-gradient(to right, transparent, #000 10%, #000 90%, transparent);
		--fade-y: linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent);
		-webkit-mask-image: var(--fade-x), var(--fade-y);
		-webkit-mask-composite: source-in;
		mask-image: var(--fade-x), var(--fade-y);
		mask-composite: intersect;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
	}

	.ready canvas {
		opacity: 1;
	}

	.grab {
		position: absolute;
		border-radius: 50%;
		pointer-events: auto;
		cursor: grab;
		/* вертикальный жест на телефоне прокручивает страницу, горизонтальный крутит шар */
		touch-action: pan-y;
	}

	.grab.dragging {
		cursor: grabbing;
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
		pointer-events: none;
	}

	.halo {
		stroke: rgb(127 176 255 / 0.14);
		stroke-width: 6px;
	}

	.arc {
		stroke: #b9d2ff;
		stroke-opacity: 0.8;
		stroke-width: 1.5px;
		transition: stroke 200ms var(--ease-out), stroke-opacity 200ms var(--ease-out);
	}

	.arc.hot {
		stroke: #fff;
		stroke-opacity: 1;
	}

	.scheme {
		opacity: 0;
		transition: opacity 250ms var(--ease-out);
	}

	.zoomed .scheme {
		opacity: 1;
		transition-delay: 700ms;
	}

	.road {
		stroke: rgb(156 192 255 / 0.55);
		stroke-width: 1.2px;
	}

	.ring {
		stroke: #cfe0ff;
		stroke-width: 1.2px;
		fill: rgb(127 176 255 / 0.07);
	}

	/* подписи */
	.labels {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.city,
	.hub,
	.hw,
	.ringname {
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		height: 0;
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

	.city.lit {
		pointer-events: auto;
		cursor: grab;
		touch-action: pan-y;
	}

	.city.lit:hover b {
		display: block;
	}

	.city.lit::after {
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

	.zoomed .hub .beam {
		opacity: 0;
	}

	.zoomed .labels .city,
	.zoomed .labels .hw,
	.zoomed .labels .ringname {
		animation: appear 300ms var(--ease-out) 900ms both;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		canvas {
			transition: opacity 700ms var(--ease-out);
		}

		/* дуги вычерчиваются из Москвы одна за другой */
		.arc {
			stroke-dasharray: 1 1;
			animation: draw 1100ms var(--ease-out) both;
			animation-delay: calc(500ms + var(--i) * 60ms);
		}

		.halo {
			animation: fade 900ms var(--ease-out) both;
			animation-delay: calc(700ms + var(--i) * 60ms);
		}

		.hub .pulse {
			animation: pulse 2600ms var(--ease-out) infinite 1200ms;
		}

		.paused .hub .pulse {
			animation-play-state: paused;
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
