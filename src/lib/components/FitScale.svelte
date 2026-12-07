<script lang="ts">
	import Vehicle from './Vehicle.svelte';
	import { ru, vehicles } from '#lib/vehicles.ts';
	import type { VehicleId } from '#lib/content/types.ts';

	/** vehicle: машина, которую выбрал подбор. Шкала горит до её класса, даже если груз лёгкий, но крупный. */
	let { mass, vehicle }: { mass: number; vehicle?: VehicleId } = $props();

	/*
	  Шкала массы для подбора машины: дорожка огней, вдоль неё стоят машины по классам.
	  Классы занимают равные доли дорожки, внутри класса шкала линейная: так 1,5 и 5 тонн
	  не слипаются у левого края. Пределы те же, что в fit.ts: газель 1,5 т, 5-тонник 5 т,
	  еврофура 20 т, дальше трал. Машины нарисованы в одном масштабе и стоят у своего предела.
	*/
	const classes = [
		{ id: 'gazel', label: 'до 1,5 т', from: 0, to: 1.5 },
		{ id: 'five', label: 'до 5 т', from: 1.5, to: 5 },
		{ id: 'euro', label: 'до 20 т', from: 5, to: 20 },
		{ id: 'tral', label: 'трал', from: 20, to: 40 }
	] as const;

	// ширина рисунка Vehicle в режиме fit и высота до земли, в единицах его viewBox
	const drawW = (id: keyof typeof vehicles) => (vehicles[id].total + 0.6) * 36 + 32;
	const DRAW_H = 16 + 4.15 * 36;
	const widest = drawW('tral');

	const step = 100 / classes.length;
	const byMass = $derived(mass <= 1.5 ? 0 : mass <= 5 ? 1 : mass <= 20 ? 2 : 3);
	const picked = $derived(classes.findIndex((c) => c.id === vehicle));
	// крупный груз поднимает класс выше массы; сборный рейс идёт по массе
	const index = $derived(Math.max(byMass, picked));
	const x = $derived.by(() => {
		const c = classes[index];
		// масса меньше класса машины: огонёк встаёт в начале её отрезка, а не на границе
		const t = index > byMass ? 0.12 : Math.min(1, Math.max(0, (mass - c.from) / (c.to - c.from)));
		return index * step + t * step;
	});
	// у краёв бирка с массой сдвигается внутрь, чтобы не вылезать за шкалу
	const shift = $derived(x < 8 ? -14 : x > 92 ? -86 : -50);
</script>

<figure class="scale" style:--x="{x}%" role="img" aria-label="Масса {ru(mass)} т, машина: {classes[index].label}">
	<ol class="lane" aria-hidden="true">
		{#each classes as c, i (c.id)}
			<li class:on={i === index}>
				<span class="label">{c.label}</span>
				<span
					class="truck"
					style:width="{(drawW(c.id) / widest) * 94}%"
					style:aspect-ratio="{drawW(c.id)} / {DRAW_H}"
				>
					<Vehicle id={c.id} fit />
				</span>
			</li>
		{/each}
	</ol>

	<div class="track" aria-hidden="true">
		<span class="road"></span>
		<span class="road lit"></span>
		{#each classes as c, i (c.id)}
			{#if i > 0}<span class="tick" style:left="{i * step}%"></span>{/if}
		{/each}
		<span class="pointer">
			<span class="glow"></span>
			<span class="value display nums" style:translate="{shift}% 0">{ru(mass)} т</span>
		</span>
	</div>
</figure>

<style>
	.scale {
		--dots: radial-gradient(circle, currentColor 2.2px, transparent 2.8px) 0 50% / 14px 14px repeat-x;
		width: 100%;
		min-width: 0;
		margin: 0;
		padding-bottom: 2.75rem;
	}

	.lane {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		align-items: end;
	}

	.lane li {
		display: grid;
		gap: 0.75rem;
		align-content: end;
		justify-items: end;
		padding-inline: 0.5rem 0.375rem;
		min-width: 0;
		color: var(--color-edge);
		transition: color 200ms var(--ease-out);
	}

	.lane li.on {
		color: var(--color-ink);
	}

	.label {
		justify-self: start;
		font-size: 0.875rem;
		color: var(--color-muted);
		white-space: nowrap;
	}

	.lane li.on .label {
		color: var(--color-ink);
		font-weight: 600;
	}

	/* рисунок обрезан по земле: размерные линии Vehicle здесь не нужны, землёй служит дорожка */
	.truck {
		display: block;
		overflow: hidden;
		--vehicle-fill: var(--color-paper);
	}

	.truck :global(.ground) {
		display: none;
	}

	.track {
		position: relative;
		height: 14px;
		margin-top: 0.25rem;
	}

	.road {
		position: absolute;
		inset: 0;
		background: var(--dots);
		color: var(--color-line);
	}

	/* загоревшиеся огни: та же дорожка, открытая до отметки массы */
	.road.lit {
		color: var(--color-road);
		clip-path: inset(0 calc(100% - var(--x)) 0 0);
		transition: clip-path 450ms var(--ease-out);
	}

	.tick {
		position: absolute;
		top: -0.375rem;
		bottom: -0.375rem;
		width: 1px;
		background: var(--color-edge);
	}

	/* точка отсчёта стрелки нулевой ширины: сдвиг через left не раздувает страницу вбок */
	.pointer {
		position: absolute;
		top: 0;
		left: var(--x);
		width: 0;
		pointer-events: none;
		transition: left 450ms var(--ease-out);
	}

	.glow {
		position: absolute;
		left: 0;
		top: 0;
		width: 14px;
		height: 14px;
		translate: -50% 0;
		border-radius: 50%;
		background: var(--color-road);
		box-shadow:
			0 0 0 4px color-mix(in oklab, var(--color-road) 22%, transparent),
			0 0 18px 4px color-mix(in oklab, var(--color-road) 45%, transparent);
	}

	/* бирка с массой под огоньком */
	.value {
		position: absolute;
		left: 0;
		top: calc(14px + 0.75rem);
		padding: 0.3rem 0.7rem 0.25rem;
		border-radius: 999px;
		background: var(--color-ink);
		color: #fff;
		font-size: 1.125rem;
		line-height: 1;
		white-space: nowrap;
		transition: translate 450ms var(--ease-out);
	}

	@media (prefers-reduced-motion: reduce) {
		.road.lit,
		.pointer,
		.value {
			transition: none;
		}
	}
</style>
