<script lang="ts">
	/*
	  Нужен ли пропуск в Москву: машина × зона адреса выгрузки.
	  Правила по mos.ru, в упрощённом виде: МКАД — ограничение для машин с разрешённой максимальной
	  массой больше 3,5 т круглосуточно; ТТК и Садовое — с 07:00 до 23:00 для грузоподъёмности больше 1 т.
	  Кольца нарисованы по настоящей форме из данных глобуса.
	*/
	import { rings } from '#lib/map/globe.json';
	import { nbsp } from '#lib/format.ts';

	type Zone = 'out' | 'mkad' | 'ttk' | 'sk';
	type Car = 'gazel' | 'five';
	type Rule = { pass: string | null; hours?: [number, number]; text: string };

	const CARS: { id: Car; label: string }[] = [
		{ id: 'gazel', label: 'До 1,5 т' },
		{ id: 'five', label: 'До 5 т' }
	];

	const ZONES: { id: Zone; label: string }[] = [
		{ id: 'out', label: 'За МКАД' },
		{ id: 'mkad', label: 'Внутри МКАД' },
		{ id: 'ttk', label: 'Внутри ТТК' },
		{ id: 'sk', label: 'Внутри Садового' }
	];

	const FREE: Rule = { pass: null, text: 'Пропуск в Москву не нужен, машину подаём в любое время.' };

	const RULES: Record<Car, Record<Zone, Rule>> = {
		gazel: {
			out: FREE,
			mkad: {
				pass: null,
				text: 'Пропуск не нужен: у машин этого класса разрешённая максимальная масса обычно не больше 3,5 т.'
			},
			ttk: {
				pass: '«ТТК» или «СК»',
				hours: [7, 23],
				text: 'С 07:00 до 23:00 нужен пропуск «ТТК» или «СК». Ночью можно без него.'
			},
			sk: {
				pass: '«СК»',
				hours: [7, 23],
				text: 'С 07:00 до 23:00 нужен пропуск «СК». Ночью можно без него.'
			}
		},
		five: {
			out: FREE,
			mkad: {
				pass: '«МКАД»',
				hours: [0, 24],
				text: 'Нужен пропуск «МКАД»: для машин тяжелее 3,5 т ограничение действует круглосуточно.'
			},
			ttk: { pass: '«ТТК» или «СК»', hours: [0, 24], text: 'Нужен пропуск «ТТК» или «СК» в любое время суток.' },
			sk: { pass: '«СК»', hours: [0, 24], text: 'Нужен пропуск «СК» в любое время суток.' }
		}
	};

	let car = $state<Car>('five');
	let zone = $state<Zone>('mkad');
	const rule = $derived(RULES[car][zone]);

	// плоская проекция вокруг Кремля, 1 единица ≈ 110 м
	const LON0 = 37.6175;
	const LAT0 = 55.752;
	const KX = Math.cos((LAT0 * Math.PI) / 180) * 1000;
	const ring = (name: string) => {
		const ll = rings.find((r) => r.name === name)!.ll;
		return ll.map(([lon, lat]) => [(lon - LON0) * KX, -(lat - LAT0) * 1000] as const);
	};
	const d = (pts: readonly (readonly [number, number])[]) =>
		'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';

	const mkad = ring('МКАД');
	const xs = mkad.map((p) => p[0]);
	const ys = mkad.map((p) => p[1]);
	const PAD = 34;
	const box = {
		x: Math.min(...xs) - PAD,
		y: Math.min(...ys) - PAD,
		w: Math.max(...xs) - Math.min(...xs) + PAD * 2,
		h: Math.max(...ys) - Math.min(...ys) + PAD * 2
	};

	const ttk = ring('ТТК');
	const sk = ring('Садовое');
	const north = (r: readonly (readonly [number, number])[]) => r.reduce((a, b) => (b[1] < a[1] ? b : a));
	const east = (r: readonly (readonly [number, number])[]) => r.reduce((a, b) => (b[0] > a[0] ? b : a));
	// МКАД и СК подписаны сверху, ТТК сбоку: иначе подписи малых колец налезают друг на друга
	const LABELS = [
		{ text: 'МКАД', x: north(mkad)[0], y: north(mkad)[1] - 9, anchor: 'middle' },
		{ text: 'ТТК', x: east(ttk)[0] + 7, y: east(ttk)[1] + 6, anchor: 'start' },
		{ text: 'СК', x: north(sk)[0], y: north(sk)[1] - 7, anchor: 'middle' }
	];

	const path = { mkad: d(mkad), ttk: d(ttk), sk: d(sk) };
	const frame = `M${box.x},${box.y}h${box.w}v${box.h}h${-box.w}Z`;
	/** Зоны без вложенных колец: внешнее кольцо с дыркой на месте внутреннего. */
	const AREAS: { id: Zone; d: string }[] = [
		{ id: 'out', d: frame + path.mkad },
		{ id: 'mkad', d: path.mkad + path.ttk },
		{ id: 'ttk', d: path.ttk + path.sk },
		{ id: 'sk', d: path.sk }
	];

	function pick(e: MouseEvent) {
		const id = (e.target as Element).closest('[data-zone]')?.getAttribute('data-zone');
		if (id) zone = id as Zone;
	}

	const pct = (h: number) => `${(h / 24) * 100}%`;
	const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
</script>

<div class="access">
	<h2 class="title">Нужен ли пропуск в Москву</h2>

	<div class="layout">
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions: карта дублирует переключатель «Адрес выгрузки» ниже, с клавиатуры выбирают там -->
		<svg class="map" viewBox="{box.x} {box.y} {box.w} {box.h}" onclick={pick} aria-hidden="true">
			<defs>
				<radialGradient id="access-out">
					<stop offset="55%" stop-color="#9cc0ff" stop-opacity="0.3" />
					<stop offset="100%" stop-color="#9cc0ff" stop-opacity="0" />
				</radialGradient>
			</defs>
			{#each AREAS as area (area.id)}
				<path class="area" class:on={zone === area.id} d={area.d} data-zone={area.id} fill-rule="evenodd" />
			{/each}
			<path class="ring" d={path.mkad} />
			<path class="ring" d={path.ttk} />
			<path class="ring" d={path.sk} />
			{#each LABELS as l (l.text)}
				<text x={l.x} y={l.y} text-anchor={l.anchor}>{l.text}</text>
			{/each}
			<circle class="kremlin" cx="0" cy="0" r="3.5" />
		</svg>

		<div class="controls">
			<fieldset>
				<legend>Машина</legend>
				<div class="seg">
					{#each CARS as c (c.id)}
						<label>
							<input type="radio" name="access-car" value={c.id} bind:group={car} />
							<span>{c.label}</span>
						</label>
					{/each}
				</div>
			</fieldset>

			<fieldset>
				<legend>Адрес выгрузки</legend>
				<div class="seg zones">
					{#each ZONES as z (z.id)}
						<label>
							<input type="radio" name="access-zone" value={z.id} bind:group={zone} />
							<span>{z.label}</span>
						</label>
					{/each}
				</div>
			</fieldset>
		</div>
	</div>

	<div class="result" aria-live="polite">
		<p class="verdict display">
			{rule.pass ? `Пропуск ${rule.pass}` : 'Без пропуска'}
		</p>
		<p class="why">{nbsp(rule.text)}</p>

		<div class="day" aria-hidden="true">
			<div class="bar">
				{#if rule.hours}
					<span class="need" style:left={pct(rule.hours[0])} style:width={pct(rule.hours[1] - rule.hours[0])}></span>
				{/if}
			</div>
			<div class="ticks nums">
				<span style:left="0%">00:00</span>
				{#if rule.hours && rule.hours[0] > 0}
					<span style:left={pct(rule.hours[0])}>{hh(rule.hours[0])}</span>
					<span style:left={pct(rule.hours[1])}>{hh(rule.hours[1])}</span>
				{:else}
					<span style:left="50%">12:00</span>
					<span style:left="100%">24:00</span>
				{/if}
			</div>
			<div class="legend">
				<span class="key free">можно без пропуска</span>
				<span class="key pass">нужен пропуск</span>
			</div>
		</div>
	</div>

	<p class="note">
		{nbsp('Пропуск оформляет перевозчик на свою машину, поэтому логист сразу подбирает машину с пропуском в нужную зону. Ещё действуют требования к экологическому классу: чем ближе к центру, тем строже. Правила опубликованы на')}
		<a href="https://www.mos.ru/" target="_blank" rel="noopener">mos.ru</a>.
	</p>
</div>

<style>
	.access {
		display: grid;
		gap: 1.25rem;
		padding: clamp(1.1rem, 2.5vw, 1.75rem);
		border: 1px solid rgb(255 255 255 / 0.16);
		border-radius: 1.25rem;
		background: rgb(7 15 51 / 0.55);
		backdrop-filter: blur(6px);
	}

	.title {
		font-family: var(--font-display);
		font-weight: 450;
		font-size: clamp(1.25rem, 1.1rem + 0.5vw, 1.5rem);
		line-height: 1.15;
	}

	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
		gap: 1.25rem;
		align-items: center;
	}

	.map {
		display: block;
		width: 100%;
		height: auto;
		cursor: pointer;
	}

	.map * {
		vector-effect: non-scaling-stroke;
	}

	.area {
		fill: transparent;
		transition: fill 200ms var(--ease-out);
	}

	.area.on {
		fill: rgb(156 192 255 / 0.3);
	}

	.area.on[data-zone='out'] {
		fill: url(#access-out);
	}

	@media (hover: hover) {
		.area:not(.on):hover {
			fill: rgb(156 192 255 / 0.1);
		}
	}

	.ring {
		fill: none;
		stroke: var(--color-mist);
		stroke-width: 1.25;
		pointer-events: none;
	}

	.map text {
		fill: var(--color-haze);
		font-family: var(--font-sans);
		font-size: 19px;
		font-weight: 600;
		pointer-events: none;
	}

	.kremlin {
		fill: #fff;
		pointer-events: none;
	}

	.controls {
		display: grid;
		gap: 1rem;
	}

	fieldset {
		display: grid;
		gap: 0.45rem;
		min-width: 0;
	}

	legend {
		margin-bottom: 0.45rem;
		font-size: 0.875rem;
		color: var(--color-haze);
	}

	.seg {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.seg label {
		position: relative;
	}

	.seg input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.seg span {
		display: inline-flex;
		align-items: center;
		min-height: 2.5rem;
		padding: 0.4rem 0.85rem;
		border: 1px solid rgb(255 255 255 / 0.25);
		border-radius: 999px;
		font-size: 0.9375rem;
		font-weight: 500;
		line-height: 1.2;
		white-space: nowrap;
		transition:
			background-color 150ms var(--ease-out),
			color 150ms var(--ease-out),
			border-color 150ms var(--ease-out);
	}

	.seg input:checked + span {
		border-color: #fff;
		background: #fff;
		color: var(--color-ink);
	}

	.seg input:focus-visible + span {
		outline: 2px solid var(--color-sky);
		outline-offset: 2px;
	}

	@media (hover: hover) {
		.seg input:not(:checked):hover + span {
			border-color: rgb(255 255 255 / 0.6);
		}
	}

	.result {
		display: grid;
		gap: 0.4rem;
		padding-top: 1.1rem;
		border-top: 1px solid rgb(255 255 255 / 0.16);
	}

	.verdict {
		font-size: clamp(1.6rem, 1.3rem + 1vw, 2.1rem);
		font-weight: 380;
	}

	.why {
		color: var(--color-mist);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	/* сутки: подсвечены часы, когда нужен пропуск */
	.day {
		display: grid;
		gap: 0.3rem;
		margin-top: 0.6rem;
	}

	.bar {
		position: relative;
		height: 0.625rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.16);
		overflow: hidden;
	}

	.need {
		position: absolute;
		inset-block: 0;
		background: var(--color-beacon);
	}

	@media (prefers-reduced-motion: no-preference) {
		.need {
			transition:
				left 300ms var(--ease-out),
				width 300ms var(--ease-out);
		}
	}

	.ticks {
		position: relative;
		height: 1.1rem;
		font-size: 0.75rem;
		color: var(--color-haze);
	}

	.ticks span {
		position: absolute;
		translate: -50% 0;
	}

	.ticks span:first-child {
		translate: 0 0;
	}

	.ticks span:last-child {
		translate: -100% 0;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		font-size: 0.8125rem;
		color: var(--color-haze);
	}

	.key::before {
		content: '';
		display: inline-block;
		width: 0.625rem;
		height: 0.625rem;
		margin-right: 0.4rem;
		border-radius: 999px;
		vertical-align: -0.05em;
	}

	.free::before {
		background: rgb(255 255 255 / 0.3);
	}

	.pass::before {
		background: var(--color-beacon);
	}

	.note {
		font-size: 0.8125rem;
		line-height: 1.5;
		color: var(--color-haze);
	}

	.note a {
		color: var(--color-mist);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	@media (max-width: 29.99rem) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}

		.map {
			max-width: 15rem;
			justify-self: center;
		}
	}
</style>
