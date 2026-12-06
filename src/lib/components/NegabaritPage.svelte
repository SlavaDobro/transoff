<script lang="ts">
	import { url } from '#lib/url.ts';
	/*
	  «Негабарит» как инженерный чертёж.
	  Первый экран: трал с рамкой допустимого габарита 20 × 4 м (схема сохранена с прежней страницы).
	  Услуги на тёмном чертёжном листе: слева перечень, справа схема трала с грузом в масштабе.
	  Дальше рамка габарита крупными цифрами и сравнение «в габарите / негабарит»,
	  проверка маршрута (RouteSurvey), шесть шагов работы, расчёт, ночная полоса с отраслями
	  и мультимодальной цепочкой, сервис и вопросы.
	  Тексты берутся из divisions.ts и services.ts по заголовкам разделов.
	*/
	import PageHero from '#lib/components/PageHero.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import RouteSurvey from '#lib/components/RouteSurvey.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import { nbsp, tel } from '#lib/format.ts';
	import { serviceCargo } from '#lib/vehicles.ts';
	import type { Division, Section, Spec, VehicleId } from '#lib/content/types.ts';

	type Service = { path: string; title: string; note: string; vehicle?: VehicleId; specs: Spec[] };
	let { d, services }: { d: Division; services: Service[] } = $props();

	type Of<T extends Section['type']> = Extract<Section, { type: T }>;
	/** Раздел по заголовку. Если текст переименуют, страница упадёт при сборке, а не покажет пустой блок. */
	function sec<T extends Section['type']>(title: string, type: T): Of<T> {
		const s = d.sections.find((x) => x.title === title && x.type === type);
		if (!s) throw new Error(`Негабарит: нет раздела «${title}»`);
		return s as Of<T>;
	}

	const intro = $derived(sec('Считаем под ваш груз', 'text'));
	const cargo = $derived(sec('Что перевозим', 'list'));
	const compare = $derived(sec('Не всякая техника считается негабаритом', 'compare'));
	const steps = $derived(sec('Порядок работы', 'steps'));
	const price = $derived(sec('Из чего складывается цена', 'list'));
	const fields = $derived(sec('Для каких отраслей возим', 'list'));
	const remote = $derived(sec('Месторождения, промышленные площадки, удалённые объекты', 'text'));
	const multi = $derived(sec('Мультимодальная доставка', 'steps'));
	const service = $derived(sec('Сервис', 'list'));
	const space = $derived(sec('Личный кабинет Transoff Space', 'list'));

	/* ——— чертёжный лист: услуги со схемой и без ——— */
	const drawn = $derived(services.filter((s) => s.vehicle && serviceCargo[s.path]));
	const plain = $derived(services.filter((s) => !(s.vehicle && serviceCargo[s.path])));
	let active = $state(0);
	let tabEls: HTMLButtonElement[] = $state([]);

	function onKey(e: KeyboardEvent) {
		const n = drawn.length;
		const prev = ['ArrowUp', 'ArrowLeft'].includes(e.key);
		const next = ['ArrowDown', 'ArrowRight'].includes(e.key);
		let to = active;
		if (next) to = (active + 1) % n;
		else if (prev) to = (active - 1 + n) % n;
		else if (e.key === 'Home') to = 0;
		else if (e.key === 'End') to = n - 1;
		else return;
		e.preventDefault();
		active = to;
		tabEls[to]?.focus();
	}

	/* ——— рамка габарита: цифры из услуги «Разрешения и сопровождение» ——— */
	const limits = $derived(
		(services.find((s) => s.path.endsWith('razresheniya-i-soprovozhdenie'))?.specs ?? []).map((s) => {
			const m = s.value.match(/^до\s+(.+?)\s*(м)$/);
			return { label: s.label.replace(/ в габарите$/, '').replace(/^Высота автопоезда$/, 'Высота'), value: m ? m[1] : s.value, unit: m ? m[2] : '' };
		})
	);

	/** «Чтобы начать, пришлите…» и факт о заказах: подписи у блока расчёта. */
	const ask = $derived(intro.paragraphs.find((p) => /^Чтобы начать/.test(p)));
	const fact = $derived(intro.paragraphs.find((p) => /заказов/.test(p)));
	const introMain = $derived(intro.paragraphs.filter((p) => p !== ask && p !== fact));
</script>

<PageHero title={d.title} lead={d.lead} sign={{ id: d.id, label: d.sign }} tone={d.id}>
	{#snippet aside()}
		<div class="gauge-rig" aria-hidden="true"><Vehicle id="tral" cargo={{ l: 8.2, h: 3.3 }} gauge over /></div>
	{/snippet}
	<div class="hero-actions">
		<a class="btn btn-light" href="#raschet">Рассчитать перевозку</a>
		{#if d.phone}
			<a class="hero-phone nums" href={tel(d.phone)}>{d.phone}</a>
		{/if}
		{#each d.messengers ?? [] as m (m.href)}
			<a class="hero-messenger" href={m.href} target="_blank" rel="noopener">{m.label}</a>
		{/each}
	</div>
</PageHero>

<!-- услуги: чертёжный лист -->
<section class="sheet-band on-dark" aria-labelledby="sheet-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="sheet-title">Услуги направления</h2>
			{#if introMain.length}<p>{nbsp(introMain.join(' '))}</p>{/if}
		</header>

		<div class="sheet">
			<div class="index">
				<div class="tabs" role="tablist" aria-label="Услуги со схемой перевозки" aria-orientation="vertical">
					{#each drawn as s, i (s.path)}
						<button
							bind:this={tabEls[i]}
							type="button"
							role="tab"
							id="ntab-{i}"
							class="tab"
							aria-selected={active === i}
							aria-controls="npanel-{i}"
							tabindex={active === i ? 0 : -1}
							onclick={() => (active = i)}
							onkeydown={onKey}
						>
							<span class="tab-title">{s.title}</span>
							<span class="tab-note">{s.note}</span>
						</button>
					{/each}
				</div>
				{#if plain.length}
					<ul class="also">
						{#each plain as s (s.path)}
							<li>
								<a href={url(`/${s.path}`)}>
									<span class="tab-title">{s.title}</span>
									<span class="tab-note">{s.note}</span>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			<div class="board">
				{#each drawn as s, i (s.path)}
					<div
						class="panel"
						class:on={active === i}
						role="tabpanel"
						id="npanel-{i}"
						aria-labelledby="ntab-{i}"
						inert={active !== i}
					>
						<div class="rig" aria-hidden="true">
							<Vehicle id={s.vehicle!} cargo={serviceCargo[s.path]} gauge over />
						</div>
						<div class="panel-foot">
							<h3 class="display">{s.title}</h3>
							<a class="btn btn-light" href={url(`/${s.path}`)}>Подробнее об услуге</a>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</section>

<!-- что перевозим -->
<section class="what" aria-labelledby="cargo-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="cargo-title">{cargo.title}</h2>
			{#if cargo.intro}<p>{nbsp(cargo.intro)}</p>{/if}
		</header>
		<ul class="grid3">
			{#each cargo.items as it (it.text)}
				<li>
					{#if it.title}<h3>{it.title}</h3>{/if}
					<p>{nbsp(it.text)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- рамка габарита -->
{#snippet gaugeLimits()}
	<dl class="limits nums">
		{#each limits as l (l.label)}
			<div>
				<dt>{l.label} в габарите</dt>
				<dd class="display"><small>до</small>{l.value}<span>{l.unit}</span></dd>
			</div>
		{/each}
	</dl>
{/snippet}

<section class="frame" aria-labelledby="gauge-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="gauge-title">{compare.title}</h2>
			<!-- без вводного текста три нормы встают в строку заголовка -->
			{#if compare.intro}<p>{nbsp(compare.intro)}</p>{:else if limits.length}{@render gaugeLimits()}{/if}
		</header>

		{#if compare.intro && limits.length}{@render gaugeLimits()}{/if}

		<div class="versus">
			<div class="side ok">
				<h3>{compare.left.title}</h3>
				<ul>
					{#each compare.left.items as t (t)}<li>{nbsp(t)}</li>{/each}
				</ul>
			</div>
			<div class="side over">
				<h3>{compare.right.title}</h3>
				<ul>
					{#each compare.right.items as t (t)}<li>{nbsp(t)}</li>{/each}
				</ul>
			</div>
		</div>
		{#if compare.note}<p class="fine">{nbsp(compare.note)}</p>{/if}
	</div>
</section>

<RouteSurvey />

<!-- шесть шагов -->
<section class="steps" aria-labelledby="steps-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="steps-title">{steps.title}</h2>
		</header>
		<ol class="seq">
			{#each steps.items as s, i (s.title)}
				<li>
					<!-- вместо номера огни на дороге: у шага N горят первые N, текущий крупнее -->
					<span class="lights" aria-hidden="true">
						{#each steps.items as _, j (j)}
							<i class:on={j < i} class:now={j === i}></i>
						{/each}
					</span>
					<h3>{s.title}</h3>
					<p>{nbsp(s.text)}</p>
				</li>
			{/each}
		</ol>
	</div>
</section>

<!-- расчёт -->
<section class="price" aria-labelledby="price-title">
	<div class="wrap price-grid">
		<div class="price-lead">
			<h2 class="display h-section" id="price-title">{price.title}</h2>
			{#if price.intro}<p>{nbsp(price.intro)}</p>{/if}
			{#if ask}<p class="ask">{nbsp(ask)}</p>{/if}
			<a class="btn btn-primary" href="#raschet">Рассчитать перевозку</a>
			{#if fact}<p class="fine">{nbsp(fact)}</p>{/if}
		</div>
		<ul class="factors">
			{#each price.items as it (it.text)}
				<li>
					{#if it.title}<h3>{it.title}</h3>{/if}
					<p>{nbsp(it.text)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- отрасли, удалённые объекты, мультимодальная цепочка -->
<section class="field on-dark" aria-labelledby="field-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="field-title">{fields.title}</h2>
			{#if fields.intro}<p>{nbsp(fields.intro)}</p>{/if}
		</header>
		<ul class="grid4">
			{#each fields.items as it (it.text)}
				<li>
					{#if it.title}<h3>{it.title}</h3>{/if}
					<p>{nbsp(it.text)}</p>
				</li>
			{/each}
		</ul>

		<div class="remote">
			<div class="remote-text">
				<h2 class="display h-block">{remote.title}</h2>
				{#each remote.paragraphs as p, i (i)}<p>{nbsp(p)}</p>{/each}
			</div>
			<div class="chain-box">
				<h2 class="display h-block">{multi.title}</h2>
				{#if multi.intro}<p class="chain-intro">{nbsp(multi.intro)}</p>{/if}
				<ol class="chain">
					{#each multi.items as s, i (s.title)}
						<li class:last={i === multi.items.length - 1}>
							<span class="node" aria-hidden="true"></span>
							<span class="chain-title">{s.title}</span>
							<span class="chain-text">{s.text}</span>
						</li>
					{/each}
				</ol>
			</div>
		</div>
	</div>
</section>

<!-- сервис и кабинет -->
<section class="care" aria-labelledby="care-title">
	<div class="wrap care-grid">
		<div>
			<h2 class="display h-section" id="care-title">{service.title}</h2>
			<ul class="care-list">
				{#each service.items as it (it.text)}
					<li>
						{#if it.title}<h3>{it.title}</h3>{/if}
						<p>{nbsp(it.text)}</p>
					</li>
				{/each}
			</ul>
		</div>
		<aside class="space" aria-labelledby="space-title">
			<h2 class="display h-block" id="space-title">{space.title}</h2>
			{#if space.intro}<p>{nbsp(space.intro)}</p>{/if}
			<ul>
				{#each space.items as it (it.text)}<li>{nbsp(it.text.replace(/\.$/, ''))}</li>{/each}
			</ul>
		</aside>
	</div>
</section>

{#if d.faq?.length}
	<Faq items={d.faq} />
{/if}

<style>
	/* ——— первый экран ——— */
	.gauge-rig {
		color: #fff;
		--vehicle-fill: var(--color-night);
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem 1.75rem;
		margin-top: 0.75rem;
	}

	.hero-phone {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-family: var(--font-display);
		font-weight: 350;
		font-size: 2rem;
		line-height: 1;
	}

	.hero-messenger {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding-inline: 1rem;
		border: 1px solid rgb(255 255 255 / 0.3);
		border-radius: 999px;
		font-weight: 500;
		transition: border-color 150ms var(--ease-out);
	}

	@media (hover: hover) {
		.hero-messenger:hover {
			border-color: #fff;
		}
	}

	/* ——— общие заголовки ——— */
	.head {
		display: grid;
		gap: 1rem;
		margin-bottom: clamp(1.75rem, 1rem + 2.5vw, 3rem);
	}

	.head p {
		max-width: 40rem;
		font-size: 1.0625rem;
		color: var(--color-body);
	}

	.head .limits {
		margin: 0.75rem 0 0;
	}

	.on-dark .head p {
		color: var(--color-mist);
	}

	.fine {
		margin-top: 1.25rem;
		max-width: 44rem;
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	/* ——— чертёжный лист ——— */
	.sheet-band {
		position: relative;
		padding-block: var(--section-y);
		background:
			linear-gradient(rgb(127 176 255 / 0.07) 1px, transparent 1px) 0 0 / 1.25rem 1.25rem,
			linear-gradient(90deg, rgb(127 176 255 / 0.07) 1px, transparent 1px) 0 0 / 1.25rem 1.25rem,
			linear-gradient(rgb(127 176 255 / 0.12) 1px, transparent 1px) 0 0 / 6.25rem 6.25rem,
			linear-gradient(90deg, rgb(127 176 255 / 0.12) 1px, transparent 1px) 0 0 / 6.25rem 6.25rem,
			var(--color-navy);
		color: #fff;
		overflow: clip;
	}

	.sheet {
		display: grid;
		gap: 1.5rem;
	}

	.index {
		display: grid;
		gap: 1rem;
		align-content: start;
	}

	.tabs {
		display: grid;
		gap: 0.25rem;
	}

	.tab,
	.also a {
		display: grid;
		gap: 0.2rem;
		width: 100%;
		padding: 0.9rem 1.1rem;
		border-radius: 0.9rem;
		text-align: left;
		color: #fff;
		transition:
			background-color 200ms var(--ease-out),
			box-shadow 200ms var(--ease-out);
	}

	.tab-title {
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 420;
		line-height: 1.2;
	}

	.tab-note {
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--color-haze);
	}

	.tab[aria-selected='true'] {
		background: rgb(255 255 255 / 0.1);
		box-shadow:
			inset 3px 0 0 var(--color-beacon),
			inset 0 0 0 1px rgb(255 255 255 / 0.14);
	}

	.tab:not(:disabled):active,
	.also a:active {
		scale: 0.98;
	}

	@media (hover: hover) {
		.tab[aria-selected='false']:hover,
		.also a:hover {
			background: rgb(255 255 255 / 0.06);
		}
	}

	.also {
		display: grid;
		gap: 0.25rem;
		padding-top: 1rem;
		border-top: 1px dashed rgb(255 255 255 / 0.2);
	}

	.also a {
		position: relative;
		padding-right: 2.5rem;
	}

	.also a::after {
		content: '';
		position: absolute;
		right: 1.1rem;
		top: 50%;
		width: 0.55rem;
		height: 0.55rem;
		border-top: 1.5px solid currentColor;
		border-right: 1.5px solid currentColor;
		rotate: 45deg;
		translate: 0 -50%;
		opacity: 0.6;
	}

	/* лист: рамка, как у чертежа, все панели в одной ячейке */
	.board {
		display: grid;
		padding: clamp(1rem, 0.5rem + 2vw, 2rem);
		border: 1px solid rgb(255 255 255 / 0.22);
		border-radius: 1.25rem;
		background: rgb(7 15 51 / 0.55);
		box-shadow: inset 0 0 0 0.4rem rgb(7 15 51 / 0.35);
	}

	.panel {
		grid-area: 1 / 1;
		display: grid;
		gap: 1.5rem;
		align-content: space-between;
		visibility: hidden;
		opacity: 0;
		transition:
			opacity 250ms var(--ease-out),
			visibility 0s linear 250ms;
	}

	.panel.on {
		visibility: visible;
		opacity: 1;
		transition:
			opacity 250ms var(--ease-out),
			visibility 0s;
	}

	.rig {
		color: #fff;
		--vehicle-fill: var(--color-night);
	}

	@media (prefers-reduced-motion: no-preference) {
		.panel .rig {
			transition: translate 450ms var(--ease-expo);
			translate: -1.5rem 0;
		}

		.panel.on .rig {
			translate: 0 0;
		}
	}

	.panel-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-top: 1.25rem;
		border-top: 1px solid rgb(255 255 255 / 0.14);
	}

	.panel-foot h3 {
		font-size: clamp(1.5rem, 1.2rem + 1.2vw, 2.25rem);
	}

	/* ——— что перевозим ——— */
	.what {
		padding-block: var(--section-y) var(--block-y);
	}

	.grid3,
	.grid4 {
		display: grid;
		gap: 0 2rem;
	}

	.grid3 li,
	.grid4 li {
		display: grid;
		gap: 0.4rem;
		align-content: start;
		padding-block: 1.25rem;
		border-top: 1px solid var(--color-line);
	}

	.grid3 h3,
	.grid4 h3 {
		font-family: var(--font-display);
		font-size: 1.3125rem;
		font-weight: 420;
		line-height: 1.2;
	}

	.grid3 p {
		color: var(--color-body);
	}

	/* ——— рамка габарита ——— */
	.frame {
		padding-block: var(--block-y);
	}

	.frame > .wrap {
		padding-top: var(--block-y);
		background: var(--seam);
	}

	/* три предела крупно, с размерной линией сверху, как на чертеже */
	.limits {
		display: grid;
		gap: 1.25rem;
		margin-bottom: clamp(1.75rem, 1rem + 2vw, 2.75rem);
	}

	.limits div {
		display: flex;
		flex-direction: column-reverse;
		gap: 0.4rem;
		padding-top: 1rem;
		background:
			linear-gradient(var(--color-road), var(--color-road)) 0 0 / 1px 0.7rem no-repeat,
			linear-gradient(var(--color-road), var(--color-road)) 100% 0 / 1px 0.7rem no-repeat,
			linear-gradient(var(--color-road), var(--color-road)) 0 0.35rem / 100% 1px no-repeat;
	}

	.limits dt {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.limits dd {
		display: flex;
		align-items: baseline;
		gap: 0.25rem;
		font-size: clamp(3rem, 2rem + 4vw, 5.5rem);
		font-weight: 260;
		line-height: 1;
		letter-spacing: -0.04em;
		color: var(--color-ink);
	}

	.limits small,
	.limits dd span {
		font-size: 0.32em;
		font-weight: 400;
		letter-spacing: 0;
		color: var(--color-muted);
	}

	.limits small {
		margin-right: 0.35rem;
	}

	.versus {
		display: grid;
		gap: 1rem;
	}

	.side {
		display: grid;
		gap: 0.9rem;
		align-content: start;
		padding: clamp(1.25rem, 1rem + 1.5vw, 2rem);
		border-radius: 1.25rem;
	}

	.side h3 {
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 420;
		line-height: 1.2;
	}

	.side ul {
		display: grid;
		gap: 0.6rem;
	}

	.side li {
		position: relative;
		padding-left: 1.4rem;
	}

	.side li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.6em;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
	}

	.ok {
		background: #fff;
		box-shadow: 0 20px 40px -32px rgb(3 8 30 / 0.45);
	}

	.ok li {
		color: var(--color-body);
	}

	.ok li::before {
		border: 1.5px solid var(--color-road);
	}

	.over {
		background: var(--color-navy);
		color: #fff;
	}

	.over li {
		color: var(--color-mist);
	}

	.over li::before {
		background: var(--color-beacon);
		box-shadow: 0 0 0.5rem rgb(156 192 255 / 0.8);
	}

	/* ——— шаги ——— */
	.steps {
		padding-block: var(--section-y) var(--block-y);
	}

	.seq {
		display: grid;
		gap: 0 2rem;
	}

	.seq li {
		display: grid;
		align-content: start;
		row-gap: 0.4rem;
		padding-block: 1.5rem;
	}

	/* дорога шага: пунктир с огнями, пройденные горят, текущий светится */
	.lights {
		display: flex;
		align-items: center;
		gap: 1.1rem;
		height: 1.25rem;
		margin-bottom: 0.9rem;
		background: radial-gradient(circle, var(--color-edge) 1px, transparent 1.6px) 0 50% / 6px 4px repeat-x;
	}

	.lights i {
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		border: 1.5px solid var(--color-edge);
		background: var(--color-paper);
	}

	.lights i.on {
		border-color: var(--color-road);
		background: var(--color-road);
	}

	.lights i.now {
		width: 0.95rem;
		height: 0.95rem;
		border: 0;
		background: var(--color-road);
		box-shadow:
			0 0 0 4px rgb(36 80 224 / 0.14),
			0 0 0.9rem rgb(36 80 224 / 0.55);
	}

	.seq h3 {
		font-family: var(--font-display);
		font-size: 1.3125rem;
		font-weight: 420;
		line-height: 1.2;
	}

	.seq p {
		color: var(--color-body);
	}

	/* ——— расчёт ——— */
	.price {
		padding-block: var(--block-y) var(--section-y);
	}

	.price-grid {
		display: grid;
		gap: 2rem 4rem;
		padding-top: var(--block-y);
		background: var(--seam);
	}

	.price-lead {
		display: grid;
		gap: 1rem;
		justify-items: start;
		align-content: start;
	}

	.price-lead > p {
		max-width: 30rem;
		color: var(--color-body);
	}

	.price-lead .ask {
		font-family: var(--font-display);
		font-size: 1.375rem;
		line-height: 1.3;
		color: var(--color-ink);
	}

	.price-lead .fine {
		margin-top: 0;
	}

	.factors {
		display: grid;
		align-content: start;
	}

	.factors li {
		display: grid;
		gap: 0.35rem;
		padding-block: 1.1rem;
		border-top: 1px solid var(--color-line);
	}

	.factors li:last-child {
		border-bottom: 1px solid var(--color-line);
	}

	.factors h3 {
		font-weight: 550;
		font-size: 1.0625rem;
	}

	.factors p {
		color: var(--color-body);
	}

	/* ——— ночная полоса ——— */
	.field {
		position: relative;
		padding-block: var(--section-y);
		background:
			radial-gradient(55% 90% at 85% 20%, rgb(23 58 163 / 0.7), transparent 70%),
			var(--color-night);
		color: #fff;
		overflow: clip;
	}

	.grid4 li {
		border-top-color: rgb(255 255 255 / 0.16);
	}

	.grid4 p {
		color: var(--color-mist);
	}

	.remote {
		display: grid;
		gap: 2.5rem 4rem;
		margin-top: clamp(2.5rem, 1rem + 4vw, 4.5rem);
	}

	.remote-text,
	.chain-box {
		display: grid;
		gap: 1rem;
		align-content: start;
	}

	.remote-text p,
	.chain-intro {
		max-width: 34rem;
		color: var(--color-mist);
	}

	/* цепочка видов транспорта: узлы на светящейся линии */
	.chain {
		display: grid;
		margin-top: 0.5rem;
	}

	.chain li {
		position: relative;
		display: grid;
		grid-template-columns: 1.5rem minmax(0, 1fr);
		column-gap: 1rem;
		padding-bottom: 1.5rem;
	}

	.chain li:not(.last)::before {
		content: '';
		position: absolute;
		left: calc(0.75rem - 1px);
		top: 1.1rem;
		bottom: -0.1rem;
		width: 2px;
		background: radial-gradient(circle, var(--color-beacon) 1.3px, transparent 1.9px) 50% 0 / 2px 7px repeat-y;
	}

	.node {
		grid-row: 1 / span 2;
		justify-self: center;
		width: 0.8rem;
		height: 0.8rem;
		margin-top: 0.35rem;
		border-radius: 50%;
		background: var(--color-beacon);
		box-shadow: 0 0 0.7rem rgb(156 192 255 / 0.9);
	}

	.chain li:first-child .node {
		background: transparent;
		border: 2px solid var(--color-beacon);
	}

	.chain .last .node {
		width: 1rem;
		height: 1rem;
		background: #fff;
	}

	.chain-title {
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 420;
	}

	.chain-text {
		grid-column: 2;
		color: var(--color-mist);
	}

	/* ——— сервис ——— */
	.care {
		padding-block: var(--section-y) var(--block-y);
	}

	.care-grid {
		display: grid;
		gap: 2rem 4rem;
	}

	.care-list {
		display: grid;
		margin-top: clamp(1.25rem, 1rem + 1.5vw, 2rem);
	}

	.care-list li {
		display: grid;
		gap: 0.35rem;
		padding-block: 1.1rem;
		border-top: 1px solid var(--color-line);
	}

	.care-list h3 {
		font-family: var(--font-display);
		font-size: 1.3125rem;
		font-weight: 420;
	}

	.care-list p {
		max-width: 36rem;
		color: var(--color-body);
	}

	.space {
		display: grid;
		gap: 1rem;
		align-content: start;
		padding: clamp(1.5rem, 1rem + 2vw, 2.5rem);
		border-radius: 1.5rem;
		background:
			radial-gradient(70% 90% at 100% 0%, rgb(36 80 224 / 0.35), transparent 70%),
			var(--color-navy);
		color: #fff;
	}

	.space > p {
		color: var(--color-mist);
	}

	.space ul {
		display: grid;
		gap: 0.6rem;
		margin-top: 0.25rem;
	}

	.space li {
		position: relative;
		padding-left: 1.4rem;
		color: #fff;
	}

	.space li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.6em;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--color-beacon);
		box-shadow: 0 0 0.5rem rgb(156 192 255 / 0.8);
	}

	/* ——— раскладка ——— */
	@media (max-width: 47.99rem) {
		/* на телефоне перечень услуг листается вбок над схемой */
		.tabs {
			grid-auto-flow: column;
			grid-auto-columns: minmax(14rem, 80%);
			overflow-x: auto;
			margin-inline: calc(-1 * clamp(1rem, 4vw, 4.5rem));
			padding-inline: clamp(1rem, 4vw, 4.5rem);
			scroll-snap-type: x mandatory;
			scrollbar-width: none;
		}

		.tab {
			scroll-snap-align: start;
			box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.14);
		}

		.tab[aria-selected='true'] {
			box-shadow:
				inset 0 -3px 0 var(--color-beacon),
				inset 0 0 0 1px rgb(255 255 255 / 0.22);
		}

		.index {
			display: contents;
		}

		.also {
			order: 3;
		}

		.panel-foot .btn {
			flex: 1 1 100%;
		}
	}

	@media (min-width: 48rem) {
		.grid3 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.grid4 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.limits {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 2rem;
		}

		.versus {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.seq {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.sheet {
			grid-template-columns: minmax(0, 17rem) minmax(0, 1fr);
		}
	}

	@media (min-width: 64rem) {
		.head {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			align-items: end;
			column-gap: 3rem;
		}

		.head .limits {
			margin-top: 0;
		}

		.head .limits dd {
			font-size: clamp(3rem, 1rem + 3.5vw, 4.75rem);
		}

		.sheet {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			gap: 2rem;
		}

		.grid3,
		.seq {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}

		.grid4 {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.price-grid,
		.remote {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}

		.care-grid {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			align-items: start;
		}
	}
</style>
