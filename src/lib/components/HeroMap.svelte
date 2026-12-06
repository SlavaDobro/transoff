<script lang="ts">
	import { onMount } from 'svelte';
	import map from '#lib/map/russia.json';
	import { cityById, mezhgorodRoutes, negabaritRoutes, labels, labelSide, routePath } from '#lib/map/routes.ts';
	import type { DivisionId } from '#lib/content/types.ts';

	/*
	  Карта России из светящихся точек.
	  Точки внутри контура страны рисуются один раз в отдельный холст, маршруты подсвечивают
	  точки рядом с собой, по маршрутам едут «кометы» — машины. В режиме «Город» камера
	  приближается к Москве: кольца и вылетные трассы тоже собраны из точек.
	*/

	type Props = {
		mode: DivisionId;
		paused?: boolean;
		/** Элемент, в который вписывается карта. Холст при этом занимает весь первый экран. */
		area?: HTMLElement;
	};
	let { mode, paused = false, area }: Props = $props();

	let canvas = $state<HTMLCanvasElement>();

	const W0 = map.width;
	const H0 = map.height;
	const C0 = { x: W0 / 2, y: H0 / 2 };
	const city = map.city;
	const routes = { mezhgorod: mezhgorodRoutes, negabarit: negabaritRoutes } as const;
	type RouteMode = keyof typeof routes;

	// эти значения живут вне реактивности: их читает цикл отрисовки
	let current: DivisionId = 'mezhgorod';
	let stopped = false;
	let onMode: ((m: DivisionId) => void) | undefined;
	let kick: (() => void) | undefined;

	$effect(() => {
		const next = mode;
		onMode?.(next);
	});

	$effect(() => {
		stopped = paused;
		kick?.();
	});

	onMount(() => {
		if (!canvas || !area) return;
		const cv = canvas;
		const box = area;
		const ctx = cv.getContext('2d')!;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		const land = new Path2D(map.outline);
		const mk = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

		let W = 0;
		let H = 0;
		let dpr = 1;
		let s = 1;
		let rc = { x: 0, y: 0 };
		let wide = true;
		let dots: HTMLCanvasElement;
		let allBright: HTMLCanvasElement;
		const bright: Partial<Record<RouteMode, HTMLCanvasElement>> = {};
		const brightAlpha: Record<RouteMode, number> = { mezhgorod: 1, negabarit: 0 };
		const cam = { x: C0.x, y: C0.y, z: 1 };
		let camAnim: { from: typeof cam; to: typeof cam; t0: number; d: number } | null = null;
		const toScreen = (x: number, y: number): [number, number] => [rc.x + (x - C0.x) * s, rc.y + (y - C0.y) * s];

		function layout() {
			const r = cv.getBoundingClientRect();
			const b = box.getBoundingClientRect();
			if (!r.width || !b.width) return false;
			W = r.width;
			H = r.height;
			wide = W >= 1024;
			dpr = Math.min(devicePixelRatio || 1, wide ? 2 : 1.75);
			cv.width = Math.round(W * dpr);
			cv.height = Math.round(H * dpr);
			s = Math.min(b.width / W0, b.height / H0);
			rc = { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
			buildDots();
			if (current === 'gorod') cam.z = cityZoom();
			return true;
		}

		function buildDots() {
			const w = cv.width;
			const h = cv.height;
			dots = mk(w, h);
			allBright = mk(w, h);
			const d = dots.getContext('2d')!;
			const b = allBright.getContext('2d')!;
			const probe = mk(1, 1).getContext('2d')!;
			const gap = wide ? 7 : 5.5;
			const r = (wide ? 1.35 : 1.1) * dpr;
			const [x0, y0] = toScreen(0, 0);
			const [x1, y1] = toScreen(W0, H0);
			d.fillStyle = 'rgba(120,160,255,.78)';
			b.fillStyle = '#e6eeff';
			for (let y = y0 + gap / 2; y < y1; y += gap) {
				for (let x = x0 + gap / 2; x < x1; x += gap) {
					if (!probe.isPointInPath(land, (x - rc.x) / s + C0.x, (y - rc.y) / s + C0.y)) continue;
					d.beginPath();
					d.arc(x * dpr, y * dpr, r, 0, 6.2832);
					d.fill();
					b.beginPath();
					b.arc(x * dpr, y * dpr, r * 1.35, 0, 6.2832);
					b.fill();
				}
			}
			// подсвеченные точки: яркий слой, оставленный только вдоль маршрутов
			for (const m of Object.keys(routes) as RouteMode[]) {
				const c = mk(w, h);
				const g = c.getContext('2d')!;
				g.drawImage(allBright, 0, 0);
				g.globalCompositeOperation = 'destination-in';
				g.setTransform(s * dpr, 0, 0, s * dpr, (rc.x - C0.x * s) * dpr, (rc.y - C0.y * s) * dpr);
				g.lineWidth = 16 / s;
				g.lineCap = 'round';
				g.lineJoin = 'round';
				for (const route of routes[m]) g.stroke(new Path2D(routePath(route.stops)));
				bright[m] = c;
			}
		}

		// маршрут как набор точек через равный шаг: по ним едут кометы
		const probePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		const sampleCache = new Map<string, [number, number][]>();
		function samples(stops: string[]) {
			const key = stops.join();
			let pts = sampleCache.get(key);
			if (pts) return pts;
			probePath.setAttribute('d', routePath(stops));
			const len = probePath.getTotalLength();
			pts = [];
			for (let l = 0; l <= len; l += 3) {
				const p = probePath.getPointAtLength(l);
				pts.push([p.x, p.y]);
			}
			sampleCache.set(key, pts);
			return pts;
		}

		type Comet = { pts: [number, number][]; i: number; speed: number };
		let comets: Comet[] = [];
		function spawn(m: DivisionId) {
			comets = [];
			if (m === 'gorod') return;
			routes[m].forEach((route, n) => {
				const pts = samples(route.stops);
				const count = pts.length > 320 ? 3 : pts.length > 120 ? 2 : 1;
				// по реке и железной дороге груз идёт медленнее
				const speed = (route.kind === 'multi' ? 0.55 : 1) * (0.9 + (n % 3) * 0.2);
				for (let k = 0; k < count; k++) comets.push({ pts, i: ((k / count + n * 0.13) % 1) * pts.length, speed });
			});
		}

		const pointer = { x: 0, y: 0, on: false };
		const host = cv.parentElement!;
		const onMove = (e: PointerEvent) => {
			const r = cv.getBoundingClientRect();
			pointer.x = e.clientX - r.left;
			pointer.y = e.clientY - r.top;
			pointer.on = e.pointerType === 'mouse';
			wake();
		};
		const onLeave = () => (pointer.on = false);
		host.addEventListener('pointermove', onMove);
		host.addEventListener('pointerleave', onLeave);
		const lens = mk(1, 1);
		const lctx = lens.getContext('2d')!;

		function glow(x: number, y: number, r: number) {
			const g = ctx.createRadialGradient(x, y, 0, x, y, r);
			g.addColorStop(0, '#fff');
			g.addColorStop(0.25, 'rgba(190,215,255,.7)');
			g.addColorStop(1, 'rgba(120,170,255,0)');
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, 6.2832);
			ctx.fill();
		}

		function drawLabels(alpha: number) {
			if (current === 'gorod' || alpha <= 0.01) return;
			const list = wide ? labels[current] : ['moscow', current === 'mezhgorod' ? 'vladivostok' : 'yakutsk'];
			ctx.globalAlpha = alpha * 0.85;
			ctx.font = `400 ${(wide ? 12.5 : 11) * dpr}px 'Jost Variable', sans-serif`;
			ctx.fillStyle = '#d4def7';
			ctx.textBaseline = 'middle';
			for (const id of list) {
				const c = cityById[id];
				if (!c) continue;
				const [x, y] = toScreen(c.x, c.y);
				const side = !wide && id === 'vladivostok' ? 'l' : (labelSide[id] ?? 'r');
				ctx.textAlign = side === 'l' ? 'right' : side === 'r' ? 'left' : 'center';
				const dx = side === 'l' ? -8 : side === 'r' ? 8 : 0;
				const dy = side === 't' ? -11 : side === 'b' ? 12 : 0;
				ctx.fillText(c.name, (x + dx) * dpr, (y + dy) * dpr);
			}
			ctx.globalAlpha = 1;
		}

		function drawCity(alpha: number, tx: number, ty: number, z: number, t: number) {
			const P = (x: number, y: number): [number, number] => [
				tx + ((x - C0.x) * s + rc.x) * z,
				ty + ((y - C0.y) * s + rc.y) * z
			];
			const [cx, cy] = P(city.x, city.y);
			const k = s * z;
			ctx.globalAlpha = alpha;
			ctx.fillStyle = '#9fc0ff';
			city.rings.forEach((ring, i) => {
				const R = ring.r * k;
				const n = Math.max(12, Math.floor((6.2832 * R) / 7));
				for (let j = 0; j < n; j++) {
					const a = (j / n) * 6.2832;
					ctx.beginPath();
					ctx.arc((cx + Math.cos(a) * R) * dpr, (cy + Math.sin(a) * R) * dpr, (i === 2 ? 1.7 : 1.3) * dpr, 0, 6.2832);
					ctx.fill();
				}
			});
			ctx.font = `500 ${12 * dpr}px 'Jost Variable', sans-serif`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'alphabetic';
			for (const h of city.highways) {
				const [x1, y1] = P(h.x1, h.y1);
				const [x2, y2] = P(h.x2, h.y2);
				const n = Math.max(1, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 7));
				ctx.fillStyle = '#9fc0ff';
				for (let j = 0; j <= n; j++) {
					ctx.beginPath();
					ctx.arc((x1 + ((x2 - x1) * j) / n) * dpr, (y1 + ((y2 - y1) * j) / n) * dpr, 1.1 * dpr, 0, 6.2832);
					ctx.fill();
				}
				// на телефоне подписи трасс налезают на города: оставляем только города
				if (!wide) continue;
				const [lx, ly] = P(h.lx, h.ly);
				ctx.fillStyle = '#eef3ff';
				ctx.fillText(h.name, lx * dpr, (ly - 6) * dpr);
			}
			ctx.font = `400 ${(wide ? 13 : 11.5) * dpr}px 'Jost Variable', sans-serif`;
			for (const town of city.towns) {
				const [x, y] = P(town.x, town.y);
				ctx.fillStyle = '#fff';
				ctx.beginPath();
				ctx.arc(x * dpr, y * dpr, 2.6 * dpr, 0, 6.2832);
				ctx.fill();
				ctx.fillStyle = '#d4def7';
				ctx.textAlign = town.left ? 'right' : 'left';
				ctx.fillText(town.name, (x + (town.left ? -8 : 8)) * dpr, (y + 4) * dpr);
			}
			// машины на МКАД и ЦКАД
			const cars: [number, number][] = [
				[2, 1],
				[3, -1],
				[3, 1]
			];
			cars.forEach(([i, dir], n) => {
				const R = city.rings[i].r * k;
				const a = dir * t * 0.00018 * (i === 2 ? 1.6 : 1) + n * 2.1;
				glow((cx + Math.cos(a) * R) * dpr, (cy + Math.sin(a) * R) * dpr, 10 * dpr);
			});
			ctx.globalAlpha = 1;
		}

		let raf = 0;
		let visible = true;
		let introStart = -1;
		let last = performance.now();
		let clock = 0;

		function frame(now: number) {
			raf = 0;
			const dt = Math.min(50, now - last);
			last = now;
			const still = reduce.matches;
			if (!still && !stopped) clock += dt;
			if (introStart < 0) introStart = now;
			const intro = still ? 1 : Math.min(1, (now - introStart) / 2200);

			if (camAnim) {
				const t = Math.min(1, (now - camAnim.t0) / camAnim.d);
				const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
				const { from, to } = camAnim;
				cam.z = Math.exp(Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * k);
				// центр движется вместе с масштабом, иначе точка интереса «уплывает»
				const kz = to.z === from.z ? k : (cam.z - from.z) / (to.z - from.z);
				cam.x = from.x + (to.x - from.x) * kz;
				cam.y = from.y + (to.y - from.y) * kz;
				if (t >= 1) camAnim = null;
			}

			const z = cam.z;
			const tx = rc.x * (1 - z) + (C0.x - cam.x) * s * z;
			const ty = rc.y * (1 - z) + (C0.y - cam.y) * s * z;
			const cityK = Math.min(1, Math.max(0, (z - 3) / 10));

			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, cv.width, cv.height);

			// появление: сеть огней расходится от Москвы
			ctx.save();
			if (intro < 1) {
				const [mx, my] = toScreen(cityById.moscow.x, cityById.moscow.y);
				const R = Math.hypot(W, H) * (1 - Math.pow(1 - intro, 3));
				ctx.beginPath();
				ctx.arc(mx * dpr, my * dpr, R * dpr, 0, 6.2832);
				ctx.clip();
			}
			ctx.setTransform(z, 0, 0, z, tx * dpr, ty * dpr);
			ctx.globalAlpha = 1 - cityK;
			if (cityK < 1) ctx.drawImage(dots, 0, 0);
			let fading = false;
			for (const m of Object.keys(brightAlpha) as RouteMode[]) {
				const target = m === current ? 1 : 0;
				brightAlpha[m] += (target - brightAlpha[m]) * (still ? 1 : Math.min(1, dt / 220));
				if (Math.abs(target - brightAlpha[m]) > 0.01) fading = true;
				if (brightAlpha[m] > 0.01 && cityK < 1) {
					ctx.globalAlpha = brightAlpha[m] * (1 - cityK);
					ctx.drawImage(bright[m]!, 0, 0);
				}
			}
			ctx.restore();

			// линза под курсором: точки рядом становятся ярче
			if (pointer.on && z < 1.5 && !still) {
				const R = Math.round(110 * dpr);
				lens.width = lens.height = R * 2;
				lctx.drawImage(allBright, pointer.x * dpr - R, pointer.y * dpr - R, R * 2, R * 2, 0, 0, R * 2, R * 2);
				lctx.globalCompositeOperation = 'destination-in';
				const g = lctx.createRadialGradient(R, R, 0, R, R, R);
				g.addColorStop(0, 'rgba(0,0,0,.9)');
				g.addColorStop(1, 'rgba(0,0,0,0)');
				lctx.fillStyle = g;
				lctx.fillRect(0, 0, R * 2, R * 2);
				lctx.globalCompositeOperation = 'source-over';
				ctx.drawImage(lens, pointer.x * dpr - R, pointer.y * dpr - R);
			}

			const mapK = Math.max(0, 1 - (z - 1) * 2);
			drawLabels(mapK * Math.min(1, Math.max(0, (intro - 0.7) / 0.3)));

			// кометы: машины на маршрутах; при «уменьшить движение» их нет, маршруты и так подсвечены
			if (mapK > 0 && intro > 0.6 && !still) {
				const step = stopped ? 0 : dt * 0.02;
				ctx.lineCap = 'round';
				ctx.globalAlpha = mapK;
				for (const c of comets) {
					const n = c.pts.length;
					c.i = (c.i + step * c.speed) % n;
					const head = Math.floor(c.i);
					const tail = Math.min(head, 26);
					for (let i = 0; i < tail; i++) {
						const a = c.pts[head - i];
						const b = c.pts[head - i - 1];
						const [ax, ay] = toScreen(a[0], a[1]);
						const [bx, by] = toScreen(b[0], b[1]);
						ctx.strokeStyle = `rgba(160,200,255,${(1 - i / tail) * 0.85})`;
						ctx.lineWidth = (2.4 - i * 0.07) * dpr;
						ctx.beginPath();
						ctx.moveTo(ax * dpr, ay * dpr);
						ctx.lineTo(bx * dpr, by * dpr);
						ctx.stroke();
					}
					const [hx, hy] = toScreen(c.pts[head][0], c.pts[head][1]);
					glow(hx * dpr, hy * dpr, 9 * dpr);
				}
				ctx.globalAlpha = 1;
			}

			if (cityK > 0) drawCity(cityK, tx, ty, z, clock);

			// без движения и без изменений кадр не перерисовывается
			const busy = intro < 1 || !!camAnim || fading || pointer.on || (!still && !stopped);
			if (visible && busy && !document.hidden) raf = requestAnimationFrame(frame);
		}

		function wake() {
			if (!raf && visible && W) {
				last = performance.now();
				raf = requestAnimationFrame(frame);
			}
		}
		kick = wake;

		function cityZoom() {
			return Math.min(40, (Math.min(W, 900) * (wide ? 0.25 : 0.42)) / (city.rings[3].r * s));
		}

		onMode = (m) => {
			if (m === current) return;
			current = m;
			spawn(m);
			const to = m === 'gorod' ? { x: city.x, y: city.y, z: cityZoom() } : { x: C0.x, y: C0.y, z: 1 };
			if (reduce.matches || !W) Object.assign(cam, to);
			else camAnim = { from: { ...cam }, to, t0: performance.now(), d: 1700 };
			wake();
		};

		layout();
		spawn(current);
		if (mode !== current) onMode(mode);
		wake();

		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			wake();
		});
		io.observe(cv);
		let resizeTimer = 0;
		const ro = new ResizeObserver(() => {
			clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(() => {
				if (layout()) {
					cancelAnimationFrame(raf);
					raf = 0;
					wake();
				}
			}, 120);
		});
		ro.observe(box);
		ro.observe(cv);
		reduce.addEventListener('change', wake);
		document.addEventListener('visibilitychange', wake);
		// подписи городов рисуются шрифтом сайта: перерисовать, когда он загрузится
		document.fonts?.ready.then(wake);

		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(resizeTimer);
			io.disconnect();
			ro.disconnect();
			host.removeEventListener('pointermove', onMove);
			host.removeEventListener('pointerleave', onLeave);
			reduce.removeEventListener('change', wake);
			document.removeEventListener('visibilitychange', wake);
			onMode = undefined;
			kick = undefined;
		};
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas {
		position: absolute;
		inset: 0;
		z-index: -1;
		width: 100%;
		height: 100%;
	}
</style>
