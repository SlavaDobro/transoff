<script lang="ts">
	/*
	  «Город» как сутки городской доставки.
	  Первый экран: газель и 5-тонник в одном масштабе на одной дороге.
	  «Не только Москва» крупным текстом, затем две машины крупными цифрами грузоподъёмности.
	  Ночная полоса: шкала с 18:00 до 12:00, где видно, почему выезд в 04:00 и в 07:00 даёт разное время
	  в пути, и рядом калькулятор пропуска в Москву (CityAccess). В конце список для логиста и вопросы.
	  Тексты берутся из divisions.ts по заголовкам разделов.
	*/
	import PageHero from '#lib/components/PageHero.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import FleetStrip from '#lib/components/FleetStrip.svelte';
	import { gorodShots } from '#lib/content/fleet.ts';
	import CityAccess from '#lib/components/CityAccess.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import { nbsp } from '#lib/format.ts';
	import { vehicles, ru } from '#lib/vehicles.ts';
	import type { Division, Section } from '#lib/content/types.ts';

	let { d }: { d: Division } = $props();

	type Of<T extends Section['type']> = Extract<Section, { type: T }>;
	/** Раздел по заголовку. Если текст переименуют, страница упадёт при сборке, а не покажет пустой блок. */
	function sec<T extends Section['type']>(title: string, type: T): Of<T> {
		const s = d.sections.find((x) => x.title === title && x.type === type);
		if (!s) throw new Error(`Город: нет раздела «${title}»`);
		return s as Of<T>;
	}

	const geo = $derived(sec('Не только Москва', 'text'));
	const fleet = $derived(sec('Какая машина подходит для города', 'table'));
	const windows = $derived(sec('Окна выгрузки и время подачи', 'text'));
	const moscow = $derived(sec('Въезд грузовиков в Москву', 'text'));
	const brief = $derived(sec('Что сообщить логисту', 'list'));

	/** Строка таблицы «Газель и аналоги, до 1,5 т» → название и грузоподъёмность крупно. */
	const cars = $derived(
		fleet.rows.map((r) => {
			const [name, load = ''] = r[0].split(/,\s*(?=до\s)/);
			const m = load.match(/^до\s+(.+?)\s*(т)$/);
			return { name, value: m ? m[1] : load, unit: m ? m[2] : '', cargo: r[1], where: r[2] };
		})
	);

	/** Машины первого экрана. Ширина ячейки = ширина рисунка с fit, поэтому масштаб у обеих один. */
	const LINEUP = [
		{ id: 'gazel', load: 'до 1,5 т', fr: 287.6 },
		{ id: 'five', load: 'до 5 т', fr: 352.4 }
	] as const;

	/* ——— шкала с 18:00 до 12:00 следующего дня ——— */
	const SPAN = 18;
	/** Положение часа на шкале в процентах: 18:00 слева, 12:00 справа. */
	const at = (h: number) => (((h - 18 + 24) % 24) / SPAN) * 100;
	const pct = (h: number) => `${at(h)}%`;
	const HOURS = Array.from({ length: SPAN + 1 }, (_, i) => (18 + i) % 24);
	const LABELED = [18, 0, 6, 12];
	const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
</script>

<PageHero title={d.title} lead={d.lead} sign={{ id: d.id, label: d.sign }} tone={d.id}>
	{#snippet aside()}
		<ul class="lineup" style:grid-template-columns={LINEUP.map((c) => `minmax(0, ${c.fr}fr)`).join(' ')}>
			{#each LINEUP as c (c.id)}
				{@const v = vehicles[c.id]}
				<li>
					<div class="lineup-rig" aria-hidden="true">
						<Vehicle id={c.id} fit bodyLabel="кузов {ru(v.body?.l ?? 0)} м" />
					</div>
					<p><span class="lineup-name">{v.name}</span> <span class="nums">{c.load}</span></p>
				</li>
			{/each}
		</ul>
	{/snippet}
	<div class="hero-actions">
		<a class="btn btn-light" href="#raschet">Рассчитать перевозку</a>
	</div>
</PageHero>

<!-- не только Москва -->
<section class="geo" aria-labelledby="geo-title">
	<div class="wrap geo-grid">
		<h2 class="display h-section" id="geo-title">{geo.title}</h2>
		<div class="geo-text">
			<p class="geo-big display">{nbsp(geo.paragraphs[0])}</p>
			{#each geo.paragraphs.slice(1) as p, i (i)}<p>{nbsp(p)}</p>{/each}
		</div>
	</div>
</section>

<!-- машины крупными цифрами -->
<section class="fleet" aria-labelledby="fleet-title">
	<div class="wrap">
		<h2 class="display h-section" id="fleet-title">{fleet.title}</h2>
		<ul class="plates">
			{#each cars as c (c.name)}
				<li class="plate">
					<p class="load display nums" aria-hidden="true"><small>до</small>{c.value}<span>{c.unit}</span></p>
					<h3>{c.name}, до {c.value} {c.unit}</h3>
					<dl>
						<div>
							<dt>{fleet.head[1]}</dt>
							<dd>{nbsp(c.cargo)}</dd>
						</div>
						<div>
							<dt>{fleet.head[2]}</dt>
							<dd>{nbsp(c.where)}</dd>
						</div>
					</dl>
				</li>
			{/each}
		</ul>
		{#if fleet.note}<p class="fine">{nbsp(fleet.note)}</p>{/if}
	</div>
</section>

<!-- стоянка: настоящие машины автопарка в один ряд -->
<section class="lot-section">
	<FleetStrip shots={gorodShots} title="Наши машины для города" label="Фото городских машин Трансофф" />
</section>

<!-- ночная полоса: сутки доставки и въезд в Москву -->
<section class="night on-dark" aria-labelledby="night-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="night-title">{windows.title}</h2>
			<div class="head-text">
				{#each windows.paragraphs as p, i (i)}<p>{nbsp(p)}</p>{/each}
			</div>
		</header>

		<div class="day-wrap" aria-hidden="true">
			<div class="day">
					<div class="row zones">
						<span class="zone-label" style:left={pct(18)}>Погрузка вечером</span>
						<span class="zone-label" style:left={pct(0)}>Выезд ночью или ранним утром</span>
					</div>
					<div class="row pins-top">
						<span class="pin-label early" style:left={pct(4)}>Выезд в&nbsp;04:00, дорога свободна</span>
					</div>
					<div class="row track">
						<span class="seg load" style:left={pct(18)} style:width="{at(0) - at(18)}%"></span>
						<span class="seg go" style:left={pct(0)} style:width="{at(7) - at(0)}%"></span>
						<span class="seg jam" style:left={pct(7)} style:width="{at(11) - at(7)}%"></span>
						<span class="dot early" style:left={pct(4)}></span>
						<span class="dot late" style:left={pct(7)}></span>
					</div>
					<div class="row pins-bottom">
						<span class="pin-label late" style:left={pct(7)}>Выезд в&nbsp;07:00, утренние пробки на&nbsp;въезде</span>
					</div>
					<div class="row ticks nums">
						{#each HOURS as h, i (i)}
							<span class="tick" class:major={LABELED.includes(h)} style:left="{(i / SPAN) * 100}%">
								{#if LABELED.includes(h)}<b>{hh(h)}</b>{/if}
							</span>
						{/each}
				</div>
			</div>
			<!-- на телефоне подписи над шкалой не помещаются, поэтому они идут легендой -->
			<ul class="day-legend">
				<li><span class="key load"></span>Погрузка вечером</li>
				<li><span class="key go"></span>Выезд ночью или ранним утром</li>
				<li><span class="key early"></span>Выезд в&nbsp;04:00, дорога свободна</li>
				<li><span class="key late"></span>Выезд в&nbsp;07:00, утренние пробки на&nbsp;въезде</li>
			</ul>
		</div>

		<div class="moscow">
			<div class="moscow-text">
				<h2 class="display h-block">{moscow.title}</h2>
				{#each moscow.paragraphs as p, i (i)}<p>{nbsp(p)}</p>{/each}
			</div>
			<div class="access-box"><CityAccess /></div>
		</div>
	</div>
</section>

<!-- что сообщить логисту -->
<section class="brief" aria-labelledby="brief-title">
	<div class="wrap brief-grid">
		<div class="brief-lead">
			<h2 class="display h-section" id="brief-title">{brief.title}</h2>
			<a class="btn btn-primary" href="#raschet">Рассчитать перевозку</a>
		</div>
		<ul class="sheet">
			{#each brief.items as it (it.text)}
				<li>{nbsp(it.text)}</li>
			{/each}
		</ul>
	</div>
</section>

{#if d.faq?.length}
	<Faq items={d.faq} />
{/if}

<style>
	/* лента фото между блоками: сверху отступ даёт предыдущий блок */
	.lot-section {
		padding-bottom: clamp(2.5rem, 2rem + 2vw, 4rem);
	}

	/* ——— первый экран ——— */
	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 0.75rem;
	}

	.lineup {
		display: grid;
		gap: 1.25rem;
		align-items: end;
	}

	.lineup li {
		display: grid;
		gap: 0.9rem;
		min-width: 0;
	}

	/* у каждой машины своя полоса дороги с пунктиром разметки, подписи ниже дороги */
	.lineup-rig {
		padding-bottom: 0.6rem;
		background: repeating-linear-gradient(90deg, rgb(255 255 255 / 0.3) 0 1.25rem, transparent 1.25rem 2.25rem) 0 100% / 100% 1px no-repeat;
		color: #fff;
		--vehicle-fill: var(--color-night);
	}

	.lineup p {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.6rem;
		font-size: 0.9375rem;
	}

	.lineup-name {
		font-weight: 550;
	}

	.lineup .nums {
		color: var(--color-haze);
	}

	/* ——— не только Москва ——— */
	.geo {
		padding-block: var(--section-y) var(--block-y);
	}

	.geo-grid {
		display: grid;
		gap: 1.25rem 3rem;
	}

	.geo-text {
		display: grid;
		gap: 1.25rem;
		max-width: 46rem;
	}

	.geo-big {
		font-size: clamp(1.5rem, 1.1rem + 1.6vw, 2.5rem);
		font-weight: 330;
		line-height: 1.2;
		letter-spacing: -0.01em;
		color: var(--color-ink);
		text-wrap: pretty;
	}

	.geo-text p:not(.geo-big) {
		font-size: 1.0625rem;
		color: var(--color-body);
	}

	/* ——— машины ——— */
	.fleet {
		padding-block: var(--block-y) var(--section-y);
	}

	.fleet > .wrap {
		padding-top: var(--block-y);
		background: var(--seam);
	}

	.plates {
		display: grid;
		gap: 1rem;
		margin-top: clamp(1.5rem, 1rem + 2vw, 2.5rem);
	}

	.plate {
		display: grid;
		gap: 1rem;
		align-content: start;
		padding: clamp(1.25rem, 1rem + 1.5vw, 2.25rem);
		border-radius: 1.25rem;
		background: #fff;
		box-shadow: 0 20px 40px -32px rgb(3 8 30 / 0.45);
	}

	.load {
		display: flex;
		align-items: baseline;
		gap: 0.2rem;
		font-size: clamp(4rem, 3rem + 5vw, 7.5rem);
		font-weight: 240;
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--color-road);
	}

	.load small,
	.load span {
		font-size: 0.26em;
		font-weight: 400;
		letter-spacing: 0;
		color: var(--color-muted);
	}

	.load small {
		margin-right: 0.4rem;
	}

	.plate h3 {
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 420;
		line-height: 1.2;
	}

	.plate dl {
		display: grid;
		border-top: 1px solid var(--color-line);
	}

	.plate dl div {
		display: grid;
		gap: 0.2rem;
		padding-block: 0.85rem;
		border-bottom: 1px solid var(--color-line);
	}

	.plate dt {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.plate dd {
		color: var(--color-body);
	}

	.fine {
		margin-top: 1.25rem;
		max-width: 44rem;
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	/* ——— ночная полоса ——— */
	.night {
		position: relative;
		padding-block: var(--section-y);
		background:
			radial-gradient(50% 70% at 90% 8%, rgb(23 58 163 / 0.7), transparent 70%),
			radial-gradient(40% 60% at 0% 100%, rgb(23 58 163 / 0.45), transparent 70%),
			var(--color-night);
		color: #fff;
		overflow: clip;
	}

	.head {
		display: grid;
		gap: 1rem 3rem;
		margin-bottom: clamp(2rem, 1rem + 3vw, 3.5rem);
	}

	.head-text {
		display: grid;
		gap: 1rem;
		max-width: 40rem;
	}

	.head-text p {
		color: var(--color-mist);
	}

	/* шкала суток: всё позиционируется процентами от 18:00 до 12:00 */
	.day-wrap {
		view-timeline: --day block;
	}

	.day {
		display: grid;
		padding-inline: 1rem;
	}

	.day-legend {
		display: grid;
		gap: 0.6rem;
		margin-top: 1rem;
		font-size: 0.9375rem;
		color: var(--color-mist);
	}

	.day-legend li {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.key {
		flex: none;
		width: 1.5rem;
		height: 0.6rem;
		border-radius: 999px;
	}

	.key.load {
		background: rgb(156 192 255 / 0.35);
	}

	.key.go {
		background: var(--color-beacon);
	}

	.key.early,
	.key.late {
		width: 0.9rem;
		height: 0.9rem;
		margin-inline: 0.3rem;
		border-radius: 50%;
	}

	.key.early {
		background: #fff;
	}

	.key.late {
		border: 2px solid #fff;
	}

	@media (max-width: 47.99rem) {
		.zones,
		.pins-top,
		.pins-bottom {
			display: none;
		}

		.track {
			margin-top: 0.5rem;
		}
	}

	.row {
		position: relative;
	}

	.row > span {
		position: absolute;
	}

	.zones {
		height: 1.75rem;
	}

	.zone-label {
		top: 0;
		font-size: 0.9375rem;
		font-weight: 500;
		white-space: nowrap;
		color: var(--color-haze);
	}

	.pins-top,
	.pins-bottom {
		height: 2.5rem;
	}

	.pin-label {
		font-size: 0.9375rem;
		white-space: nowrap;
		padding-left: 0.9rem;
		translate: -1px 0;
	}

	/* подпись висит на тонкой ножке, как флажок над точкой */
	.pin-label::before {
		content: '';
		position: absolute;
		left: 0;
		width: 1px;
		background: currentColor;
		opacity: 0.6;
	}

	.pin-label.early {
		bottom: 0;
		padding-bottom: 0.6rem;
		color: #fff;
	}

	.pin-label.early::before {
		top: 0.5em;
		bottom: 0;
	}

	.pin-label.late {
		top: 0;
		padding-top: 0.6rem;
		color: var(--color-mist);
	}

	.pin-label.late::before {
		top: 0;
		bottom: 0.5em;
	}

	.track {
		height: 0.75rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.1);
	}

	.seg {
		inset-block: 0;
		border-radius: 999px;
	}

	.seg.load {
		background: rgb(156 192 255 / 0.35);
	}

	.seg.go {
		background: var(--color-beacon);
		box-shadow: 0 0 1rem rgb(156 192 255 / 0.55);
	}

	/* пробки: красного в палитре нет, поэтому штриховка, гаснущая к полудню */
	.seg.jam {
		background: repeating-linear-gradient(-45deg, rgb(255 255 255 / 0.55) 0 3px, transparent 3px 7px);
		mask-image: linear-gradient(90deg, #000 30%, transparent);
	}

	.dot {
		top: 50%;
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 50%;
		translate: -50% -50%;
	}

	.dot.early {
		background: #fff;
		box-shadow: 0 0 0 4px rgb(255 255 255 / 0.2), 0 0 1rem rgb(156 192 255 / 0.9);
	}

	.dot.late {
		background: var(--color-night);
		border: 2px solid #fff;
	}

	.ticks {
		height: 2rem;
		margin-top: 0.4rem;
	}

	.tick {
		top: 0;
		width: 1px;
		height: 0.35rem;
		background: rgb(255 255 255 / 0.3);
	}

	.tick.major {
		height: 0.6rem;
		background: rgb(255 255 255 / 0.6);
	}

	.tick b {
		position: absolute;
		top: 0.85rem;
		left: 0;
		translate: -50% 0;
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--color-haze);
		white-space: nowrap;
	}

	/* один акцент страницы: при прокрутке шкала заполняется от вечера к утру */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			.track .seg,
			.track .dot,
			.pin-label {
				animation: reveal linear both;
				animation-timeline: --day;
			}

			.seg.load {
				animation-name: sweep;
				animation-range: cover 18% cover 32%;
			}

			.seg.go {
				animation-name: sweep;
				animation-range: cover 30% cover 42%;
			}

			.seg.jam {
				animation-name: sweep;
				animation-range: cover 40% cover 50%;
			}

			.dot.early,
			.pin-label.early {
				animation-range: cover 34% cover 38%;
			}

			.dot.late,
			.pin-label.late {
				animation-range: cover 38% cover 42%;
			}
		}
	}

	@keyframes sweep {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}

	@keyframes reveal {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.moscow {
		display: grid;
		gap: 1.5rem 4rem;
		margin-top: clamp(3rem, 1.5rem + 5vw, 5.5rem);
		padding-top: clamp(2rem, 1rem + 3vw, 3rem);
		border-top: 1px solid rgb(255 255 255 / 0.14);
	}

	/* калькулятор пропуска не растягиваем: карта колец крупнее этой ширины только мешает */
	.access-box {
		width: 100%;
		max-width: 38rem;
	}

	.moscow-text {
		display: grid;
		gap: 1rem;
		align-content: start;
	}

	.moscow-text p {
		max-width: 30rem;
		color: var(--color-mist);
	}

	/* ——— что сообщить логисту ——— */
	.brief {
		padding-block: var(--section-y) var(--block-y);
	}

	.brief-grid {
		display: grid;
		gap: 2rem 4rem;
	}

	.brief-lead {
		display: grid;
		gap: 1.5rem;
		justify-items: start;
		align-content: start;
	}

	/* список как бланк заявки: строки на линейке, у каждой пустой квадрат отметки */
	.sheet {
		display: grid;
		padding: clamp(0.5rem, 1.5vw, 1rem) clamp(1.25rem, 1rem + 1.5vw, 2.25rem);
		border-radius: 1.25rem;
		background: #fff;
		box-shadow: 0 20px 40px -32px rgb(3 8 30 / 0.45);
	}

	.sheet li {
		position: relative;
		padding: 1rem 0 1rem 2.25rem;
		color: var(--color-body);
	}

	.sheet li + li {
		border-top: 1px solid var(--color-line);
	}

	.sheet li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 1.2rem;
		width: 1.05rem;
		height: 1.05rem;
		border: 1.5px solid var(--color-road);
		border-radius: 0.3rem;
	}

	/* ——— раскладка ——— */
	@media (min-width: 48rem) {
		.plates {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.day {
			padding-inline: 0.5rem 2.5rem;
		}

		.day-legend {
			display: none;
		}
	}

	@media (min-width: 64rem) {
		.geo-grid,
		.head,
		.brief-grid {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}

		.head {
			align-items: end;
		}

		.moscow {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}
	}
</style>
