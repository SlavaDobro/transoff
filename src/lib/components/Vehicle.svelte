<script lang="ts">
	import { vehicles, ru } from '#lib/vehicles.ts';
	import type { VehicleId } from '#lib/content/types.ts';

	type Props = {
		id: VehicleId;
		/** Груз в метрах. Рисуется в масштабе. */
		cargo?: { l: number; h: number };
		/** Показать рамку допустимого габарита автопоезда: 20 × 4 м. */
		gauge?: boolean;
		/** Груз выходит за габарит. */
		over?: boolean;
		/** Подогнать ширину рисунка под эту машину, а не под общий масштаб. */
		fit?: boolean;
		/** Подпись под размерной линией кузова. Без неё линия кузова не рисуется. */
		bodyLabel?: string;
	};

	let { id, cargo, gauge = false, over = false, fit = false, bodyLabel }: Props = $props();

	const S = 36; // единиц viewBox на метр
	const PAD = 16;
	const DIM = 46; // место под размерные линии снизу

	const v = $derived(vehicles[id]);
	const spanM = $derived(
		fit ? Math.max(v.total, cargo ? v.cargo.x + cargo.l : 0) + 0.6 : 20.6
	);
	const topM = $derived(
		Math.max(gauge ? 4.35 : 0, cargo ? v.cargo.floor + cargo.h + 0.3 : 0, 4.15)
	);
	const vbW = $derived(spanM * S + PAD * 2);
	const vbH = $derived(topM * S + DIM + PAD);

	let width = $state(0);
	/** Сколько единиц viewBox в одном экранном пикселе: нужно, чтобы подписи не мельчали. */
	const k = $derived(width > 0 ? vbW / width : 1);

	const X = (m: number) => PAD + m * S;
	const Y = (m: number) => PAD + (topM - m) * S;
	const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');

	const groundY = $derived(Y(0));
	const dimY = $derived(groundY + 24 * Math.min(k, 1.6));
</script>

<div class="vehicle" class:over bind:clientWidth={width}>
	<svg viewBox="0 0 {vbW} {vbH}" role="img" aria-label="{v.name}, схема сбоку" style:--k={k}>
		{#if gauge}
			<rect class="gauge" x={X(0)} y={Y(4)} width={20 * S} height={4 * S} />
			<g transform="translate({X(20)} {Y(4)}) scale({k})">
				<text class="gauge-label" text-anchor="end" y="-7">Габарит автопоезда: 20 × 4 м</text>
			</g>
		{/if}

		<line class="ground" x1="0" x2={vbW} y1={groundY} y2={groundY} />

		{#if cargo}
			<rect
				class="cargo"
				x={X(v.cargo.x)}
				y={Y(v.cargo.floor + cargo.h)}
				width={cargo.l * S}
				height={cargo.h * S}
				rx="2"
			/>
		{/if}

		{#if v.body}
			<rect class="body" x={X(v.body.x)} y={Y(v.body.floor + v.body.h)} width={v.body.l * S} height={v.body.h * S} rx="3" />
			{#if id === 'sbor'}
				<!-- чужие грузы в сборном рейсе -->
				{#each [[5.2, 1.6, 1.9], [7.0, 2.3, 1.5], [9.5, 1.2, 2.2], [10.9, 2.6, 1.7], [13.7, 2.7, 2.0]] as [x, l, h] (x)}
					<rect class="other" x={X(x)} y={Y(v.body.floor + h)} width={l * S} height={h * S} rx="2" />
				{/each}
			{/if}
		{/if}

		{#if v.deck}
			<polyline class="deck" points={poly(v.deck)} />
			<polyline class="deck-low" points={poly(v.deck.map(([x, y]) => [x, y - 0.25]))} />
		{/if}

		<rect
			class="chassis"
			x={X(v.chassis[0])}
			y={Y(v.chassis[3])}
			width={(v.chassis[1] - v.chassis[0]) * S}
			height={(v.chassis[3] - v.chassis[2]) * S}
		/>
		<polygon class="cab" points={poly(v.cab)} />
		<polygon class="glass" points={poly(v.window)} />

		{#each v.wheels as w (w.x)}
			<circle class="tyre" cx={X(w.x)} cy={Y(w.r)} r={w.r * S} />
			<circle class="hub" cx={X(w.x)} cy={Y(w.r)} r={w.r * S * 0.42} />
		{/each}

		{#if cargo}
			{@const x1 = X(v.cargo.x)}
			{@const x2 = X(v.cargo.x + cargo.l)}
			{@const yTop = Y(v.cargo.floor + cargo.h)}
			{@const yBot = Y(v.cargo.floor)}
			<g class="dim">
				<line x1={x1} x2={x1} y1={groundY + 6} y2={dimY + 5} />
				<line x1={x2} x2={x2} y1={groundY + 6} y2={dimY + 5} />
				<line x1={x1} x2={x2} y1={dimY} y2={dimY} />
				<g transform="translate({(x1 + x2) / 2} {dimY}) scale({k})">
					<text text-anchor="middle" y="16">{ru(cargo.l)} м</text>
				</g>
				<line x1={x2 + 8} x2={x2 + 26} y1={yTop} y2={yTop} />
				<line x1={x2 + 8} x2={x2 + 26} y1={yBot} y2={yBot} />
				<line x1={x2 + 20} x2={x2 + 20} y1={yTop} y2={yBot} />
				<g transform="translate({x2 + 20} {(yTop + yBot) / 2}) scale({k})">
					<text x="8" y="4">{ru(cargo.h)} м</text>
				</g>
			</g>
		{:else if bodyLabel && (v.body || v.deck)}
			{@const x1 = X(v.body ? v.body.x : v.deck![2][0])}
			{@const x2 = X(v.body ? v.body.x + v.body.l : v.deck![3][0])}
			<g class="dim">
				<line x1={x1} x2={x1} y1={groundY + 6} y2={dimY + 5} />
				<line x1={x2} x2={x2} y1={groundY + 6} y2={dimY + 5} />
				<line x1={x1} x2={x2} y1={dimY} y2={dimY} />
				<g transform="translate({(x1 + x2) / 2} {dimY}) scale({k})">
					<text text-anchor="middle" y="16">{bodyLabel}</text>
				</g>
			</g>
		{/if}
	</svg>
</div>

<style>
	.vehicle {
		--stroke: currentColor;
		--cargo: var(--color-road);
		width: 100%;
	}

	.vehicle.over {
		--cargo: var(--color-beacon);
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	svg * {
		vector-effect: non-scaling-stroke;
	}

	.cab,
	.body,
	.chassis,
	.tyre,
	.hub,
	.deck,
	.deck-low,
	.glass {
		fill: none;
		stroke: var(--stroke);
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.cab,
	.tyre {
		fill: var(--vehicle-fill, #fff);
	}

	.body {
		fill: color-mix(in srgb, var(--stroke) 5%, transparent);
	}

	.glass {
		stroke-width: 1;
		fill: color-mix(in srgb, var(--stroke) 12%, transparent);
	}

	.hub,
	.deck-low {
		stroke-width: 1;
	}

	.ground {
		stroke: var(--stroke);
		stroke-opacity: 0.35;
		stroke-width: 1;
	}

	.cargo {
		fill: var(--cargo);
		transition: fill 200ms var(--ease-out);
	}

	.other {
		fill: color-mix(in srgb, var(--stroke) 14%, transparent);
		stroke: var(--stroke);
		stroke-opacity: 0.4;
		stroke-width: 1;
	}

	.gauge {
		fill: none;
		stroke: var(--stroke);
		stroke-opacity: 0.55;
		stroke-width: 1;
		stroke-dasharray: 5 5;
	}

	.dim line {
		stroke: var(--stroke);
		stroke-opacity: 0.7;
		stroke-width: 1;
	}

	text {
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 600;
		fill: var(--stroke);
		font-variant-numeric: tabular-nums;
	}

	.gauge-label {
		font-weight: 500;
		font-size: 12px;
		opacity: 0.75;
	}
</style>
