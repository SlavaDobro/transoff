<script lang="ts">
	import { url } from '#lib/url.ts';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import Vehicle from './Vehicle.svelte';
	import FitScale from './FitScale.svelte';
	import type { Snippet } from 'svelte';
	import { pickVehicle } from '#lib/fit.ts';
	import { ru } from '#lib/vehicles.ts';
	import { draft } from '#lib/lead.svelte.ts';
	import { page } from '$app/state';
	import type { Nav } from '#lib/content/site.ts';

	/** Заголовок раздела: встаёт в одну строку со шкалой массы. */
	let { head }: { head?: Snippet } = $props();

	const presets = [
		{ label: '4 паллеты', mass: 1.2, l: 2.4, w: 1.6, h: 1.5 },
		{ label: 'Станок', mass: 4.5, l: 3.2, w: 2, h: 2.1 },
		{ label: '33 паллеты', mass: 19, l: 13.2, w: 2.4, h: 2.2 },
		{ label: 'Экскаватор', mass: 22, l: 9.5, w: 2.9, h: 3.1 }
	];

	let mass = $state(4.5);
	let l = $state(3.2);
	let w = $state(2);
	let h = $state(2.1);
	let shared = $state(false);

	/** Последние нормальные значения: пока поле стёрто или число не дописано, подбор не прыгает. */
	const last = { mass: 4.5, l: 3.2, w: 2, h: 2.1 };
	const num = (key: keyof typeof last, v: number, min: number, max: number) => {
		if (typeof v === 'number' && Number.isFinite(v) && v > 0) last[key] = v;
		return Math.min(max, Math.max(min, last[key]));
	};

	const input = $derived({
		mass: num('mass', mass, 0.1, 200),
		l: num('l', l, 0.2, 30),
		w: num('w', w, 0.2, 8),
		h: num('h', h, 0.2, 7),
		shared
	});
	const result = $derived(pickVehicle(input));
	const sign = $derived(
		(page.data.nav as Nav).divisions.find((d) => d.id === result.division)?.sign ?? ''
	);

	const reduced =
		typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const drawn = Tween.of(() => ({ l: input.l, h: input.h }), {
		duration: reduced ? 0 : 350,
		easing: cubicOut
	});

	let narrow = $state(false);
	$effect(() => {
		const mq = window.matchMedia('(max-width: 47.99rem)');
		const update = () => (narrow = mq.matches);
		update();
		mq.addEventListener('change', update);
		return () => mq.removeEventListener('change', update);
	});

	/*
	  На телефоне рисунок машины стоит под полями, и, пока вводишь размеры, его не видно.
	  Поэтому внизу экрана в это время висит плашка с силуэтом и итогом: она встаёт на место пульта
	  и уходит, как только сам рисунок показался на экране.
	*/
	let form = $state<HTMLElement>();
	let drawingEl = $state<HTMLElement>();
	let formSeen = $state(false);
	let drawingSeen = $state(false);
	let stacked = $state(false);
	const peek = $derived(stacked && formSeen && !drawingSeen);

	$effect(() => {
		if (!form || !drawingEl) return;
		const mq = window.matchMedia('(max-width: 63.99rem)');
		const update = () => (stacked = mq.matches);
		update();
		mq.addEventListener('change', update);
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.target === form) formSeen = e.isIntersecting;
					// край рисунка из-под полей не в счёт: нужна хотя бы половина
					else drawingSeen = e.intersectionRatio >= 0.5;
				}
			},
			{ rootMargin: '0px 0px -12% 0px', threshold: [0, 0.5, 1] }
		);
		io.observe(form);
		io.observe(drawingEl);
		return () => {
			io.disconnect();
			mq.removeEventListener('change', update);
		};
	});

	function applyPreset(p: (typeof presets)[number]) {
		mass = p.mass;
		l = p.l;
		w = p.w;
		h = p.h;
	}

	const activePreset = $derived(
		presets.find((p) => p.mass === mass && p.l === l && p.w === w && p.h === h)?.label
	);

	function toForm() {
		draft.division = result.division;
		draft.mass = ru(input.mass);
		draft.dims = `${ru(input.l)} × ${ru(input.w)} × ${ru(input.h)}`;
	}
</script>

{#if head}
	<div class="top">
		{@render head()}
		<FitScale mass={input.mass} vehicle={result.vehicle} />
	</div>
{/if}

<div class="fit">
	<form class="inputs" bind:this={form} data-dock-hide onsubmit={(e) => e.preventDefault()}>
		<div class="presets" role="group" aria-label="Примеры грузов">
			{#each presets as p (p.label)}
				<button
					type="button"
					class="chip"
					aria-pressed={activePreset === p.label}
					onclick={() => applyPreset(p)}
				>
					{p.label}
				</button>
			{/each}
		</div>

		<div class="numbers">
			<label for="fit-mass">
				<span>Масса, т</span>
				<input id="fit-mass" class="field nums" type="number" inputmode="decimal" step="0.1" min="0.1" max="200" bind:value={mass} />
			</label>
			<label for="fit-l">
				<span>Длина, м</span>
				<input id="fit-l" class="field nums" type="number" inputmode="decimal" step="0.1" min="0.2" max="30" bind:value={l} />
			</label>
			<label for="fit-w">
				<span>Ширина, м</span>
				<input id="fit-w" class="field nums" type="number" inputmode="decimal" step="0.05" min="0.2" max="8" bind:value={w} />
			</label>
			<label for="fit-h">
				<span>Высота, м</span>
				<input id="fit-h" class="field nums" type="number" inputmode="decimal" step="0.05" min="0.2" max="7" bind:value={h} />
			</label>
		</div>

		<label class="check">
			<input type="checkbox" bind:checked={shared} />
			<span>Отдельная машина не нужна, груз может ехать сборным рейсом</span>
		</label>
	</form>

	<a class="peek on-dark" class:shown={peek} class:over={result.over} href="#fit-result" inert={!peek}>
		<span class="peek-rig" aria-hidden="true">
			<Vehicle id={result.vehicle} cargo={drawn.current} over={result.over} fit />
		</span>
		<span class="peek-text">
			<span class="peek-label">Подбор машины</span>
			<span class="peek-title">{result.title}</span>
		</span>
		<svg class="peek-go" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v11M5 10l5 5 5-5" /></svg>
	</a>

	<div class="result" class:over={result.over} id="fit-result">
		<div class="drawing" bind:this={drawingEl}>
			<Vehicle
				id={result.vehicle}
				cargo={drawn.current}
				gauge={result.division === 'negabarit'}
				over={result.over}
				fit={narrow}
			/>
		</div>

		<div class="verdict">
			<div class="verdict-head" aria-live="polite" aria-atomic="true">
				<span class="sign sign-on-light sign-{result.division}">{sign}</span>
				<h3 class="display h-block">{result.title}</h3>
			</div>
			<p>{result.text}</p>

			{#if result.reasons.length}
				<ul class="reasons">
					{#each result.reasons as reason (reason)}
						<li>{reason}</li>
					{/each}
				</ul>
			{/if}

			<dl class="limits">
				{#each result.limits as limit (limit.key)}
					{@const ratio = Math.min(limit.value / limit.max, 1.25)}
					<div class="limit" class:exceeded={limit.value > limit.max}>
						<dt>{limit.label}</dt>
						<dd>
							<span class="bar"><span style:scale="{Math.min(ratio / 1.25, 1)} 1"></span></span>
							<span class="nums">{ru(limit.value)} из {ru(limit.max)} {limit.unit}</span>
						</dd>
					</div>
				{/each}
			</dl>

			<div class="actions">
				<a class="btn btn-primary" href="#raschet" onclick={toForm}>Рассчитать с этими параметрами</a>
				<a class="link" href={url(result.href)}>{result.link}</a>
			</div>
		</div>
	</div>
</div>

<style>
	.top {
		display: grid;
		gap: 1.75rem;
		margin-bottom: clamp(1.75rem, 1rem + 2vw, 2.75rem);
	}

	.top > :global(header) {
		margin-bottom: 0;
	}

	.fit {
		display: grid;
		gap: 2rem;
	}

	.inputs {
		display: grid;
		gap: 1.25rem;
		align-content: start;
	}

	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.chip {
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-edge);
		border-radius: 999px;
		background: #fff;
		font-size: 0.9375rem;
		font-weight: 550;
		transition:
			background-color 150ms var(--ease-out),
			border-color 150ms var(--ease-out),
			color 150ms var(--ease-out),
			scale 150ms var(--ease-out);
	}

	.chip:active {
		scale: 0.96;
	}

	.chip[aria-pressed='true'] {
		background: var(--color-ink);
		border-color: var(--color-ink);
		color: #fff;
	}

	@media (hover: hover) {
		.chip[aria-pressed='false']:hover {
			border-color: var(--color-ink);
		}
	}

	.numbers {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.875rem;
	}

	.numbers label span {
		display: block;
		margin-bottom: 0.375rem;
		font-size: 0.875rem;
		font-weight: 550;
		color: var(--color-muted);
	}

	.numbers input {
		font-size: 1.25rem;
		font-weight: 500;
	}

	.check {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
		font-size: 0.9375rem;
		line-height: 1.4;
		cursor: pointer;
	}

	.check input {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin-top: 0.05rem;
		accent-color: var(--color-road);
	}

	.result {
		display: grid;
		gap: 1.5rem;
		padding: clamp(1.25rem, 3vw, 2.25rem);
		border-radius: 0.75rem;
		background: #fff;
		min-width: 0;
	}

	.drawing {
		color: var(--color-ink);
		padding-top: 0.5rem;
	}

	.verdict {
		display: grid;
		gap: 1rem;
		justify-items: start;
	}

	.verdict-head {
		display: grid;
		gap: 0.75rem;
		justify-items: start;
	}

	.verdict > p {
		max-width: 38rem;
	}

	.reasons {
		display: grid;
		gap: 0.375rem;
		font-size: 0.9375rem;
	}

	.reasons li {
		position: relative;
		padding-left: 1.25rem;
	}

	.reasons li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.5em;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 1px;
		background: var(--color-beacon);
		rotate: 45deg;
	}

	.limits {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 0.75rem 2rem;
		width: 100%;
		padding-top: 0.5rem;
		border-top: 1px solid var(--color-line);
	}

	.limit {
		display: grid;
		grid-template-columns: 4.25rem minmax(0, 1fr);
		align-items: center;
		font-size: 0.875rem;
	}

	.limit dt {
		color: var(--color-muted);
	}

	.limit dd {
		display: grid;
		gap: 0.25rem;
	}

	.bar {
		display: block;
		height: 4px;
		border-radius: 2px;
		background: var(--color-fog);
		overflow: hidden;
		/* отметка предела стоит на 80% длины шкалы */
		background-image: linear-gradient(var(--color-ink), var(--color-ink));
		background-size: 2px 100%;
		background-position: 80% 0;
		background-repeat: no-repeat;
	}

	.bar span {
		display: block;
		height: 100%;
		background: var(--color-road);
		transform-origin: 0 50%;
		transition: scale 350ms var(--ease-out);
	}

	.limit.exceeded .bar span {
		background: var(--color-ink);
	}

	@media (prefers-reduced-motion: reduce) {
		.bar span {
			transition: none;
		}
	}

	.limit.exceeded .nums {
		font-weight: 550;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.875rem 1.5rem;
		margin-top: 0.25rem;
	}

	/* плашка подбора: та же форма и то же место, что у пульта внизу экрана */
	.peek {
		position: fixed;
		z-index: 30;
		left: 0.75rem;
		right: 0.75rem;
		/* выше уведомления о cookie, пока оно открыто */
		bottom: calc(0.75rem + env(safe-area-inset-bottom) + var(--cookie-h, 0px));
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 4rem;
		padding: 0.5rem 0.5rem 0.5rem 1rem;
		border-radius: 1.25rem;
		background: color-mix(in srgb, var(--color-night) 88%, transparent);
		backdrop-filter: blur(14px) saturate(1.4);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.12),
			0 1.25rem 2.5rem -0.75rem rgb(3 8 30 / 0.55);
		color: #fff;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 150ms var(--ease-out),
			translate 150ms var(--ease-out),
			visibility 0s 150ms;
	}

	.peek.shown {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 250ms var(--ease-out),
			translate 250ms var(--ease-out),
			bottom var(--drop, 0s) var(--ease-out),
			visibility 0s;
	}

	@media (prefers-reduced-motion: no-preference) {
		.peek {
			--drop: 250ms;
			translate: 0 0.75rem;
		}

		.peek.shown {
			translate: 0 0;
		}
	}

	/* силуэт машины с грузом в том же масштабе, что и большой рисунок */
	.peek-rig {
		flex: none;
		width: 5.5rem;
		color: #fff;
		--vehicle-fill: var(--color-night);
	}

	.peek-rig :global(text),
	.peek-rig :global(.dim) {
		display: none;
	}

	.peek-text {
		display: grid;
		flex: 1;
		min-width: 0;
		line-height: 1.25;
	}

	.peek-label {
		font-size: 0.75rem;
		color: var(--color-haze);
	}

	.peek-title {
		font-weight: 500;
		font-size: 0.9375rem;
		text-wrap: balance;
	}

	.peek-go {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0.75rem;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.1);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	@media (min-width: 64rem) {
		.peek {
			display: none;
		}
	}

	.top > :global(figure) {
		max-width: 44rem;
	}

	/* шкала встаёт справа от заголовка, когда обоим хватает места */
	@media (min-width: 80rem) {
		.top {
			grid-template-columns: minmax(0, 1fr) minmax(0, 44rem);
			align-items: end;
			column-gap: 4rem;
		}
	}

	@media (min-width: 64rem) {
		.fit {
			grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
			gap: 3rem;
			align-items: start;
		}

		.inputs {
			position: sticky;
			top: 6.5rem;
		}
	}
</style>
