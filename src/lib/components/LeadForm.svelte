<script lang="ts">
	import { route, url } from '#lib/url.ts';
	/*
	  Два вида заявки в одной карточке. «Быстрый расчёт»: маршрут, масса одной кнопкой и телефон.
	  «Подробная заявка»: путевой лист из трёх частей:
	  «Маршрут» (обязательно) — откуда и куда на линии маршрута, как шаги на сайте;
	  «Груз» (по желанию) — огни показывают, сколько логист уже знает о грузе;
	  «Связь» — нужен только телефон, остальное по желанию.
	  Ошибки показываем после первой попытки отправить и снимаем, как только поле исправлено.
	*/
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { tel } from '#lib/format.ts';
	import type { Nav } from '#lib/content/site.ts';
	import { draft } from '#lib/lead.svelte.ts';
	import { readUtm } from '#lib/utm.ts';
	import type { DivisionId } from '#lib/content/types.ts';

	const nav = $derived(page.data.nav as Nav);
	const company = $derived(nav.company);
	const divisions = $derived(nav.divisions);

	/** Направление по адресу страницы: на странице негабарита оно уже выбрано. */
	const pageDivision = $derived(
		(divisions.find((d) => route(page.url.pathname).startsWith('/' + d.path))?.id ?? '') as DivisionId | ''
	);

	/** Подсказки в полях и частые грузы под направление. */
	const EXAMPLES: Record<DivisionId | '', { from: string; to: string; cargo: string[] }> = {
		'': { from: 'Москва', to: 'Екатеринбург', cargo: ['Паллеты', 'Оборудование', 'Стройматериалы', 'Мебель'] },
		mezhgorod: { from: 'Москва', to: 'Екатеринбург', cargo: ['Паллеты', 'Оборудование', 'Стройматериалы', 'Мебель'] },
		negabarit: { from: 'Тула', to: 'Казань', cargo: ['Спецтехника', 'Станок', 'Металлоконструкции', 'Трансформатор'] },
		gorod: { from: 'склад в Подольске', to: 'офис на Таганке', cargo: ['Паллеты', 'Стройматериалы', 'Оборудование', 'Мебель'] }
	};

	const CONTACTS = [
		{ id: 'call', label: 'Звонок' },
		{ id: 'whatsapp', label: 'WhatsApp' },
		{ id: 'telegram', label: 'Telegram' },
		{ id: 'max', label: 'MAX' }
	] as const;
	type ContactId = (typeof CONTACTS)[number]['id'];

	/** Масса в быстром расчёте: границы по машинам сайта, больше 20 т уже негабарит. */
	const BANDS = ['до 1,5', 'до 5', 'до 10', 'до 20', 'больше 20'] as const;

	let mode = $state<'quick' | 'full'>('quick');
	let band = $state('');

	let division = $state<DivisionId | ''>('');
	let from = $state('');
	let to = $state('');
	let cargo = $state('');
	let mass = $state('');
	let len = $state('');
	let wid = $state('');
	let hei = $state('');
	let date = $state('');
	let details = $state('');
	let phone = $state('');
	let name = $state('');
	let companyName = $state('');
	let contact = $state<ContactId>('call');
	let consent = $state(false);
	let website = $state(''); // ловушка для ботов, человек это поле не видит

	let status = $state<'idle' | 'sending' | 'sent' | 'error'>('idle');
	let tried = $state(false);
	let formError = $state('');
	let doneTitle = $state<HTMLElement>();

	$effect(() => {
		division = pageDivision;
	});

	// подбор транспорта выше по странице передаёт параметры груза
	$effect(() => {
		if (draft.division) division = draft.division;
		// подбор уже знает груз: показываем подробную заявку, где эти поля есть
		if (draft.mass || draft.dims || draft.cargo) mode = 'full';
		if (draft.mass) mass = draft.mass;
		if (draft.cargo) cargo = draft.cargo;
		if (draft.dims) {
			const [l = '', w = '', h = ''] = draft.dims.split('×').map((s) => s.trim());
			len = l;
			wid = w;
			hei = h;
		}
	});

	// записка логисту на «Городе» передаёт адреса и остальные ответы
	$effect(() => {
		if (!(draft.from || draft.to || draft.details)) return;
		mode = 'full';
		if (draft.from) from = draft.from;
		if (draft.to) to = draft.to;
		if (draft.details) details = draft.details;
	});

	const direct = $derived(divisions.find((d) => d.id === division));
	const directPhone = $derived(direct?.phone);
	const ex = $derived(EXAMPLES[division]);
	const contactLabel = $derived(CONTACTS.find((c) => c.id === contact)?.label ?? 'Звонок');

	/** Огни груза: что логист уже знает. */
	const known = $derived([
		{ id: 'cargo', on: !!cargo.trim() },
		{ id: 'mass', on: !!mass.trim() },
		{ id: 'dims', on: !!(len.trim() && wid.trim() && hei.trim()) },
		{ id: 'date', on: !!date }
	]);
	const knownCount = $derived(known.filter((k) => k.on).length);

	const routeReady = $derived(!!from.trim() && !!to.trim());

	/** Дата в формате поля date по местному времени. */
	function isoDay(offset: number) {
		const d = new Date();
		d.setDate(d.getDate() + offset);
		const m = String(d.getMonth() + 1).padStart(2, '0');
		const day = String(d.getDate()).padStart(2, '0');
		return `${d.getFullYear()}-${m}-${day}`;
	}
	const today = isoDay(0);
	const tomorrow = isoDay(1);

	function validate() {
		const next: Record<string, string> = {};
		if (!from.trim()) next.from = 'Укажите город или адрес погрузки';
		if (!to.trim()) next.to = 'Укажите город или адрес выгрузки';
		const digits = phone.replace(/\D/g, '');
		if (digits.length < 10) next.phone = 'Введите номер целиком, вместе с кодом: +7 (900) 000-00-00';
		if (!consent) next.consent = 'Отметьте согласие, без него мы не можем принять заявку';
		return next;
	}

	const errors = $derived(tried ? validate() : {});

	/** Приводим российский номер к виду +7 (900) 000-00-00, остальные оставляем как есть. */
	function formatPhone() {
		let d = phone.replace(/\D/g, '');
		if (d.length === 11 && (d[0] === '8' || d[0] === '7')) d = d.slice(1);
		else if (d.length !== 10) return;
		phone = `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
	}

	function swap() {
		[from, to] = [to, from];
	}

	const dims = () =>
		len.trim() || wid.trim() || hei.trim()
			? [len, wid, hei].map((v) => v.trim() || '?').join(' × ')
			: '';

	/** Раздел «Груз» по желанию, поэтому свёрнут: форма короче, а заполненное видно в сводке. */
	let cargoOpen = $state(false);
	const cargoSummary = $derived(
		[
			cargo.trim(),
			mass.trim() && `${mass.trim()} т`,
			dims() && `${dims()} м`,
			date && (date === today ? 'сегодня' : date === tomorrow ? 'завтра' : date.split('-').reverse().join('.'))
		]
			.filter(Boolean)
			.join(', ')
	);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (status === 'sending') return;
		tried = true;
		formError = '';
		const first = Object.keys(validate())[0];
		if (first) {
			await tick();
			document.getElementById(`lead-${first}`)?.focus();
			return;
		}
		// в демо-копии на GitHub Pages нет сервера, заявку принять некому
		if (__DEMO__) {
			status = 'error';
			formError = 'Это демонстрационная версия сайта, заявки с неё не отправляются. Позвоните нам:';
			return;
		}
		status = 'sending';
		try {
			const full = mode === 'full';
			const response = await fetch(url('/api/lead'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					kind: mode,
					division: !full && band === 'больше 20' && !division ? 'negabarit' : division,
					from,
					to,
					cargo: full ? cargo : '',
					mass: full ? mass : band,
					dims: full ? dims() : '',
					date: full ? date : '',
					details: full ? details : '',
					phone,
					name: full ? name : '',
					company: full ? companyName : '',
					contact: full ? contact : 'call',
					consent,
					website,
					page: route(page.url.pathname),
					...readUtm()
				})
			});
			if (!response.ok) throw new Error(String(response.status));
			status = 'sent';
			// форма исчезает из разметки: переносим фокус на сообщение, чтобы он не потерялся
			await tick();
			doneTitle?.focus();
		} catch {
			status = 'error';
			formError = 'Заявка не отправилась. Попробуйте ещё раз или позвоните:';
		}
	}

	async function again() {
		status = 'idle';
		tried = false;
		await tick();
		document.getElementById('lead-from')?.focus();
	}
</script>

{#snippet phoneField()}
	<div class="cell">
		<label class="lbl" for="lead-phone">Телефон</label>
		<input
			id="lead-phone"
			class="field nums"
			type="tel"
			name="phone"
			required
			inputmode="tel"
			autocomplete="tel"
			placeholder="+7 (900) 000-00-00"
			bind:value={phone}
			onblur={formatPhone}
			aria-invalid={!!errors.phone}
			aria-describedby={errors.phone ? 'lead-phone-error' : undefined}
		/>
		{#if errors.phone}<span class="error" id="lead-phone-error">{errors.phone}</span>{/if}
	</div>
{/snippet}

{#snippet submitButton()}
	<button class="btn btn-primary" type="submit" disabled={status === 'sending'}>
		{status === 'sending' ? 'Отправляем…' : mode === 'quick' ? 'Рассчитать стоимость' : 'Отправить заявку'}
	</button>
{/snippet}

<section class="lead-section" id="raschet" aria-labelledby="raschet-title" data-dock-hide>
	<div class="wrap grid">
		<div class="intro">
			<h2 class="display h-section" id="raschet-title">Рассчитать перевозку</h2>
			<p class="lead">
				Хватит маршрута и телефона. Логист подберёт транспорт, за 10 минут посчитает ставку с НДС и свяжется с вами.
			</p>
			<dl class="contacts">
				<div>
					<dt>Общая линия</dt>
					<dd><a class="phone nums" href={company.phoneHref}>{company.phone}</a></dd>
				</div>
				{#if direct && directPhone}
					<div>
						<dt>Логисты направления «{direct.sign}»</dt>
						<dd><a class="phone nums" href={tel(directPhone)}>{directPhone}</a></dd>
					</div>
				{/if}
				<div>
					<dt>Почта</dt>
					<dd><a class="link" href="mailto:{direct?.email ?? company.email}">{direct?.email ?? company.email}</a></dd>
				</div>
			</dl>
		</div>

		{#if status === 'sent'}
			<div class="done">
				<h3 class="display h-block" tabindex="-1" bind:this={doneTitle}>Заявка у логиста</h3>
				<p class="ticket">
					<span class="t-from">{from}</span>
					<span class="t-line" aria-hidden="true"></span>
					<span class="visually-hidden">—</span>
					<span class="t-to">{to}</span>
				</p>
				<p>
					Логист посчитает ставку и {contact === 'call' ? 'перезвонит' : `напишет в ${contactLabel}`} на номер
					<span class="nums nowrap">{phone}</span>. Если удобнее не ждать, позвоните сами:
					<a class="link nums nowrap" href={company.phoneHref}>{company.phone}</a>.
				</p>
				<button class="btn btn-ghost" type="button" onclick={again}>Отправить ещё одну</button>
			</div>
		{:else}
			<form class="form" class:quick={mode === 'quick'} novalidate onsubmit={submit}>
				<div class="mode" class:full={mode === 'full'} role="group" aria-label="Вид заявки">
					<span class="mode-thumb" aria-hidden="true"></span>
					<button type="button" aria-pressed={mode === 'quick'} onclick={() => (mode = 'quick')}>Быстрый расчёт</button>
					<button type="button" aria-pressed={mode === 'full'} onclick={() => (mode = 'full')}>Подробная заявка</button>
				</div>
				<p class="mode-note">
					{mode === 'quick'
						? 'Маршрут, масса и телефон. Ставку назовём за 10 минут.'
						: 'Груз, габариты и дата погрузки: первая ставка будет точнее.'}
				</p>

				{#if mode === 'full'}
				<fieldset class="directions">
					<legend class="lbl">Направление</legend>
					<div class="direction-list">
						{#each divisions as d (d.id)}
							<label class="direction">
								<input type="radio" name="division" value={d.id} bind:group={division} />
								<span class="sign sign-on-light sign-{d.id}">{d.sign}</span>
							</label>
						{/each}
					</div>
				</fieldset>
				{/if}

				<!-- Маршрут -->
				<fieldset class="part">
					<legend class="part-title" class:visually-hidden={mode === 'quick'}><span>Маршрут</span> <span class="tag tag-need">обязательно</span></legend>

					<div class="route" class:ready={routeReady}>
						<div class="stop from" class:filled={!!from.trim()}>
							<label class="lbl" for="lead-from">Откуда</label>
							<span class="mark" aria-hidden="true"></span>
							<input
								id="lead-from"
								class="field"
								type="text"
								name="from"
								required
								autocomplete="off"
								placeholder="Например, {ex.from}"
								bind:value={from}
								aria-invalid={!!errors.from}
								aria-describedby={errors.from ? 'lead-from-error' : undefined}
							/>
							{#if errors.from}<span class="error" id="lead-from-error">{errors.from}</span>{/if}
						</div>

						<div class="stop to" class:filled={!!to.trim()}>
							<label class="lbl" for="lead-to">Куда</label>
							<button
								class="swap"
								type="button"
								onclick={swap}
								aria-label="Поменять местами «Откуда» и «Куда»"
								disabled={!from.trim() && !to.trim()}
							>
								<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v14M6 3 2.5 6.5M6 3l3.5 3.5M14 17V3m0 14-3.5-3.5M14 17l3.5-3.5" /></svg>
							</button>
							<span class="mark" aria-hidden="true">
								<svg viewBox="0 0 20 26"><path d="M10 25s8-8.2 8-14.2A8 8 0 0 0 2 10.8C2 16.8 10 25 10 25Z" /><circle cx="10" cy="10.5" r="3" /></svg>
							</span>
							<input
								id="lead-to"
								class="field"
								type="text"
								name="to"
								required
								autocomplete="off"
								placeholder="Например, {ex.to}"
								bind:value={to}
								aria-invalid={!!errors.to}
								aria-describedby={errors.to ? 'lead-to-error' : undefined}
							/>
							{#if errors.to}<span class="error" id="lead-to-error">{errors.to}</span>{/if}
						</div>
					</div>
				</fieldset>

				{#if mode === 'quick'}
				<!-- Масса для быстрого расчёта -->
				<fieldset class="part" aria-describedby={band === 'больше 20' ? 'lead-band-hint' : undefined}>
					<legend class="lbl">Масса груза, по желанию</legend>
					<div class="chips">
						{#each BANDS as b (b)}
							<label class="choice">
								<input type="radio" name="band" value={b} bind:group={band} />
								<span class="chip nums">{b} т</span>
							</label>
						{/each}
					</div>
					{#if band === 'больше 20'}
						<span class="hint band-hint" id="lead-band-hint">Это негабарит: подберём трал, маршрут и разрешения.</span>
					{/if}
				</fieldset>
				{:else}
				<!-- Груз -->
				<fieldset class="part cargo-part" class:open={cargoOpen} aria-describedby="lead-cargo-note">
					<legend class="part-title">
						<button
							class="cargo-toggle"
							type="button"
							aria-expanded={cargoOpen}
							aria-controls="lead-cargo-body"
							onclick={() => (cargoOpen = !cargoOpen)}
						>
							<span class="part-name">Груз</span>
							<span class="tag">по желанию</span>
							<span class="toggle-action">
								{cargoOpen ? 'Свернуть' : knownCount ? 'Изменить' : 'Указать'}
								<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
							</span>
						</button>
					</legend>
					<p class="note" id="lead-cargo-note">
						{#if cargoSummary && !cargoOpen}
							<span class="summary">{cargoSummary}</span>
						{:else}
							<span>Чем больше знаем о грузе, тем точнее первая ставка.</span>
						{/if}
						<span class="meter">
							<span class="lamps" aria-hidden="true">
								{#each known as k (k.id)}<span class="lamp" class:on={k.on}></span>{/each}
							</span>
							<span class="nums">Указано {knownCount} из 4</span>
						</span>
					</p>

					<div class="cargo-body" id="lead-cargo-body" inert={!cargoOpen}>
					<div class="cargo-inner">
					<div class="cell">
						<label class="lbl" for="lead-cargo">Что везём</label>
						<input id="lead-cargo" class="field" type="text" name="cargo" autocomplete="off" placeholder="Например, {ex.cargo[1].toLowerCase()}" bind:value={cargo} />
						<div class="chips" role="group" aria-label="Частые грузы">
							{#each ex.cargo as c (c)}
								<button type="button" class="chip" aria-pressed={cargo === c} onclick={() => (cargo = cargo === c ? '' : c)}>{c}</button>
							{/each}
						</div>
					</div>

					<div class="row two">
						<div class="cell">
							<label class="lbl" for="lead-mass">Масса, т</label>
							<input id="lead-mass" class="field nums" type="text" name="mass" inputmode="decimal" autocomplete="off" placeholder="Например, 1,5" bind:value={mass} />
						</div>
						<fieldset class="cell" aria-describedby={division === 'negabarit' ? 'lead-dims-hint' : undefined}>
							<legend class="lbl">Габариты, м</legend>
							<div class="dims">
								<input class="nums" type="text" name="length" inputmode="decimal" autocomplete="off" placeholder="длина" aria-label="Длина, м" bind:value={len} />
								<span aria-hidden="true">×</span>
								<input class="nums" type="text" name="width" inputmode="decimal" autocomplete="off" placeholder="ширина" aria-label="Ширина, м" bind:value={wid} />
								<span aria-hidden="true">×</span>
								<input class="nums" type="text" name="height" inputmode="decimal" autocomplete="off" placeholder="высота" aria-label="Высота, м" bind:value={hei} />
							</div>
							{#if division === 'negabarit'}
								<span class="hint" id="lead-dims-hint">По размерам проверим маршрут и нужны ли разрешения.</span>
							{/if}
						</fieldset>
					</div>

					<div class="cell">
						<label class="lbl" for="lead-date">Когда грузить</label>
						<div class="when">
							<div class="chips" role="group" aria-label="Быстрый выбор даты">
								<button type="button" class="chip" aria-pressed={date === today} onclick={() => (date = date === today ? '' : today)}>Сегодня</button>
								<button type="button" class="chip" aria-pressed={date === tomorrow} onclick={() => (date = date === tomorrow ? '' : tomorrow)}>Завтра</button>
							</div>
							<input id="lead-date" class="field nums date" type="date" name="date" min={today} bind:value={date} />
						</div>
					</div>

					<div class="cell">
						<label class="lbl" for="lead-details">Подробности</label>
						<textarea id="lead-details" class="field" name="details" rows="3" placeholder="Боковая погрузка, нужен гидроборт, груз хрупкий, нужны документы" bind:value={details}></textarea>
					</div>
					</div>
					</div>
				</fieldset>
				{/if}

				{#if mode === 'full'}
				<!-- Связь -->
				<fieldset class="part">
					<legend class="part-title"><span>Связь</span> <span class="tag tag-need">нужен только телефон</span></legend>

					<div class="row two">
						{@render phoneField()}
						<div class="cell">
							<label class="lbl" for="lead-name">Как к вам обращаться</label>
							<input id="lead-name" class="field" type="text" name="name" autocomplete="name" bind:value={name} />
						</div>
					</div>

					<div class="cell">
						<label class="lbl" for="lead-company">Компания или ИНН</label>
						<input id="lead-company" class="field" type="text" name="company" autocomplete="organization" bind:value={companyName} />
					</div>

					<fieldset class="cell">
						<legend class="lbl">Как удобнее ответить</legend>
						<div class="chips">
							{#each CONTACTS as c (c.id)}
								<label class="choice">
									<input type="radio" name="contact" value={c.id} bind:group={contact} />
									<span class="chip">{c.label}</span>
								</label>
							{/each}
						</div>
					</fieldset>
				</fieldset>
				{/if}

				<div class="trap" aria-hidden="true">
					<label>Сайт <input type="text" tabindex="-1" autocomplete="off" bind:value={website} /></label>
				</div>

				<div class="finish">
					{#if mode === 'quick'}
						<!-- быстрый расчёт: телефон и кнопка в одну строку -->
						<div class="send-row">
							{@render phoneField()}
							{@render submitButton()}
						</div>
					{/if}
					<div class="consent">
						<label class="consent-label" for="lead-consent">
							<input id="lead-consent" type="checkbox" required bind:checked={consent} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'lead-consent-error' : undefined} />
							<span>Даю согласие на обработку персональных данных и принимаю <a class="link" href={url('/politika')}>политику конфиденциальности</a></span>
						</label>
						{#if errors.consent}<span class="error" id="lead-consent-error">{errors.consent}</span>{/if}
					</div>

					<div class="submit">
						{#if mode === 'full'}{@render submitButton()}{/if}
						{#if formError}
							<p class="error" role="alert">
								{formError} <a class="link nums" href={company.phoneHref}>{company.phone}</a>
							</p>
						{/if}
					</div>
				</div>
			</form>
		{/if}
	</div>
</section>

<style>
	.lead-section {
		padding-block: var(--section-y);
		background: var(--color-fog);
		scroll-margin-top: 4rem;
	}

	.grid {
		display: grid;
		gap: 2.5rem;
	}

	.intro {
		display: grid;
		gap: 1.25rem;
		align-content: start;
	}

	.intro .lead {
		max-width: 26rem;
	}

	.contacts {
		display: grid;
		gap: 1rem;
		margin-top: 0.5rem;
	}

	.contacts dt {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.phone {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-family: var(--font-display);
		font-weight: 350;
		font-size: clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem);
		line-height: 1.1;
	}

	.form,
	.done {
		display: grid;
		gap: 2rem;
		min-width: 0;
		padding: clamp(1.25rem, 3vw, 2.5rem);
		border-radius: 1.5rem;
		background: #fff;
		box-shadow: 0 30px 60px -40px rgb(3 8 30 / 0.6);
	}

	fieldset {
		min-width: 0;
	}

	/* вид заявки: тёмная плашка уезжает к выбранному, как вкладки на первом экране */
	.mode {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding: 0.3rem;
		border-radius: 999px;
		background: var(--color-fog);
		box-shadow: inset 0 0 0 1px var(--color-line);
	}

	.mode-thumb {
		position: absolute;
		top: 0.3rem;
		bottom: 0.3rem;
		left: 0.3rem;
		width: calc(50% - 0.3rem);
		border-radius: 999px;
		background: var(--color-ink);
		transition: translate 400ms var(--ease-expo);
	}

	.mode.full .mode-thumb {
		translate: 100% 0;
	}

	.mode button {
		position: relative;
		min-height: 2.75rem;
		padding: 0 0.5rem;
		border-radius: 999px;
		font-size: 0.9375rem;
		font-weight: 550;
		line-height: 1.2;
		color: var(--color-muted);
		transition: color 200ms var(--ease-out);
	}

	.mode button[aria-pressed='true'] {
		color: #fff;
	}

	.mode button:focus-visible {
		outline: 2px solid var(--color-road);
		outline-offset: 2px;
	}

	@media (hover: hover) {
		.mode button[aria-pressed='false']:hover {
			color: var(--color-ink);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mode-thumb {
			transition: none;
		}
	}

	.mode-note {
		margin-top: -1.25rem;
		font-size: 0.9375rem;
		color: var(--color-body);
	}

	.band-hint {
		margin-top: -0.5rem;
	}

	/* быстрый расчёт легче: без заголовков частей и разделителей, телефон с кнопкой в одной строке */
	.form.quick {
		gap: 1.5rem;
	}

	.quick .part,
	.quick .finish {
		padding-top: 0;
		border-top: 0;
	}

	.quick .part {
		gap: 0;
	}

	.quick .mode-note {
		margin-top: -0.75rem;
	}

	.quick .band-hint {
		margin-top: 0.5rem;
	}

	.send-row {
		display: grid;
		gap: 0.75rem;
	}

	.send-row .btn {
		min-height: 3.25rem;
	}

	@media (min-width: 40rem) {
		.send-row {
			grid-template-columns: minmax(0, 1fr) auto;
			column-gap: 1rem;
		}

		/* кнопка встаёт вровень с полем, под подписью */
		.send-row .btn {
			margin-top: 1.65rem;
		}
	}

	/* подпись поля: высота строки фиксирована, по ней выставлена линия маршрута */
	.lbl {
		--lbl: 1.25rem;
		display: block;
		margin-bottom: 0.4rem;
		font-size: 0.875rem;
		line-height: var(--lbl);
		font-weight: 550;
		color: var(--color-muted);
	}

	legend.lbl {
		padding: 0;
	}

	.cell {
		display: grid;
		align-content: start;
	}

	.row {
		display: grid;
		gap: 1.25rem;
	}

	/* части путевого листа */
	.part {
		display: grid;
		gap: 1.25rem;
		padding-top: 1.75rem;
		border-top: 1px solid var(--color-line);
	}

	.part-title > span:first-child,
	.part-name {
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 450;
		line-height: 1.2;
		color: var(--color-ink);
	}

	.part-title {
		float: left;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		width: 100%;
		padding: 0;
	}

	.part-title + * {
		clear: both;
	}

	.tag {
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		font-size: 0.8125rem;
		font-weight: 500;
		line-height: 1.3;
		color: var(--color-muted);
		background: var(--color-fog);
	}

	.tag-need {
		color: var(--color-road);
		background: color-mix(in srgb, var(--color-road) 9%, #fff);
	}

	/* «Груз»: заголовок раздела сам раскрывает поля */
	.cargo-toggle {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		text-align: left;
		cursor: pointer;
	}

	.cargo-toggle:focus-visible {
		outline: 2px solid var(--color-road);
		outline-offset: 4px;
		border-radius: 0.5rem;
	}

	.toggle-action {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		margin-left: auto;
		padding: 0.5rem 0.875rem 0.5rem 1rem;
		border: 1px solid var(--color-line);
		border-radius: 999px;
		font-size: 0.9375rem;
		font-weight: 550;
		color: var(--color-ink);
		transition:
			border-color 150ms var(--ease-out),
			background-color 150ms var(--ease-out);
	}

	.toggle-action svg {
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: rotate 200ms var(--ease-out);
	}

	.open .toggle-action svg {
		rotate: 180deg;
	}

	@media (hover: hover) {
		.cargo-toggle:hover .toggle-action {
			border-color: var(--color-ink);
		}
	}

	.summary {
		font-weight: 550;
		color: var(--color-ink);
	}

	/* поля раскрываются по высоте содержимого */
	.cargo-body {
		display: grid;
		grid-template-rows: 0fr;
		/* без растяжения по строке: свёрнутый блок не оставляет пустую полосу под сводкой */
		align-self: start;
		margin-top: -1.25rem;
		transition:
			grid-template-rows 300ms var(--ease-out),
			margin-top 300ms var(--ease-out);
	}

	.open .cargo-body {
		grid-template-rows: 1fr;
		margin-top: 0;
	}

	.cargo-inner {
		display: grid;
		gap: 1.25rem;
		min-height: 0;
		overflow: hidden;
		/* место для кольца фокуса и тени полей внутри обрезки */
		padding: 3px;
		margin: -3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.cargo-body,
		.toggle-action svg {
			transition: none;
		}
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		margin-top: -0.5rem;
		font-size: 0.9375rem;
		color: var(--color-body);
	}

	.meter {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.lamps {
		display: inline-flex;
		gap: 0.3rem;
	}

	.lamp {
		width: 0.625rem;
		height: 0.625rem;
		border-radius: 50%;
		border: 1.5px solid var(--color-edge);
		transition:
			background-color 200ms var(--ease-out),
			border-color 200ms var(--ease-out),
			box-shadow 200ms var(--ease-out);
	}

	.lamp.on {
		border-color: var(--color-road);
		background: var(--color-road);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.55);
	}

	/* направление */
	.direction-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.9rem;
		padding: 3px;
	}

	.direction {
		position: relative;
		cursor: pointer;
	}

	.direction input {
		position: absolute;
		/* зона нажатия 44px при табличке высотой 34px */
		inset: min(0px, (100% - 2.75rem) / 2) 0;
		opacity: 0;
		cursor: pointer;
	}

	.direction .sign {
		font-size: 1.25rem;
		transition:
			background-color 150ms var(--ease-out),
			color 150ms var(--ease-out),
			border-color 150ms var(--ease-out),
			box-shadow 150ms var(--ease-out);
	}

	.direction input:not(:checked) + .sign {
		background: transparent;
		color: var(--color-ink);
		border-color: transparent;
		box-shadow: 0 0 0 1.5px var(--color-edge);
	}

	/* белый знак «Город» на белой карточке не отличить: выбранный заливаем тёмным */
	.direction input:checked + .sign-gorod {
		--plate: var(--color-ink);
		--plate-ink: #fff;
		box-shadow: none;
	}

	.direction input:focus-visible + .sign {
		outline: 2px solid var(--color-road);
		outline-offset: 5px;
	}

	/* маршрут: кольцо отправления и метка назначения на одной линии */
	.route {
		--col: 1.5rem;
		--gap: 1rem;
		--input: 3.25rem;
		--to-center: calc(1.25rem + 0.4rem + var(--input) / 2);
		display: grid;
		gap: var(--gap);
	}

	.stop {
		position: relative;
		display: grid;
		grid-template-columns: var(--col) minmax(0, 1fr);
		column-gap: 0.75rem;
	}

	.stop > .lbl,
	.stop > .field,
	.stop > .error {
		grid-column: 2;
	}

	.stop > .mark {
		grid-column: 1;
		grid-row: 2;
		align-self: center;
		justify-self: center;
	}

	/* отрезок пути от центра «Откуда» до центра «Куда» */
	.from::before,
	.from::after {
		content: '';
		position: absolute;
		left: calc(var(--col) / 2 - 1px);
		top: var(--to-center);
		bottom: calc(-1 * (var(--gap) + var(--to-center)));
		width: 2px;
		border-radius: 2px;
		pointer-events: none;
	}

	.from::before {
		background: repeating-linear-gradient(var(--color-line) 0 6px, transparent 6px 11px);
	}

	.from::after {
		background: var(--color-road);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.45);
		transform: scaleY(0);
		transform-origin: top;
	}

	.route.ready .from::after {
		transform: scaleY(1);
	}

	@media (prefers-reduced-motion: no-preference) {
		.from::after {
			transition: transform 450ms var(--ease-out);
		}
	}

	.mark {
		position: relative;
		z-index: 1;
		color: var(--color-edge);
		transition: color 200ms var(--ease-out);
	}

	.from .mark {
		width: 1rem;
		height: 1rem;
		border: 0.2rem solid currentColor;
		border-radius: 50%;
		background: #fff;
	}

	.to .mark {
		width: 1.125rem;
		margin-top: -0.2rem;
	}

	.to .mark svg {
		display: block;
		width: 100%;
		fill: currentColor;
	}

	.to .mark circle {
		fill: #fff;
	}

	.stop.filled .mark {
		color: var(--color-road);
	}

	.from .error {
		padding-right: 3rem;
	}

	/* кнопка «поменять местами» стоит в промежутке между полями, справа */
	.swap {
		position: absolute;
		z-index: 1;
		right: 0.75rem;
		top: calc(-1 * var(--gap) + (var(--gap) + 1.65rem) / 2 - 1.25rem);
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border: 1px solid var(--color-edge);
		border-radius: 50%;
		background: #fff;
		color: var(--color-ink);
		transition:
			border-color 150ms var(--ease-out),
			color 150ms var(--ease-out),
			scale 150ms var(--ease-out);
	}

	.swap::before {
		content: '';
		position: absolute;
		inset: -2px;
		border-radius: 50%;
	}

	.swap svg {
		width: 1.125rem;
		height: 1.125rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.swap:not(:disabled):active {
		scale: 0.96;
	}

	.swap:disabled {
		color: var(--color-line);
		border-color: var(--color-line);
	}

	@media (hover: hover) {
		.swap:not(:disabled):hover {
			border-color: var(--color-road);
			color: var(--color-road);
		}
	}

	/* чипы: частые грузы, дата, способ связи */
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.cell > .chips {
		margin-top: 0.75rem;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-line);
		border-radius: 999px;
		background: #fff;
		font-size: 0.9375rem;
		font-weight: 500;
		color: var(--color-ink);
		cursor: pointer;
		transition:
			background-color 150ms var(--ease-out),
			border-color 150ms var(--ease-out),
			color 150ms var(--ease-out),
			scale 150ms var(--ease-out);
	}

	button.chip:active {
		scale: 0.96;
	}

	.chip[aria-pressed='true'],
	.choice input:checked + .chip {
		background: var(--color-ink);
		border-color: var(--color-ink);
		color: #fff;
	}

	@media (hover: hover) {
		.chip[aria-pressed='false']:hover,
		.choice input:not(:checked) + .chip:hover {
			border-color: var(--color-ink);
		}
	}

	.choice {
		position: relative;
	}

	.choice input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.choice input:focus-visible + .chip {
		outline: 2px solid var(--color-road);
		outline-offset: 2px;
	}

	/* габариты: три числа в одной рамке */
	.dims {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		min-height: 3.25rem;
		border: 1px solid var(--color-edge);
		border-radius: 0.75rem;
		background: #fff;
		color: var(--color-muted);
		transition:
			border-color 150ms var(--ease-out),
			box-shadow 150ms var(--ease-out);
	}

	.dims:focus-within {
		border-color: var(--color-road);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-road) 22%, transparent);
	}

	.dims input {
		width: 100%;
		min-width: 0;
		min-height: 3.1rem;
		padding: 0.5rem;
		border: 0;
		background: none;
		font-size: 1rem;
		text-align: center;
		color: var(--color-ink);
	}

	.dims input:focus-visible {
		outline: 2px solid transparent;
		background: color-mix(in srgb, var(--color-road) 7%, transparent);
		border-radius: 0.5rem;
	}

	.dims input::placeholder {
		color: var(--color-muted);
	}

	.when {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.when .date {
		flex: 1 1 11rem;
		width: auto;
	}

	textarea.field {
		min-height: 6rem;
		resize: vertical;
	}

	.hint {
		margin-top: 0.4rem;
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	/* итог: согласие и отправка */
	.finish {
		display: grid;
		gap: 1.25rem;
		padding-top: 1.75rem;
		border-top: 1px solid var(--color-line);
	}

	.consent-label {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
		font-size: 0.9375rem;
		line-height: 1.4;
		cursor: pointer;
	}

	.consent-label input {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin-top: 0.05rem;
		accent-color: var(--color-road);
	}

	.submit {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}

	.submit .error {
		margin: 0;
	}

	.error {
		display: block;
		margin-top: 0.375rem;
		font-size: 0.875rem;
		color: var(--color-alert);
	}

	.trap {
		position: absolute;
		left: -200vw;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	/* отправлено: маршрут как билет */
	.done {
		align-self: start;
		align-content: start;
		justify-items: start;
		gap: 1.25rem;
	}

	.done h3:focus {
		outline: none;
	}

	.ticket {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
		font-family: var(--font-display);
		font-size: 1.25rem;
		color: var(--color-ink);
	}

	.t-from,
	.t-to {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.t-from::before,
	.t-to::after {
		content: '';
		flex: none;
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 50%;
		border: 0.18rem solid var(--color-road);
	}

	.t-to::after {
		background: var(--color-road);
	}

	.t-line {
		width: 3rem;
		height: 2px;
		border-radius: 2px;
		background: var(--color-road);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.45);
	}

	.nowrap {
		white-space: nowrap;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (min-width: 40rem) {
		.row.two {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 64rem) {
		.grid {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			gap: 4rem;
		}

		.intro {
			position: sticky;
			top: 6rem;
			align-self: start;
		}
	}
</style>
