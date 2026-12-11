<script lang="ts">
	import { url } from '#lib/url.ts';
	/*
	  «Межгород» как ночная трасса.
	  Первый экран: расстояния от Москвы огнями дороги, длина строки честно по километрам.
	  «Как выбрать перевозку»: машины в одном масштабе на одной сцене, переключение вкладками,
	  у каждой цифры кузова и цена за километр.
	  Стоимость записана формулой из четырёх слагаемых, шаги работы стоят на линии маршрута,
	  условия собраны в ночную полосу с главной цифрой: страхование на 15 млн ₽.
	  Тексты берутся из divisions.ts и services.ts по заголовкам разделов.
	*/
	import PageHero from '#lib/components/PageHero.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import FleetStrip from '#lib/components/FleetStrip.svelte';
	import { mezhgorodShots } from '#lib/content/fleet.ts';
	import { nbsp, tel } from '#lib/format.ts';
	import { vehicles, ru } from '#lib/vehicles.ts';
	import type { Division, Section, Spec, VehicleId } from '#lib/content/types.ts';

	type Service = { path: string; title: string; note: string; vehicle?: VehicleId; specs: Spec[] };
	let { d, services }: { d: Division; services: Service[] } = $props();

	type Of<T extends Section['type']> = Extract<Section, { type: T }>;
	/** Раздел по заголовку. Если текст переименуют, страница упадёт при сборке, а не покажет пустой блок. */
	function sec<T extends Section['type']>(title: string, type: T): Of<T> {
		const s = d.sections.find((x) => x.title === title && x.type === type);
		if (!s) throw new Error(`Межгород: нет раздела «${title}»`);
		return s as Of<T>;
	}

	const choose = $derived(sec('Как выбрать перевозку', 'list'));
	const steps = $derived(sec('Как начинаем работу', 'steps'));
	const perks = $derived(sec('Что вы получаете', 'list'));
	const cost = $derived(sec('Из чего складывается стоимость', 'list'));
	const terms = $derived(sec('Условия работы', 'list'));
	const geo = $derived(sec('География', 'text'));

	/* ——— расстояния от Москвы, по автодорогам, округлены ——— */
	const ROUTES = [
		{ city: 'Санкт-Петербург', km: 705 },
		{ city: 'Минск', km: 715 },
		{ city: 'Казань', km: 815 },
		{ city: 'Ростов-на-Дону', km: 1070 },
		{ city: 'Екатеринбург', km: 1790 },
		{ city: 'Новосибирск', km: 3300 },
		{ city: 'Владивосток', km: 9200 }
	];
	const MAX_KM = 9200;
	const km = (n: number) => n.toLocaleString('ru-RU');

	/* ——— машины: вкладки и сцена ——— */
	const fleet = $derived(
		services.map((s) => {
			const item = choose.items.find((i) => i.title === s.title);
			const price = s.specs.find((x) => x.label === 'Стоимость')?.value;
			const v = s.vehicle ? vehicles[s.vehicle] : null;
			return {
				...s,
				text: item?.text ?? s.note,
				price,
				facts: s.specs.filter((x) => x.label !== 'Стоимость').slice(0, 3),
				body: v?.body ? `кузов ${ru(v.body.l)} м` : undefined
			};
		})
	);
	let active = $state(0);
	let tabEls: HTMLButtonElement[] = $state([]);

	function onKey(e: KeyboardEvent) {
		const n = fleet.length;
		let next = active;
		if (e.key === 'ArrowRight') next = (active + 1) % n;
		else if (e.key === 'ArrowLeft') next = (active - 1 + n) % n;
		else if (e.key === 'Home') next = 0;
		else if (e.key === 'End') next = n - 1;
		else return;
		e.preventDefault();
		active = next;
		tabEls[next]?.focus();
	}

	/** Цены «от … ₽/км» по машинам: ориентир рядом с формулой стоимости. */
	const prices = $derived(fleet.filter((f) => f.price).map((f) => ({ title: f.title, price: f.price! })));

	/* ——— формула: короткое слагаемое крупно, пояснение мелко ——— */
	const terms4 = $derived(
		cost.items.map((i) => {
			const t = i.text.replace(/\.$/, '');
			const [head, tail] = t.split(/:\s*/);
			return { head, tail };
		})
	);

	/* ——— условия: страхование вынесено крупной цифрой ——— */
	const insurance = $derived(terms.items.find((i) => /млн/.test(i.text)));
	const insuranceSum = $derived(insurance?.text.match(/\d[\d\s,]*\s*млн\s*₽/)?.[0].replace(/\s+/g, ' ') ?? '');
	const restTerms = $derived(terms.items.filter((i) => i !== insurance));
</script>

<PageHero title={d.title} lead={d.lead} sign={{ id: d.id, label: d.sign }} tone={d.id}>
	{#snippet aside()}
		<figure class="reach">
			<p class="reach-head"><span class="from">Москва</span><span>до города по трассе</span></p>
			<ol>
				{#each ROUTES as r, i (r.city)}
					<li style:--i={i} style:--len={Math.max(r.km / MAX_KM, 0.06)}>
						<span class="city">{r.city}</span>
						<span class="road" aria-hidden="true"></span>
						<span class="km nums">{km(r.km)}<small> км</small></span>
					</li>
				{/each}
			</ol>
		</figure>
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

<!-- машины в одном масштабе -->
{#snippet fleetTabs()}
	<div class="tabs" role="tablist" aria-label="Транспорт">
		{#each fleet as f, i (f.path)}
			<button
				bind:this={tabEls[i]}
				type="button"
				role="tab"
				id="tab-{i}"
				class="tab"
				aria-selected={active === i}
				aria-controls="panel-{i}"
				tabindex={active === i ? 0 : -1}
				onclick={() => (active = i)}
				onkeydown={onKey}
			>
				{f.title}
			</button>
		{/each}
	</div>
{/snippet}

<section class="fleet" aria-labelledby="fleet-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="fleet-title">{choose.title}</h2>
			<!-- без вводного текста вкладки встают в строку заголовка, чтобы справа не оставалось пустоты -->
			{#if choose.intro}<p>{nbsp(choose.intro)}</p>{:else}{@render fleetTabs()}{/if}
		</header>

		{#if choose.intro}{@render fleetTabs()}{/if}

		<div class="stage">
			{#each fleet as f, i (f.path)}
				<div
					class="panel"
					class:on={active === i}
					role="tabpanel"
					id="panel-{i}"
					aria-labelledby="tab-{i}"
					inert={active !== i}
				>
					{#if f.vehicle}
						<div class="rig" aria-hidden="true">
							<Vehicle id={f.vehicle} bodyLabel={f.body} />
						</div>
					{/if}
					<div class="panel-info" class:solo={!f.facts.length && !f.price}>
						<div class="panel-text">
							<h3 class="display">{f.title}</h3>
							<p>{nbsp(f.text)}</p>
							<a class="link more" href={url(`/${f.path}`)}>Подробнее: {f.title.toLowerCase()}</a>
						</div>
						{#if f.facts.length || f.price}
						<dl class="facts nums">
							{#each f.facts as s (s.label)}
								<div><dt>{s.label}</dt><dd class="display">{s.value}</dd></div>
							{/each}
							{#if f.price}
								<div class="price"><dt>Стоимость</dt><dd class="display">{f.price}</dd></div>
							{/if}
						</dl>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</div>
</section>

<!-- стоянка: настоящие машины автопарка в один ряд -->
<section class="lot-section">
	<FleetStrip shots={mezhgorodShots} title="Наши еврофуры" label="Фото еврофур Трансофф" />
</section>

<!-- стоимость формулой -->
<section class="cost" aria-labelledby="cost-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="cost-title">{cost.title}</h2>
			{#if cost.intro}<p>{nbsp(cost.intro)}</p>{/if}
		</header>

		<ol class="formula">
			{#each terms4 as t, i (t.head)}
				<li>
					{#if i > 0}<span class="op" aria-hidden="true">+</span>{/if}
					<span class="term display">{t.head}</span>
					{#if t.tail}<span class="tail">{t.tail}</span>{/if}
				</li>
			{/each}
			<li class="sum">
				<span class="op" aria-hidden="true">=</span>
				<span class="term display">ставка под ваш рейс</span>
			</li>
		</ol>

		<div class="cost-foot">
			{#if prices.length}
				<dl class="prices nums">
					{#each prices as p (p.title)}
						<div><dt>{p.title}</dt><dd>{p.price}</dd></div>
					{/each}
				</dl>
			{/if}
			<a class="btn btn-primary" href="#raschet">Рассчитать перевозку</a>
		</div>
	</div>
</section>

<!-- шаги на линии маршрута -->
<section class="steps" aria-labelledby="steps-title">
	<div class="wrap">
		<header class="head">
			<h2 class="display h-section" id="steps-title">{steps.title}</h2>
			{#if steps.intro}<p>{nbsp(steps.intro)}</p>{/if}
		</header>
		<ol class="route">
			{#each steps.items as s, i (s.title)}
				<li class:start={i === 0} class:end={i === steps.items.length - 1} style:--i={i}>
					<span class="mark" aria-hidden="true">
						{#if i === steps.items.length - 1}
							<svg viewBox="0 0 20 26"><path d="M10 25s8-8.2 8-14.2A8 8 0 0 0 2 10.8C2 16.8 10 25 10 25Z" /><circle cx="10" cy="10.5" r="3" /></svg>
						{/if}
					</span>
					<h3>{s.title}</h3>
					<p>{nbsp(s.text)}</p>
				</li>
			{/each}
		</ol>

		<div class="perks">
			<h2 class="display h-block">{perks.title}</h2>
			<ul>
				{#each perks.items as p (p.text)}
					<li>
						{#if p.title}<h3>{p.title}</h3>{/if}
						<p>{nbsp(p.text)}</p>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<!-- условия: ночная полоса -->
<section class="terms on-dark" aria-labelledby="terms-title">
	<div class="wrap terms-grid">
		<div class="terms-lead">
			<h2 class="display h-section" id="terms-title">{terms.title}</h2>
			{#if insurance && insuranceSum}
				<p class="big display nums">{insuranceSum}</p>
				<p class="big-note">{nbsp(insurance.text)}</p>
			{/if}
		</div>
		<ul class="terms-list">
			{#each restTerms as t (t.text)}
				<li>
					{#if t.title}<h3>{t.title}</h3>{/if}
					<p>{nbsp(t.text)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- география -->
<section class="geo" aria-labelledby="geo-title">
	<div class="wrap geo-grid">
		<h2 class="display h-block" id="geo-title">{geo.title}</h2>
		<div class="geo-text">
			{#each geo.paragraphs as p, i (i)}
				<p class:first={i === 0}>{nbsp(p)}</p>
			{/each}
		</div>
	</div>
</section>

<style>
	/* лента фото между блоками: сверху отступ даёт предыдущий блок */
	.lot-section {
		padding-bottom: clamp(2.5rem, 2rem + 2vw, 4rem);
	}

	/* ——— первый экран ——— */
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

	/* расстояния: строка огней, длина по километрам */
	.reach {
		display: grid;
		gap: 1rem;
		width: 100%;
		max-width: 34rem;
		margin-left: auto;
	}

	.reach-head {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.875rem;
		color: var(--color-haze);
	}

	.from {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font-family: var(--font-display);
		font-size: 1.125rem;
		font-weight: 450;
		color: #fff;
	}

	/* точка отправления: кольцо, как на карте маршрута */
	.from::before {
		content: '';
		width: 0.75rem;
		height: 0.75rem;
		border: 0.15rem solid var(--color-beacon);
		border-radius: 50%;
		box-shadow: 0 0 0.6rem rgb(156 192 255 / 0.8);
	}

	.reach ol {
		display: grid;
		gap: 0.15rem;
	}

	.reach li {
		display: grid;
		grid-template-columns: 8.5rem minmax(0, 1fr) 4.75rem;
		align-items: center;
		gap: 0.9rem;
		min-height: 2.25rem;
	}

	.city {
		font-size: 0.9375rem;
		color: var(--color-mist);
		white-space: nowrap;
	}

	.road {
		height: 6px;
		width: calc(var(--len) * 100%);
		background: radial-gradient(circle, var(--color-beacon) 1.6px, transparent 2.2px) 0 50% / 7px 6px repeat-x;
		filter: drop-shadow(0 0 0.25rem rgb(156 192 255 / 0.75));
		transform-origin: left;
	}

	/* последняя строка: самая длинная дорога горит ярче всех */
	.reach li:last-child .road {
		background-image: radial-gradient(circle, #fff 1.4px, transparent 2px);
		filter: drop-shadow(0 0 0.4rem rgb(156 192 255 / 0.95));
	}

	.km {
		justify-self: end;
		font-family: var(--font-display);
		font-size: 1.125rem;
		white-space: nowrap;
	}

	.km small {
		font-size: 0.75em;
		color: var(--color-haze);
	}

	/* дороги проводятся от Москвы одна за другой, один раз при загрузке */
	@media (prefers-reduced-motion: no-preference) {
		.road {
			animation: draw 1100ms var(--ease-expo) both;
			animation-delay: calc(400ms + var(--i) * 110ms);
		}
	}

	@keyframes draw {
		from {
			transform: scaleX(0);
			opacity: 0.3;
		}
	}

	/* ——— общие заголовки разделов ——— */
	.head {
		display: grid;
		gap: 1rem;
		margin-bottom: clamp(1.75rem, 1rem + 2.5vw, 3rem);
	}

	.head p {
		max-width: 40rem;
		color: var(--color-body);
		font-size: 1.0625rem;
	}

	/* ——— машины ——— */
	.fleet {
		padding-block: var(--section-y) var(--block-y);
	}

	.tabs {
		display: flex;
		gap: 0.25rem;
		width: max-content;
		max-width: 100%;
		overflow-x: auto;
		padding: 0.3rem;
		border-radius: 999px;
		background: var(--color-fog);
		scrollbar-width: none;
	}

	.tab {
		flex: none;
		min-height: 2.75rem;
		padding: 0 1.25rem;
		border-radius: 999px;
		font-weight: 500;
		color: var(--color-muted);
		white-space: nowrap;
		transition:
			background-color 200ms var(--ease-out),
			color 200ms var(--ease-out),
			box-shadow 200ms var(--ease-out);
	}

	.tab[aria-selected='true'] {
		background: #fff;
		color: var(--color-ink);
		box-shadow: 0 6px 16px -10px rgb(3 8 30 / 0.45);
	}

	.tab:not(:disabled):active {
		scale: 0.96;
	}

	@media (hover: hover) {
		.tab[aria-selected='false']:hover {
			color: var(--color-ink);
		}
	}

	/* все панели в одной ячейке: высота сцены не прыгает при переключении */
	.stage {
		display: grid;
		margin-top: 1.25rem;
		padding: clamp(1.25rem, 1rem + 2vw, 2.75rem);
		border-radius: 1.75rem;
		background:
			radial-gradient(60% 80% at 50% 0%, rgb(36 80 224 / 0.07), transparent 70%),
			#fff;
		box-shadow: 0 30px 60px -45px rgb(3 8 30 / 0.5);
	}

	.panel {
		grid-area: 1 / 1;
		display: grid;
		gap: clamp(1.5rem, 1rem + 2vw, 2.5rem);
		align-content: start;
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

	/* сцена 20,6 м по ширине: еврофура почти во всю сцену, газель втрое короче */
	.rig {
		width: 100%;
		max-width: 60rem;
		color: var(--color-ink);
		--vehicle-fill: #fff;
	}

	/* машина въезжает на сцену слева, как на эстакаду */
	@media (prefers-reduced-motion: no-preference) {
		.panel .rig {
			transition: translate 450ms var(--ease-expo);
			translate: -1.5rem 0;
		}

		.panel.on .rig {
			translate: 0 0;
		}
	}

	.panel-info {
		display: grid;
		gap: 1.5rem;
	}

	.panel-text {
		display: grid;
		gap: 0.6rem;
		align-content: start;
		justify-items: start;
	}

	.panel-text h3 {
		font-size: clamp(1.75rem, 1.4rem + 1.4vw, 2.6rem);
	}

	.panel-text p {
		max-width: 30rem;
		color: var(--color-body);
	}

	.more {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 500;
		color: var(--color-road);
	}

	.facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.25rem 1.5rem;
		align-content: start;
	}

	.facts div {
		display: flex;
		flex-direction: column-reverse;
		gap: 0.25rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--color-line);
	}

	.facts dt {
		font-size: 0.8125rem;
		line-height: 1.35;
		color: var(--color-muted);
	}

	.facts dd {
		font-size: clamp(1.3rem, 1.1rem + 0.7vw, 1.75rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.facts .price {
		border-top-color: var(--color-road);
	}

	.facts .price dd {
		color: var(--color-road);
	}

	/* ——— стоимость ——— */
	.cost {
		padding-block: var(--block-y);
	}

	.cost .wrap {
		padding-top: var(--block-y);
		background: var(--seam);
	}

	.formula {
		display: grid;
		gap: 0.25rem;
	}

	.formula li {
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr);
		align-items: baseline;
		column-gap: 0.5rem;
		padding-block: 0.9rem;
		border-bottom: 1px solid var(--color-line);
	}

	.op {
		grid-column: 1;
		font-family: var(--font-display);
		font-size: clamp(1.5rem, 1.2rem + 1vw, 2.25rem);
		font-weight: 300;
		line-height: 1;
		color: var(--color-road);
	}

	.term {
		grid-column: 2;
		font-size: clamp(1.5rem, 1.2rem + 1vw, 2.25rem);
		font-weight: 330;
		line-height: 1.1;
	}

	.tail {
		grid-column: 2;
		margin-top: 0.35rem;
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	.formula .sum {
		border-bottom: 0;
	}

	.sum .term {
		color: var(--color-road);
	}

	.cost-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1.25rem 2rem;
		margin-top: clamp(1.5rem, 1rem + 1.5vw, 2.25rem);
		padding: clamp(1.25rem, 1rem + 1vw, 1.75rem);
		border-radius: 1.25rem;
		background: var(--color-fog);
	}

	.prices {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 2rem;
	}

	.prices div {
		display: flex;
		flex-direction: column-reverse;
	}

	.prices dt {
		font-size: 0.8125rem;
		color: var(--color-muted);
	}

	.prices dd {
		font-family: var(--font-display);
		font-size: 1.375rem;
		line-height: 1.15;
	}

	/* ——— шаги ——— */
	.steps {
		padding-block: var(--block-y) var(--section-y);
	}

	.steps .wrap {
		padding-top: var(--block-y);
		background: var(--seam);
	}

	.route {
		--lit: var(--color-road);
		display: grid;
		view-timeline: --route block;
	}

	.route li {
		position: relative;
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		column-gap: 1rem;
		row-gap: 0.3rem;
		padding-bottom: 1.75rem;
	}

	.route h3,
	.route p {
		grid-column: 2;
	}

	.route h3 {
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 450;
		line-height: 1.2;
	}

	.route p {
		max-width: 22rem;
		color: var(--color-body);
	}

	/* линия к следующей остановке: на телефоне вниз, на ПК вправо */
	.route li:not(.end)::before {
		content: '';
		position: absolute;
		left: calc(1rem - 1px);
		top: 1.6rem;
		bottom: -0.2rem;
		width: 2px;
		background: var(--lit);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.45);
	}

	.mark {
		grid-row: 1 / span 2;
		justify-self: center;
		width: 0.85rem;
		height: 0.85rem;
		margin-top: 0.5rem;
		border-radius: 50%;
		background: var(--lit);
		box-shadow:
			0 0 0 0.3rem rgb(36 80 224 / 0.14),
			0 0 0.75rem rgb(36 80 224 / 0.5);
	}

	.start .mark {
		width: 1.15rem;
		height: 1.15rem;
		margin-top: 0.35rem;
		border: 0.2rem solid var(--lit);
		background: var(--color-paper);
	}

	.end .mark {
		width: 1.3rem;
		height: auto;
		margin-top: 0;
		border-radius: 0;
		background: none;
		box-shadow: none;
		filter: drop-shadow(0 0 0.4rem rgb(36 80 224 / 0.5));
	}

	.end svg {
		display: block;
		width: 100%;
		fill: var(--lit);
	}

	.end circle {
		fill: #fff;
	}

	/* при прокрутке линия маршрута проводится от первой остановки к последней */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			.route li:not(.end)::before {
				animation: grow linear both;
				animation-timeline: --route;
				animation-range: cover calc(20% + var(--i) * 12%) cover calc(32% + var(--i) * 12%);
			}
		}
	}

	@keyframes grow {
		from {
			scale: 1 0;
		}
	}

	.route li::before {
		transform-origin: top left;
	}

	.perks {
		display: grid;
		gap: 1.25rem;
		margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
		padding-top: var(--block-y);
		background: var(--seam);
	}

	.perks ul {
		display: grid;
		gap: 0 2rem;
	}

	.perks li {
		display: grid;
		gap: 0.35rem;
		align-content: start;
		padding-block: 1.1rem;
		border-top: 1px solid var(--color-line);
	}

	.perks h3 {
		font-weight: 550;
		font-size: 1.0625rem;
	}

	.perks p {
		color: var(--color-body);
	}

	/* ——— условия ——— */
	.terms {
		position: relative;
		padding-block: var(--section-y);
		background:
			radial-gradient(55% 100% at 15% 30%, rgb(23 58 163 / 0.65), transparent 70%),
			var(--color-night);
		color: #fff;
		overflow: clip;
	}

	.terms-grid {
		display: grid;
		gap: clamp(2rem, 1rem + 3vw, 4rem);
	}

	.terms-lead {
		display: grid;
		gap: 1rem;
		align-content: start;
	}

	.big {
		margin-top: 0.75rem;
		font-size: clamp(3.5rem, 2rem + 6vw, 7.5rem);
		font-weight: 250;
		line-height: 0.95;
		letter-spacing: -0.04em;
		white-space: nowrap;
		text-shadow: 0 0 3rem rgb(127 176 255 / 0.45);
	}

	.big-note {
		max-width: 24rem;
		color: var(--color-mist);
	}

	.terms-list {
		display: grid;
		align-content: start;
	}

	.terms-list li {
		display: grid;
		gap: 0.35rem;
		padding-block: 1.25rem;
		border-top: 1px solid rgb(255 255 255 / 0.14);
	}

	.terms-list h3 {
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 400;
	}

	.terms-list p {
		color: var(--color-mist);
	}

	/* ——— география ——— */
	.geo {
		padding-block: var(--section-y);
	}

	.geo-grid {
		display: grid;
		gap: 1rem 3rem;
	}

	.geo-text {
		display: grid;
		gap: 1em;
		max-width: 46rem;
		color: var(--color-body);
	}

	.geo-text .first {
		font-family: var(--font-display);
		font-size: clamp(1.375rem, 1.15rem + 0.9vw, 1.875rem);
		font-weight: 330;
		line-height: 1.3;
		color: var(--color-ink);
	}

	/* ——— узкие экраны ——— */
	@media (max-width: 29.99rem) {
		.reach li {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-areas: 'city km' 'road road';
			row-gap: 0.35rem;
			min-height: 0;
			padding-block: 0.3rem;
		}

		.city {
			grid-area: city;
		}

		.km {
			grid-area: km;
		}

		.road {
			grid-area: road;
		}

		.tabs {
			width: auto;
			margin-inline: calc(-1 * clamp(1rem, 4vw, 4.5rem));
			padding-inline: clamp(1rem, 4vw, 4.5rem);
			border-radius: 0;
			background: none;
		}

		.tab {
			background: var(--color-fog);
		}

		.tab[aria-selected='true'] {
			background: var(--color-ink);
			color: #fff;
		}

		.cost-foot .btn {
			flex: 1 1 100%;
		}
	}

	@media (min-width: 48rem) {
		.facts {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.perks ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 64rem) {
		.head {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			align-items: end;
			column-gap: 3rem;
		}

		/* вкладки в строке заголовка только на широком экране, иначе они не помещаются */
		.head .tabs {
			grid-column: 1 / -1;
			margin-top: 0.75rem;
		}
	}

	@media (min-width: 80rem) {
		.head .tabs {
			grid-column: auto;
			justify-self: end;
			margin-top: 0;
		}

		.panel-info {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			column-gap: 3rem;
			align-items: start;
		}

		.facts {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.panel-info.solo {
			grid-template-columns: minmax(0, 1fr);
		}

		/* шаги в строку: линия идёт вправо к следующей остановке */
		.route {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			column-gap: 2rem;
		}

		.route li {
			grid-template-columns: 1fr;
			grid-template-rows: 2rem auto 1fr;
			row-gap: 0.75rem;
			padding-bottom: 0;
		}

		.route h3,
		.route p {
			grid-column: 1;
		}

		.mark {
			grid-row: 1;
			justify-self: start;
			align-self: center;
			margin-top: 0;
		}

		.start .mark,
		.end .mark {
			margin-top: 0;
		}

		.route li:not(.end)::before {
			left: 1.6rem;
			right: -1.6rem;
			top: calc(1rem - 1px);
			bottom: auto;
			width: auto;
			height: 2px;
		}

		@supports (animation-timeline: view()) {
			@media (prefers-reduced-motion: no-preference) {
				.route li:not(.end)::before {
					animation-name: grow-x;
				}
			}
		}

		.perks {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			column-gap: 3rem;
		}

		.terms-grid {
			grid-template-columns: minmax(0, 6fr) minmax(0, 6fr);
			align-items: end;
		}

		.geo-grid {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}
	}

	/* формула в строку только там, где «дополнительные» помещается в ячейку */
	@media (min-width: 80rem) {
		/* формула в строку: слагаемые через плюс, итог справа */
		.formula {
			grid-template-columns: repeat(5, minmax(0, 1fr));
			gap: 0;
			border-block: 1px solid var(--color-line);
		}

		.formula li {
			grid-template-columns: 1fr;
			grid-template-rows: auto auto 1fr;
			align-content: start;
			row-gap: 0.5rem;
			padding: 1.5rem 1.25rem 1.75rem;
			border-bottom: 0;
		}

		.formula li + li {
			border-left: 1px solid var(--color-line);
		}

		.op,
		.term,
		.tail {
			grid-column: 1;
		}

		.op {
			min-height: 1em;
		}

		.formula li:first-child .op {
			visibility: hidden;
		}

		.sum {
			background: rgb(36 80 224 / 0.06);
		}
	}

	@keyframes grow-x {
		from {
			scale: 0 1;
		}
	}

	@media (max-width: 63.99rem) {
		.reach {
			margin-left: 0;
		}
	}
</style>
