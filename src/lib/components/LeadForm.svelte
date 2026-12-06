<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { tel } from '#lib/format.ts';
	import type { Nav } from '#lib/content/site.ts';
	import { draft } from '#lib/lead.svelte.ts';
	import type { DivisionId } from '#lib/content/types.ts';

	const nav = $derived(page.data.nav as Nav);
	const company = $derived(nav.company);
	const divisions = $derived(nav.divisions);

	/** Направление по адресу страницы: на странице негабарита оно уже выбрано. */
	const pageDivision = $derived(
		(divisions.find((d) => page.url.pathname.startsWith('/' + d.path))?.id ?? '') as DivisionId | ''
	);

	let division = $state<DivisionId | ''>('');
	let from = $state('');
	let to = $state('');
	let cargo = $state('');
	let mass = $state('');
	let dims = $state('');
	let companyName = $state('');
	let phone = $state('');
	let consent = $state(false);
	let website = $state(''); // ловушка для ботов, человек это поле не видит

	let status = $state<'idle' | 'sending' | 'sent' | 'error'>('idle');
	let errors = $state<Record<string, string>>({});
	let formError = $state('');
	let doneTitle = $state<HTMLElement>();

	$effect(() => {
		division = pageDivision;
	});

	// подбор транспорта выше по странице передаёт параметры груза
	$effect(() => {
		if (draft.division) division = draft.division;
		if (draft.mass) mass = draft.mass;
		if (draft.dims) dims = draft.dims;
	});

	const direct = $derived(divisions.find((d) => d.id === division));
	const directPhone = $derived(direct?.phone);

	function validate() {
		const next: Record<string, string> = {};
		if (!from.trim()) next.from = 'Укажите город или адрес отправления';
		if (!to.trim()) next.to = 'Укажите город или адрес доставки';
		const digits = phone.replace(/\D/g, '');
		if (digits.length < 10) next.phone = 'Введите телефон с кодом города или оператора';
		if (!consent) next.consent = 'Отметьте согласие на обработку персональных данных';
		return next;
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (status === 'sending') return;
		errors = validate();
		formError = '';
		const first = Object.keys(errors)[0];
		if (first) {
			document.getElementById(`lead-${first}`)?.focus();
			return;
		}
		status = 'sending';
		try {
			const response = await fetch('/api/lead', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					division,
					from,
					to,
					cargo,
					mass,
					dims,
					company: companyName,
					phone,
					consent,
					website,
					page: page.url.pathname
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
		await tick();
		document.getElementById('lead-from')?.focus();
	}
</script>

<section class="lead-section" id="raschet" aria-labelledby="raschet-title">
	<div class="wrap grid">
		<div class="intro">
			<h2 class="display h-section" id="raschet-title">Рассчитать перевозку</h2>
			<p class="lead">
				Опишите маршрут и груз. Логист подберёт транспорт, посчитает ставку и перезвонит.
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
			<p class="b2b">Работаем только с юридическими лицами и ИП.</p>
		</div>

		{#if status === 'sent'}
			<div class="done">
				<h3 class="display h-block" tabindex="-1" bind:this={doneTitle}>Заявка отправлена</h3>
				<p>
					Логист изучит параметры и перезвонит по номеру {phone}. Если удобнее не ждать, позвоните сами:
					<a class="link nums" href={company.phoneHref}>{company.phone}</a>.
				</p>
				<button class="btn btn-ghost" type="button" onclick={again}>Отправить ещё одну</button>
			</div>
		{:else}
			<form class="form" novalidate onsubmit={submit}>
				<fieldset class="directions">
					<legend>Направление</legend>
					<div class="direction-list">
						{#each divisions as d (d.id)}
							<label class="direction">
								<input type="radio" name="division" value={d.id} bind:group={division} />
								<span class="sign sign-on-light sign-{d.id}">{d.sign}</span>
							</label>
						{/each}
					</div>
				</fieldset>

				<div class="row two">
					<label for="lead-from">
						<span>Откуда <span class="req" aria-hidden="true">*</span></span>
						<input id="lead-from" class="field" type="text" required autocomplete="off" placeholder="Москва" bind:value={from} aria-invalid={!!errors.from} aria-describedby={errors.from ? 'lead-from-error' : undefined} />
						{#if errors.from}<span class="error" id="lead-from-error">{errors.from}</span>{/if}
					</label>
					<label for="lead-to">
						<span>Куда <span class="req" aria-hidden="true">*</span></span>
						<input id="lead-to" class="field" type="text" required autocomplete="off" placeholder="Екатеринбург" bind:value={to} aria-invalid={!!errors.to} aria-describedby={errors.to ? 'lead-to-error' : undefined} />
						{#if errors.to}<span class="error" id="lead-to-error">{errors.to}</span>{/if}
					</label>
				</div>

				<label for="lead-cargo">
					<span>Что везём</span>
					<input id="lead-cargo" class="field" type="text" autocomplete="off" placeholder="Оборудование на паллетах" bind:value={cargo} />
				</label>

				<div class="row two">
					<label for="lead-mass">
						<span>Масса, т</span>
						<input id="lead-mass" class="field nums" type="text" inputmode="decimal" autocomplete="off" bind:value={mass} />
					</label>
					<label for="lead-dims">
						<span>Габариты Д × Ш × В, м</span>
						<input id="lead-dims" class="field nums" type="text" autocomplete="off" bind:value={dims} />
					</label>
				</div>

				<div class="row two">
					<label for="lead-company">
						<span>Компания или ИНН</span>
						<input id="lead-company" class="field" type="text" autocomplete="organization" bind:value={companyName} />
					</label>
					<label for="lead-phone">
						<span>Телефон <span class="req" aria-hidden="true">*</span></span>
						<input id="lead-phone" class="field nums" type="tel" required inputmode="tel" autocomplete="tel" placeholder="+7" bind:value={phone} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'lead-phone-error' : undefined} />
						{#if errors.phone}<span class="error" id="lead-phone-error">{errors.phone}</span>{/if}
					</label>
				</div>

				<div class="trap" aria-hidden="true">
					<label>Сайт <input type="text" tabindex="-1" autocomplete="off" bind:value={website} /></label>
				</div>

				<div class="consent">
					<label class="consent-label" for="lead-consent">
						<input id="lead-consent" type="checkbox" required bind:checked={consent} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'lead-consent-error' : undefined} />
						<span>Даю согласие на обработку персональных данных и принимаю <a class="link" href="/politika">политику конфиденциальности</a></span>
					</label>
					{#if errors.consent}<span class="error" id="lead-consent-error">{errors.consent}</span>{/if}
				</div>

				<div class="submit">
					<button class="btn btn-primary" type="submit" disabled={status === 'sending'}>
						{status === 'sending' ? 'Отправляем…' : 'Отправить заявку'}
					</button>
					{#if formError}
						<p class="error" role="alert">
							{formError} <a class="link nums" href={company.phoneHref}>{company.phone}</a>
						</p>
					{/if}
				</div>
				<p class="hint"><span class="req" aria-hidden="true">*</span> Обязательные поля: маршрут и телефон.</p>
			</form>
		{/if}
	</div>
</section>

<style>
	.lead-section {
		padding-block: clamp(4rem, 9vw, 8rem);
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
		font-size: 2.25rem;
		line-height: 1.1;
	}

	.b2b {
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	.form,
	.done {
		display: grid;
		gap: 1.25rem;
		padding: clamp(1.25rem, 3vw, 2.5rem);
		border-radius: 1.5rem;
		background: #fff;
		box-shadow: 0 30px 60px -40px rgb(3 8 30 / 0.6);
	}

	.done {
		align-self: start;
		align-content: start;
		justify-items: start;
	}

	.row {
		display: grid;
		gap: 1.25rem;
	}

	label > span:first-child,
	legend {
		display: block;
		margin-bottom: 0.4rem;
		font-size: 0.875rem;
		font-weight: 550;
		color: var(--color-muted);
	}

	.directions {
		min-width: 0;
	}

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

	.req {
		color: var(--color-alert);
	}

	.hint {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.done h3:focus {
		outline: none;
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

	.consent-label > span:first-child,
	.consent-label span {
		margin: 0;
		font-size: inherit;
		font-weight: 400;
		color: var(--color-ink);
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
	}
</style>
