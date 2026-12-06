<script lang="ts">
	import { url } from '#lib/url.ts';
	/*
	  Контакты: страница одного жеста.
	  Первый экран — сам номер общей линии, крупно, как вывеска; цифры зажигаются по очереди,
	  как огни на карте (один раз при загрузке, без анимации при «уменьшить движение»).
	  Рядом два действия: позвонить и скопировать номер (с компьютера звонить неудобно).
	  Ниже справочник прямых линий: направление, кто ответит, телефон, почта, мессенджеры.
	  Внизу ночная полоса с адресом офиса и путём от метро.
	*/
	import Seo from '#lib/components/Seo.svelte';
	import { tel } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const c = $derived(data.nav.company);

	type Line = {
		id: string;
		sign?: { id: string; label: string; href: string };
		title?: string;
		role: string;
		phone: string;
		phoneHref: string;
		email?: string;
		messengers: { label: string; href: string }[];
	};

	/** Справочник: направления со своими логистами, «Город» через общую линию, отдел продаж. */
	const directory = $derived.by<Line[]>(() => {
		const rows: Line[] = data.nav.divisions.map((d) => ({
			id: d.id,
			sign: { id: d.id, label: d.sign, href: `/${d.path}` },
			role: d.phone ? 'Логисты направления' : 'Через общую линию',
			phone: d.phone ?? c.phone,
			phoneHref: d.phone ? tel(d.phone) : c.phoneHref,
			email: d.email ?? c.email,
			messengers: d.messengers ?? []
		}));
		rows.push({
			id: 'sales',
			title: 'Отдел продаж',
			role: 'Руководитель отдела',
			phone: c.sales.phone,
			phoneHref: c.sales.phoneHref,
			messengers: []
		});
		return rows;
	});

	/** Номер на первом экране: каждая цифра отдельной лампой. */
	const digits = $derived([...c.phone]);

	/** Адрес: «Москва, 3-я улица Ямского Поля, 2, корп. 13, БЦ «Ямское Поле»». */
	const place = $derived.by(() => {
		const parts = c.address.split(',').map((s) => s.trim());
		return {
			city: parts[0],
			street: parts[1],
			/* «2, корп. 13» не разрывается между строками */
			house: [parts[2], parts[3]].filter(Boolean).join(', ').replace(/\s+/g, ' '),
			building: parts.slice(4).join(', ')
		};
	});
	const mapHref = $derived(`https://yandex.ru/maps/?text=${encodeURIComponent(c.address)}`);

	/** Что скопировано последним: на две секунды кнопка говорит «скопирован». */
	let copied = $state<'' | 'phone' | 'email' | 'address'>('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy(what: 'phone' | 'email' | 'address', text: string) {
		let ok = false;
		try {
			await navigator.clipboard.writeText(text);
			ok = true;
		} catch {
			ok = copyFallback(text);
		}
		if (!ok) return;
		copied = what;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = ''), 2000);
	}

	/** Старые браузеры и окна без доступа к буферу: копируем через скрытое поле. */
	function copyFallback(text: string) {
		const area = document.createElement('textarea');
		area.value = text;
		area.setAttribute('readonly', '');
		area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
		document.body.append(area);
		area.select();
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {
			ok = false;
		}
		area.remove();
		return ok;
	}
</script>

<Seo
	title="Контакты Трансофф — телефоны, почта, адрес офиса"
	description="Контакты транспортной компании Трансофф: общая линия 8 (800) 201-77-89, прямые телефоны логистов по направлениям, офис в Москве у метро Белорусская."
/>

{#snippet copyIcon()}
	<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="6.5" y="6.5" width="10" height="10" rx="2" /><path d="M13.5 6.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v7A1.5 1.5 0 0 0 5 13.5h1.5" /></svg>
{/snippet}

{#snippet doneIcon()}
	<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8" /></svg>
{/snippet}

<!-- первый экран: номер как вывеска -->
<section class="hero on-dark" aria-labelledby="hero-title">
	<div class="wrap hero-grid">
		<div class="intro">
			<h1 class="display" id="hero-title">Контакты</h1>
			<p class="lead">
				Расскажите, что и куда нужно отвезти. Логист подберёт машину, посчитает ставку и останется на
				связи до выгрузки.
			</p>
		</div>

		<div class="line">
			<p class="line-label"><span class="lamp" aria-hidden="true"></span>Общая линия, любые заявки</p>
			<a class="number display nums" href={c.phoneHref} aria-label="Позвонить: {c.phone}">
				{#each digits as ch, i (i)}<span class:gap={ch === ' '} style:--i={i}>{ch}</span>{/each}
			</a>
			<p class="line-note">Звонок по России бесплатный</p>

			<div class="actions">
				<a class="btn btn-light" href={c.phoneHref}>Позвонить</a>
				<button class="btn btn-ghost copy" type="button" onclick={() => copy('phone', c.phone)}>
					{#if copied === 'phone'}{@render doneIcon()}Номер скопирован{:else}{@render copyIcon()}Скопировать номер{/if}
				</button>
			</div>

			<p class="mailline">
				<span>Или напишите:</span>
				<a class="link" href="mailto:{c.email}">{c.email}</a>
				<button class="mini" type="button" onclick={() => copy('email', c.email)} aria-label="Скопировать почту {c.email}">
					{#if copied === 'email'}{@render doneIcon()}{:else}{@render copyIcon()}{/if}
				</button>
			</p>
		</div>
	</div>
</section>

<!-- прямые линии -->
<section class="direct" aria-labelledby="direct-title">
	<div class="wrap">
		<header class="direct-head">
			<h2 class="display h-section" id="direct-title">Прямые линии</h2>
			<p>Если направление уже понятно, звоните логистам напрямую: так ответят быстрее.</p>
		</header>

		<ul class="rows">
			{#each directory as row (row.id)}
				<li class="row">
					<div class="who">
						{#if row.sign}
							<a class="sign sign-on-light sign-{row.sign.id}" href={url(row.sign.href)}>{row.sign.label}</a>
						{:else}
							<span class="who-title display">{row.title}</span>
						{/if}
						<span class="role">{row.role}</span>
					</div>
					<a class="phone display nums" href={row.phoneHref}>{row.phone}</a>
					<div class="reach">
						{#if row.email}<a class="link" href="mailto:{row.email}">{row.email}</a>{/if}
						{#if row.messengers.length}
							<span class="chips">
								{#each row.messengers as m (m.href)}
									<a class="chip" href={m.href} target="_blank" rel="noopener">{m.label}</a>
								{/each}
							</span>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- офис -->
<section class="office on-dark" aria-labelledby="office-title">
	<div class="wrap office-grid">
		<div class="office-text">
			<h2 class="h-label" id="office-title">Офис в Москве</h2>
			<address>
				<span class="street display">{place.street}, {place.house}</span>
				<span class="building">{place.city}, {place.building}</span>
			</address>
			<div class="actions">
				<a class="btn btn-light" href={mapHref} target="_blank" rel="noopener">Маршрут в Яндекс Картах</a>
				<button class="btn btn-ghost copy" type="button" onclick={() => copy('address', c.address)}>
					{#if copied === 'address'}{@render doneIcon()}Адрес скопирован{:else}{@render copyIcon()}Скопировать адрес{/if}
				</button>
			</div>
		</div>

		<!-- путь от метро до офиса: станция, огни дороги, метка назначения -->
		<figure class="walk">
			<ol>
				<li class="from"><span class="m" aria-hidden="true">М</span><span><small>Метро</small>{c.metro.replace('м. ', '')}</span></li>
				<li class="road" aria-hidden="true"></li>
				<li class="to">
					<svg viewBox="0 0 20 26" aria-hidden="true"><path d="M10 25s8-8.2 8-14.2A8 8 0 0 0 2 10.8C2 16.8 10 25 10 25Z" /><circle cx="10" cy="10.5" r="3" /></svg>
					<span><small>Офис</small>{place.building}</span>
				</li>
			</ol>
		</figure>

		<div class="socials">
			<span>Мы в соцсетях</span>
			<span class="chips">
				{#each c.socials as s (s.href)}
					<a class="chip chip-dark" href={s.href} target="_blank" rel="noopener">{s.label}</a>
				{/each}
			</span>
		</div>
	</div>
</section>

<p class="sr-only" role="status">
	{copied === 'phone' ? 'Номер скопирован' : copied === 'email' ? 'Почта скопирована' : copied === 'address' ? 'Адрес скопирован' : ''}
</p>

<style>
	/* ——— первый экран ——— */
	.hero {
		position: relative;
		isolation: isolate;
		overflow: clip;
		padding-block: 8rem var(--section-y);
		background:
			radial-gradient(60% 90% at 78% 70%, rgb(36 80 224 / 0.35), transparent 70%),
			radial-gradient(70% 110% at 95% 0%, #173aa3 0%, #0c215f 45%, transparent 80%),
			var(--color-night);
		color: #fff;
	}

	/* сетка огней уходит в темноту к тексту */
	.hero::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0;
		background-image: radial-gradient(circle, rgb(127 176 255 / 0.4) 1.1px, transparent 1.7px);
		background-size: 12px 12px;
		mask-image: radial-gradient(50% 70% at 85% 60%, #000 0%, transparent 100%);
	}

	.hero-grid {
		display: grid;
		gap: clamp(2.5rem, 1rem + 5vw, 5rem);
	}

	.intro {
		display: grid;
		gap: 1.25rem;
		align-content: start;
	}

	h1 {
		font-size: clamp(2.4rem, 1.4rem + 3.6vw, 5.25rem);
	}

	.intro .lead {
		max-width: 30rem;
		color: var(--color-mist);
	}

	/* размер номера считается от ширины колонки, поэтому он всегда в одну строку */
	.line {
		display: grid;
		justify-items: start;
		min-width: 0;
		container-type: inline-size;
	}

	.line-label {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.9375rem;
		color: var(--color-haze);
	}

	/* огонёк линии: горит ровно, без мигания */
	.lamp {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--color-beacon);
		box-shadow:
			0 0 0 0.25rem rgb(156 192 255 / 0.15),
			0 0 0.75rem rgb(156 192 255 / 0.9);
	}

	/* номер: крупный, тонкий, как световая вывеска */
	.number {
		display: block;
		max-width: 100%;
		margin-top: 0.6rem;
		font-size: clamp(1.75rem, 13.6cqi, 7.25rem);
		font-weight: 280;
		line-height: 1;
		letter-spacing: -0.035em;
		white-space: nowrap;
		color: #fff;
		text-shadow: 0 0 2.5rem rgb(127 176 255 / 0.35);
		transition: text-shadow 250ms var(--ease-out);
	}

	.number span {
		display: inline-block;
	}

	.number .gap {
		width: 0.28em;
	}

	@media (hover: hover) {
		.number:hover {
			text-shadow: 0 0 2.5rem rgb(127 176 255 / 0.7);
		}
	}

	.number:focus-visible {
		outline-offset: 0.4rem;
		border-radius: 0.5rem;
	}

	.line-note {
		margin-top: 0.9rem;
		font-size: 0.9375rem;
		color: var(--color-haze);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1.75rem;
	}

	.copy {
		color: #fff;
		border-color: rgb(255 255 255 / 0.45);
		min-width: 14.5rem;
	}

	.copy svg,
	.mini svg {
		width: 1.15rem;
		height: 1.15rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.mailline {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.6rem;
		margin-top: 1.5rem;
		color: var(--color-haze);
	}

	.mailline a {
		color: #fff;
		font-size: 1.125rem;
	}

	.mini {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		color: var(--color-haze);
		transition:
			color 150ms var(--ease-out),
			background-color 150ms var(--ease-out);
	}

	@media (hover: hover) {
		.mini:hover {
			color: #fff;
			background: rgb(255 255 255 / 0.08);
		}
	}

	/* цифры загораются по очереди, как огни на карте */
	@media (prefers-reduced-motion: no-preference) {
		.number span {
			animation: ignite 900ms var(--ease-out) both;
			animation-delay: calc(250ms + var(--i) * 55ms);
		}
	}

	@keyframes ignite {
		from {
			opacity: 0.15;
			color: var(--color-haze);
			text-shadow: none;
		}
		45% {
			opacity: 1;
			color: #fff;
			text-shadow: 0 0 1.25rem rgb(156 192 255 / 0.95);
		}
		to {
			opacity: 1;
			color: #fff;
		}
	}

	/* ——— прямые линии ——— */
	.direct {
		padding-block: var(--section-y);
	}

	.direct-head {
		display: grid;
		gap: 0.9rem;
		margin-bottom: clamp(1.5rem, 1rem + 2vw, 2.75rem);
	}

	.direct-head p {
		max-width: 34rem;
		color: var(--color-body);
	}

	.rows {
		border-top: 1px solid var(--color-ink);
	}

	.row {
		position: relative;
		display: grid;
		gap: 0.75rem;
		padding-block: clamp(1.25rem, 1rem + 1vw, 1.75rem);
		border-bottom: 1px solid var(--color-line);
	}

	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.9rem;
	}

	.who-title {
		font-size: 1.25rem;
		font-weight: 450;
		letter-spacing: -0.01em;
	}

	.role {
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	.phone {
		justify-self: start;
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-size: clamp(1.75rem, 1.4rem + 1.4vw, 2.6rem);
		font-weight: 330;
		letter-spacing: -0.025em;
		white-space: nowrap;
		color: var(--color-ink);
		transition: color 150ms var(--ease-out);
	}

	@media (hover: hover) {
		.phone:hover {
			color: var(--color-road);
		}
	}

	.reach {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}

	.reach .link {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-size: 1.0625rem;
		overflow-wrap: anywhere;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 1.1rem;
		border: 1px solid var(--color-line);
		border-radius: 999px;
		background: #fff;
		font-size: 0.9375rem;
		font-weight: 500;
		transition:
			border-color 150ms var(--ease-out),
			background-color 150ms var(--ease-out),
			scale 150ms var(--ease-out);
	}

	.chip:active {
		scale: 0.96;
	}

	@media (hover: hover) {
		.chip:hover {
			border-color: var(--color-ink);
		}
	}

	/* ——— офис ——— */
	.office {
		position: relative;
		padding-block: var(--section-y);
		background:
			radial-gradient(55% 100% at 90% 50%, rgb(23 58 163 / 0.7), transparent 70%),
			var(--color-night);
		color: #fff;
		overflow: clip;
	}

	.office-grid {
		display: grid;
		gap: clamp(2rem, 1rem + 3vw, 3.5rem);
	}

	.office-text {
		display: grid;
		gap: 1.25rem;
		justify-items: start;
		align-content: start;
	}

	.h-label {
		font-size: 1rem;
		font-weight: 500;
		color: var(--color-haze);
	}

	address {
		display: grid;
		gap: 0.75rem;
		font-style: normal;
	}

	.street {
		max-width: 14em;
		font-size: clamp(2rem, 1.3rem + 2.8vw, 4rem);
		font-weight: 300;
		line-height: 1.05;
	}

	.building {
		font-size: 1.0625rem;
		color: var(--color-mist);
	}

	.office .actions {
		margin-top: 0.5rem;
	}

	/* путь от метро: станция, огни дороги, метка */
	.walk ol {
		display: grid;
		grid-template-columns: auto minmax(2rem, 1fr) auto;
		align-items: center;
		gap: 0.9rem;
	}

	.walk li {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		line-height: 1.25;
	}

	.walk small {
		display: block;
		font-size: 0.8125rem;
		color: var(--color-haze);
	}

	.walk li > span:last-child {
		font-size: 1rem;
	}

	.m {
		display: grid;
		place-items: center;
		flex: none;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		background: var(--color-alert);
		color: #fff;
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 1rem;
	}

	.to svg {
		flex: none;
		width: 1.5rem;
		fill: var(--color-sky);
		filter: drop-shadow(0 0 0.5rem rgb(143 184 255 / 0.7));
	}

	.to circle {
		fill: var(--color-night);
	}

	.road {
		height: 4px;
		background: radial-gradient(circle, var(--color-beacon) 1.4px, transparent 2px) 0 50% / 10px 4px repeat-x;
		filter: drop-shadow(0 0 0.3rem rgb(156 192 255 / 0.8));
	}

	.socials {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1rem;
		padding-top: clamp(1.5rem, 1rem + 1.5vw, 2rem);
		border-top: 1px solid rgb(255 255 255 / 0.14);
		color: var(--color-haze);
		font-size: 0.9375rem;
	}

	.chip-dark {
		border-color: rgb(255 255 255 / 0.3);
		background: transparent;
		color: #fff;
	}

	@media (hover: hover) {
		.chip-dark:hover {
			border-color: #fff;
			background: rgb(255 255 255 / 0.08);
		}
	}

	/* на узком экране путь от метро идёт сверху вниз */
	@media (max-width: 29.99rem) {
		.walk ol {
			grid-template-columns: 1fr;
			gap: 0.5rem;
		}

		.road {
			width: 4px;
			height: 2.5rem;
			margin-left: calc(1rem - 2px);
			background: radial-gradient(circle, var(--color-beacon) 1.4px, transparent 2px) 50% 0 / 4px 10px repeat-y;
		}

		.to svg {
			margin-inline: 0.25rem;
		}
	}

	/* на телефоне кнопки одной ширины, одна под другой */
	@media (max-width: 29.99rem) {
		.actions .btn {
			flex: 1 1 100%;
		}

		/* подпись над почтой, чтобы адрес и кнопка копирования остались рядом */
		.mailline > span {
			flex-basis: 100%;
		}
	}

	@media (min-width: 48rem) {
		.row {
			grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
			align-items: center;
			column-gap: 2rem;
		}

		.reach {
			grid-column: 2;
		}
	}

	@media (min-width: 64rem) {
		.hero {
			padding-top: 9rem;
		}

		.hero-grid {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			align-items: end;
		}

		.row {
			grid-template-columns: minmax(0, 16rem) minmax(0, 1.1fr) minmax(0, 1fr);
			column-gap: 2.5rem;
		}

		.reach {
			grid-column: auto;
		}

		.office-grid {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			align-items: end;
			column-gap: 4rem;
		}

		.socials {
			grid-column: 1 / -1;
		}
	}
</style>
