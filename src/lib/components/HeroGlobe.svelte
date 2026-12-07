<script lang="ts">
	import { url } from '#lib/url.ts';
	import { onMount } from 'svelte';
	import data from '#lib/map/globe.json';
	import HeroMap from './HeroMap.svelte';
	import { arc, basis, createGlobe, dir, dot, path, project, type Basis, type Globe, type Vec3, type View } from '#lib/map/globe.ts';
	import type { DivisionId } from '#lib/content/types.ts';

	/*
	  Глобус с рельефом России. Текстуры собраны из тех же высот и в тех же цветах, что макет
	  из Blender (scripts/relief). «Межгород» и «Негабарит» поворачивают шар к своим городам
	  и проводят дуги из Москвы, «Город» ныряет к Москве: рельеф гаснет, проступает схема
	  «кольца и лучи»: Садовое, ТТК, МКАД настоящей формы, трассы с огоньками доставки,
	  а у края кадра ярлычки направлений к Обнинску, Калуге, Туле, Владимиру и Ярославлю. Вращать шар нельзя: он только слегка покачивается сам.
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
		spb: 't', kaliningrad: 'l', minsk: 'l', krasnodar: 'b', rostov: 'l', volgograd: 'r', kazan: 't', samara: 'r',
		ekb: 't', nsk: 'b', krsk: 't', irkutsk: 't', murmansk: 'r', arkhangelsk: 'r', astana: 'b', almaty: 'r',
		khabarovsk: 'l', vladivostok: 'l', usinsk: 't', surgut: 'b', urengoy: 'l', norilsk: 'r', mirny: 'b',
		yakutsk: 't', magadan: 'r', obninsk: 'l', kaluga: 'l', tula: 'b', yaroslavl: 'r', vladimir: 'r', nn: 'l'
	};
	const SIDE_NARROW: Record<string, Side> = {
		spb: 't', ekb: 'b', vladivostok: 'l', obninsk: 'l', kaluga: 'b', yaroslavl: 't', vladimir: 'b', tula: 'b', nn: 'l'
	};
	/** Трассы к городам с сайта: где они уходят за край схемы, стоит ярлычок направления. */
	const DIRS: Record<string, string[]> = { 'М-3': ['obninsk', 'kaluga'], 'М-2': ['tula'], 'М-7': ['vladimir', 'nn'], 'М-8': ['yaroslavl'] };
	/**
	 * Волна доставки: контур МКАД расходится от Кремля и растёт до ЦКАД.
	 * Три волны по кругу WAVE секунд, сдвинуты на треть: новая каждые WAVE / 3 секунды.
	 * Масштаб растёт равномерно от WAVE_FROM до WAVE_TO, поэтому момент, когда волна
	 * доходит до города, считается заранее, и город вспыхивает ровно тогда.
	 */
	const WAVE = 6;
	const WAVE_FROM = 0.12;
	const WAVE_TO = 3.1;

	const city = Object.fromEntries(data.cities.map((c) => [c.id, { ...c, w: dir(c.ll[0], c.ll[1]) }]));
	const moscow = city.moscow;
	/** Подмосковье в «Городе»: подписи помельче, без свечения. */
	const towns = data.towns.map((t) => ({ ...t, w: dir(t.ll[0], t.ll[1]) }));
	const TOWN_SIDE: Record<string, Side> = {
		zelenograd: 'l', khimki: 'l', mytishchi: 't', balashikha: 'r', lyubertsy: 'r', podolsk: 'r', odintsovo: 'l', domodedovo: 'r'
	};
	const sites = data.cities.filter((c) => c.kind === 'site' && c.id !== 'moscow').map((c) => city[c.id]);
	const arcs = Object.fromEntries(
		Object.entries(data.arcs).map(([m, ids]) => [m, ids.map((id) => ({ to: id, pts: arc(moscow.w, city[id].w) }))])
	);
	const toW = (ll: number[][]) => ll.map(([lo, la]) => dir(lo, la));
	// кольца подписаны в северной точке: подписи встают столбиком над центром, как деления
	const rings = data.rings.map((r) => {
		const pts = toW(r.ll);
		const top = r.ll.reduce((a, p, i) => (p[1] > r.ll[a][1] ? i : a), 0);
		return { name: r.name, pts, tag: r.name === 'ЦКАД' ? pts[Math.round(pts.length / 8)] : pts[top] };
	});
	const roads = data.highways.map((h) => ({ name: h.name, pts: toW(h.ll), to: DIRS[h.name] ?? null }));

	/** Крайние точки России: камера подбирает приближение так, чтобы страна и дуги заняли всю площадку. */
	const EXTENT = [
		[20, 55], [33, 69.5], [58, 76], [104, 77.5], [140, 72], [177, 66], [189, 66], [160, 53], [131.5, 43], [38, 44], [47, 42]
	].map(([lo, la]) => dir(lo, la));

	// куда смотрит шар в каждом режиме; «Город» приближается к области между Калугой и Ярославлем
	const AIM = {
		mezhgorod: { lon: 92, lat: 57 },
		negabarit: { lon: 114, lat: 62 },
		gorod: { lon: 37.62, lat: 55.75 }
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
	const rCity = $derived(roomy ? Math.min(area.w / 0.023, area.h / 0.0145) : Math.min(area.w / 0.017, area.h / 0.0125));

	const arcMode = $derived(mode === 'gorod' ? null : mode);
	const labelSet = $derived(arcMode ? (roomy ? LABELS : LABELS_NARROW)[arcMode] : []);
	const side = (id: string) => (!roomy && SIDE_NARROW[id]) || SIDE[id] || 'r';

	type Pt = { x: number; y: number; a: number };
	type Exit = { road: string; names: string; x: number; y: number; edge: 'l' | 'r' | 't' | 'b'; angle: number };
	type Scheme = {
		rings: { name: string; d: string; tag: Pt }[];
		roads: string[];
		exits: Exit[];
		inside: Record<string, boolean>;
		center: Pt;
		/** Через сколько секунд от начала круга волна доходит до подмосковного города. */
		ping: Record<string, number>;
	};
	let ov = $state<{
		pts: Record<string, Pt>;
		arcs: { to: string; d: string }[];
		scheme: Scheme | null;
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
	let reduce = $state(false);
	let visible = true;
	let raf = 0;
	let driftT = 0;
	let last = 0;
	let gl: Globe | null = null;
	let dpr = 1;
	/**
	 * Телефон: шар рисуется в 1,5 плотности вместо 2, края гаснут в шейдере вместо CSS-маски,
	 * подписи двигаются отдельными слоями. Иначе смена режима идёт рывками.
	 */
	let phone = $state(false);
	/** Телефон в перелёте между режимами: летит только шар, подписи и линии ждут посадки. */
	let flying = $state(false);
	const pixelRatio = () => Math.min(phone ? 1.5 : 2, devicePixelRatio || 1);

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
		// по высоте приближаем смело, по ширине оставляем запас: справа Чукотка и подпись Магадана
		const R = Math.min((area.w * (wide ? 0.93 : 0.88)) / (x1 - x0), (area.h * 0.94) / (y1 - y0));
		if (!(R > 0) || !Number.isFinite(R)) return { k: 1, ox: 0, oy: 0 };
		// на широком экране слева заголовок: кадр сдвинут вправо, но не дальше правого края площадки
		const shift = wide ? Math.min(area.w * 0.08, Math.max(0, (area.w - (x1 - x0) * R) / 2 - area.w * 0.05)) : 0;
		return { k: R / Math.max(r0, 1), ox: (-(x0 + x1) / 2) * R + shift, oy: ((y0 + y1) / 2) * R };
	}

	function goal() {
		const a = AIM[mode];
		if (mode === 'gorod')
			return { lon: a.lon, lat: a.lat, k: rCity / Math.max(r0, 1), dim: 1, ox: wide ? area.w * 0.08 : 0, oy: 0 };
		return { lon: a.lon, lat: a.lat, dim: 0, ...fit(a.lon, a.lat, mode) };
	}

	function start() {
		if (!raf && gl && ready) raf = requestAnimationFrame(frame);
	}

	// смена режима: плавный поворот и наезд
	$effect(() => {
		void mode;
		void box.w;
		void box.h;
		if (!r0) return;
		const to = goal();
		const from = { ...cur, k: cur.k > 0 ? cur.k : 1 };
		if (reduce || !ready) {
			cur = to;
			tw = null;
			flying = false;
		} else {
			flying = phone;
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
			if (t >= 1) {
				tw = null;
				flying = false;
			}
			moving = true;
		}

		// лёгкое покачивание, пока на шар смотрят
		const drifting = !reduce && !paused && mode !== 'gorod' && !tw;
		if (drifting) driftT += dt;
		// покачивание гаснет вместе с рельефом: в «Городе» 2,5° долготы — это 150 км, Москва уехала бы за край
		const drift = reduce ? 0 : Math.sin((driftT / 26000) * Math.PI * 2) * 2.5 * (1 - cur.dim);

		const v: View = {
			lon: cur.lon + drift,
			lat: cur.lat,
			r: r0 * cur.k,
			cx: box.w / 2 + cur.ox,
			cy: box.h / 2 + cur.oy
		};
		const b = basis(v.lon, v.lat);
		gl.draw(v, b, cur.dim, dpr, phone ? 0.1 : 0);
		// на телефоне слой SVG с подписями в перелёте не пересчитываем: он скрыт до посадки
		if (!(phone && tw)) overlay(v, b);

		if ((moving || drifting) && visible) raf = requestAnimationFrame(frame);
		else last = 0;
	}

	function overlay(v: View, b: ReturnType<typeof basis>) {
		const pt = (w: Vec3): Pt => {
			const p = project(w, b, v);
			return { x: p.x, y: p.y, a: fade(p.z) };
		};
		const pts: Record<string, Pt> = {};
		for (const id in city) pts[id] = pt(city[id].w);
		for (const t of towns) pts[t.id] = pt(t.w);
		ov = {
			pts,
			arcs: arcMode ? arcs[arcMode].map((a) => ({ to: a.to, d: path(a.pts, b, v) })) : [],
			scheme: cur.k > 4 ? scheme(pts, pt, b, v) : null,
			globe: { cx: v.cx, cy: v.cy, r: v.r }
		};
	}

	/** Видимая часть схемы в координатах холста; на широком экране слева заголовок. */
	function viewRect() {
		const x0 = (box.w - area.w) / 2;
		const y0 = (box.h - area.h) / 2;
		const m = 14;
		// справа площадка заходит за край экрана: ярлычки держим чуть левее
		return { x0: x0 + (wide ? area.w * 0.3 : 0) + m, y0: y0 + m, x1: x0 + area.w * (wide ? 0.96 : 1) - m, y1: y0 + area.h - m };
	}

	function scheme(pts: Record<string, Pt>, pt: (w: Vec3) => Pt, b: Basis, v: View): Scheme {
		const f = viewRect();
		const inside: Record<string, boolean> = {};
		for (const id in pts) {
			const p = pts[id];
			inside[id] = p.x > f.x0 && p.x < f.x1 && p.y > f.y0 && p.y < f.y1;
		}
		const exits: Exit[] = [];
		for (const r of roads) {
			if (!r.to) continue;
			const far = r.to.filter((id) => !inside[id]);
			if (!far.length) continue;
			// последняя точка трассы внутри кадра и край, через который она уходит
			// ярлычок только там, где трасса побывала в кадре и вышла из него
			let prev: Pt | null = null;
			for (const w of r.pts) {
				const p = pt(w);
				const ins = p.x > f.x0 && p.x < f.x1 && p.y > f.y0 && p.y < f.y1;
				if (!prev) {
					if (ins) prev = p;
					continue;
				}
				if (!ins) {
					const edge = p.x <= f.x0 ? 'l' : p.x >= f.x1 ? 'r' : p.y <= f.y0 ? 't' : 'b';
					const angle = (Math.atan2(p.y - prev.y, p.x - prev.x) * 180) / Math.PI;
					// на узком экране ярлычок короче: только ближайший город направления
					const names = (roomy ? far : far.slice(0, 1)).map((id) => city[id].name).join(', ');
					// ярлычок целиком в кадре: ширину оцениваем по числу букв
					const half = (names.length * 6.6 + 52) / 2;
					const x = edge === 't' || edge === 'b' ? Math.min(Math.max(prev.x, f.x0 + half), f.x1 - half) : prev.x;
					const y = edge === 'l' || edge === 'r' ? Math.min(Math.max(prev.y, f.y0 + 12), f.y1 - 12) : prev.y;
					exits.push({ road: r.name, names, x, y, edge, angle });
					break;
				}
				prev = p;
			}
		}
		// средний радиус МКАД на экране: по нему считаем, когда волна дойдёт до города
		const c = pts.moscow;
		const mk = rings[2].pts.map(pt);
		const rMkad = mk.reduce((acc, p) => acc + Math.hypot(p.x - c.x, p.y - c.y), 0) / mk.length || 1;
		const ping: Record<string, number> = {};
		for (const t of towns) {
			const p = pts[t.id];
			const sc = Math.hypot(p.x - c.x, p.y - c.y) / rMkad;
			const at = ((sc - WAVE_FROM) / (WAVE_TO - WAVE_FROM)) * WAVE;
			ping[t.id] = ((at % (WAVE / 3)) + WAVE / 3) % (WAVE / 3);
		}
		return {
			center: c,
			ping,
			rings: rings.map((r) => ({ name: r.name, d: path(r.pts, b, v, true), tag: pt(r.tag) })),
			roads: roads.map((r) => path(r.pts, b, v)),
			exits,
			inside
		};
	}

	function measure(node: HTMLElement) {
		const ro = new ResizeObserver(() => {
			box = { w: node.clientWidth, h: node.clientHeight };
			wide = innerWidth >= 1024;
			phone = matchMedia('(max-width: 47.99rem)').matches;
			dpr = pixelRatio();
			gl?.resize(Math.round(box.w * dpr), Math.round(box.h * dpr));
			start();
		});
		ro.observe(node);
		return { destroy: () => ro.disconnect() };
	}

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		phone = matchMedia('(max-width: 47.99rem)').matches;
		if (!canvas) return;
		gl = createGlobe(canvas, url('/map/globe-base.webp'), url('/map/globe-ru.webp'), phone ? 4 : 8);
		if (!gl) {
			failed = true;
			return;
		}
		dpr = pixelRatio();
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
	<link rel="preload" as="image" href={url('/map/globe-ru.webp')} fetchpriority="high" />
	<link rel="preload" as="image" href={url('/map/globe-base.webp')} />
</svelte:head>

{#if failed}
	<HeroMap {mode} {paused} />
{:else}
	<div class="globe" class:ready class:phone class:flying class:zoomed={mode === 'gorod'} class:paused bind:this={host} use:measure>
		<canvas bind:this={canvas}></canvas>

		{#if ov && ready}
			<svg aria-hidden="true">
				<!-- на телефоне дуги заново вычерчиваются после посадки -->
				{#key phone && flying ? null : arcMode}
					<g class="arcs">
						{#each ov.arcs as a, i (a.to)}
							<path class="halo" d={a.d} style:--i={i} />
							<path class="arc" class:hot={hot === a.to} d={a.d} pathLength="1" style:--i={i} />
						{/each}
					</g>
				{/key}
				{#if ov.scheme}
					{@const sc = ov.scheme}
					<defs>
						<radialGradient id="hg-city">
							<stop offset="0" stop-color="#7fb0ff" stop-opacity="0.26" />
							<stop offset="1" stop-color="#7fb0ff" stop-opacity="0.07" />
						</radialGradient>
					</defs>
					<g class="scheme">
						<path class="city-fill" d={sc.rings[2].d} />
						{#each sc.roads as d, i (i)}
							<path class="road" class:dir={!!roads[i].to} id="hg-road-{i}" {d} />
						{/each}
						{#each sc.rings as r (r.name)}<path class="ring" data-ring={r.name} d={r.d} />{/each}
						{#if !reduce}
							{#each [0, 1, 2] as i (i)}
								<path
									class="wave"
									d={sc.rings[2].d}
									style:transform-origin="{sc.center.x}px {sc.center.y}px"
									style:--i={i}
									style:--wave="{WAVE}s"
									style:--from={WAVE_FROM}
									style:--to={WAVE_TO}
								/>
							{/each}
						{/if}
					</g>
				{/if}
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
							>
								<i></i><b>{c.name}</b>
							</span>
						{/if}
					{/each}
				{:else if ov.scheme}
					{@const sc = ov.scheme}
					{#each sc.rings as r (r.name)}
						<!-- Садовое и ТТК в масштабе схемы малы: подписаны только МКАД и ЦКАД -->
						{#if r.name === 'МКАД' || (roomy && r.name === 'ЦКАД')}
							<span class="ringname" data-ring={r.name} style:transform={at(r.tag)}><b>{r.name}</b></span>
						{/if}
					{/each}
					{#each sites as c (c.id)}
						{#if sc.inside[c.id]}
							<span class="city lit named site side-{side(c.id)}" style:transform={at(ov.pts[c.id])}>
								<i></i><b>{c.name}</b>
							</span>
						{/if}
					{/each}
					{#each sc.exits as e (e.road)}
						<span class="exit edge-{e.edge}" style:transform="translate({e.x}px, {e.y}px)">
							<span class="chip">
								<svg class="arrow" viewBox="0 0 10 10" style:rotate="{e.angle}deg"><path d="M2 2 8 5 2 8Z" /></svg>
								<b>{e.road}</b>
								{e.names}
							</span>
						</span>
					{/each}
					{#each towns as t (t.id)}
						{#if t.tier <= (roomy ? 3 : 2)}
							<span
								class="city named town side-{TOWN_SIDE[t.id] ?? 'r'}"
								style:transform={at(ov.pts[t.id])}
								style:--ping="{sc.ping[t.id] ?? 0}s"
								style:--beat="{WAVE / 3}s"
							>
								<i></i><b>{t.name}</b>
							</span>
						{/if}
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

	/* телефон: без маски на всём поле; холст гаснет к краям сам, подписи и дуги обрезаны по площадке */
	.globe.phone {
		-webkit-mask-image: none;
		mask-image: none;
	}

	.phone svg,
	.phone .labels {
		clip-path: inset(8%);
		transition: opacity 300ms var(--ease-out);
	}

	/* перелёт на телефоне: летит только шар, слой с линиями и подписями не рисуется вовсе */
	.phone.flying svg,
	.phone.flying .labels {
		visibility: hidden;
		opacity: 0;
		transition: none;
	}

	/* после посадки слой проявляется целиком: отдельные задержки подписей не нужны */
	.phone.zoomed .labels .city,
	.phone.zoomed .labels .ringname,
	.phone.zoomed .labels .exit {
		animation: none;
	}

	.phone.zoomed .scheme {
		transition-delay: 0ms;
	}

	/* подпись едет своим слоем: сдвиг не перерисовывает тени остальных */
	.phone .city,
	.phone .hub {
		will-change: transform;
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

	/* схема Москвы: город внутри МКАД чуть светлее фона, кольца белые */
	.city-fill {
		fill: url(#hg-city);
		stroke: none;
	}

	.road {
		stroke: rgb(156 192 255 / 0.28);
		stroke-width: 1px;
	}

	.road.dir {
		stroke: rgb(156 192 255 / 0.6);
		stroke-width: 1.4px;
	}

	.ring {
		stroke: rgb(219 231 255 / 0.75);
		stroke-width: 1.1px;
	}

	.ring[data-ring='МКАД'] {
		stroke: #e6eeff;
		stroke-width: 1.8px;
	}

	.ring[data-ring='ЦКАД'] {
		stroke: rgb(219 231 255 / 0.4);
		stroke-dasharray: 2 6;
		stroke-linecap: round;
	}

	/* волна доставки: контур МКАД растёт от Кремля; толщина линии не растёт вместе с ним */
	.wave {
		fill: rgb(127 176 255 / 0.05);
		stroke: #9cc0ff;
		stroke-width: 1.25px;
		vector-effect: non-scaling-stroke;
		transform-box: view-box;
		opacity: 0;
		pointer-events: none;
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

	/* подмосковные города: под огнями, тише сайтовых */
	.town b {
		font-size: 0.75rem;
		color: rgb(238 243 255 / 0.72);
	}

	.town i {
		width: 0.25rem;
		height: 0.25rem;
		left: -0.125rem;
		top: -0.125rem;
		background: #cfe0ff;
		opacity: 0.6;
	}

	.ringname b {
		position: absolute;
		left: 0;
		translate: -50% 0;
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
	.zoomed .labels .ringname,
	.zoomed .labels .exit {
		animation: appear 300ms var(--ease-out) 900ms both;
	}

	/* ярлычок направления у края схемы: трасса уходит за кадр к городам с сайта */
	.exit {
		position: absolute;
		left: 0;
		top: 0;
	}

	.chip {
		position: absolute;
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.3125rem 0.625rem 0.3125rem 0.5rem;
		border: 1px solid rgb(207 224 255 / 0.28);
		border-radius: 999px;
		background: rgb(6 18 64 / 0.78);
		font-size: 0.75rem;
		line-height: 1;
		white-space: nowrap;
		color: #eef3ff;
	}

	.chip b {
		padding: 0.125rem 0.3125rem;
		border-radius: 999px;
		font-size: 0.6875rem;
		font-weight: 500;
		color: var(--color-navy);
		background: #cfe0ff;
	}

	.arrow {
		width: 0.625rem;
		height: 0.625rem;
		fill: #9cc0ff;
	}

	.edge-r .chip {
		right: 0;
		translate: 0 -50%;
	}

	.edge-l .chip {
		left: 0;
		translate: 0 -50%;
	}

	.edge-t .chip {
		top: 0;
		translate: -50% 0;
	}

	.edge-b .chip {
		bottom: 0;
		translate: -50% 0;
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

		/* равномерный рост: так время прихода волны к городу считается заранее */
		.wave {
			animation: wave var(--wave) linear infinite;
			animation-delay: calc(var(--i) * var(--wave) / -3);
		}

		/* город вспыхивает, когда до него доходит волна */
		.town i {
			animation: ping var(--beat) var(--ease-out) var(--ping) infinite;
		}

		.paused .wave,
		.paused .town i {
			animation-play-state: paused;
		}

		/* на телефоне дуги чертятся сразу после посадки */
		.phone .arc {
			animation-delay: calc(var(--i) * 40ms);
		}

		.phone .halo {
			animation-delay: calc(200ms + var(--i) * 40ms);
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

	@keyframes wave {
		0% {
			scale: var(--from);
			opacity: 0;
		}
		8% {
			opacity: 0.85;
		}
		100% {
			scale: var(--to);
			opacity: 0;
		}
	}

	@keyframes ping {
		0% {
			scale: 2.6;
			opacity: 1;
			background: #fff;
			box-shadow: 0 0 0.5rem 0.125rem rgb(156 192 255 / 0.8);
		}
		45%,
		100% {
			scale: 1;
			opacity: 0.6;
			box-shadow: 0 0 0 0 rgb(156 192 255 / 0);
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
