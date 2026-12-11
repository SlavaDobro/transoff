<script lang="ts">
	/*
	  «Что сообщить логисту» как записка, которая пишется сама.
	  Слева шесть вопросов с готовыми ответами-кнопками, справа записка логисту: каждая строка
	  заполняется по ответу, а огонёк над запиской загорается. Записку можно скопировать для мессенджера
	  или перенести в заявку внизу страницы: адреса попадают в поля маршрута, остальное в комментарий.
	*/
	import { draft } from '#lib/lead.svelte.ts';

	let { title }: { title: string } = $props();

	const TIMES = ['Ко времени, есть окно выгрузки', 'На РЦ по записи', 'В течение дня'] as const;
	const MASSES = ['до 1,5 т', 'до 5 т', 'больше 5 т'] as const;
	const OFTEN = ['Разово', 'Регулярно'] as const;
	const ACCESS = ['Нужен въезд в центр', 'Ограничение по высоте', 'Ограничение по массе', 'Нужен определённый кузов'] as const;
	const VAT = ['С НДС', 'Без НДС'] as const;
	const PAY = ['Отсрочка платежа', 'ЭДО'] as const;

	let from = $state('');
	let to = $state('');
	let time = $state('');
	let mass = $state('');
	let pallets = $state(false);
	let cold = $state(false);
	let often = $state('');
	let access = $state<string[]>([]);
	let free = $state(false);
	let vat = $state('');
	let pay = $state<string[]>([]);

	const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
	const list = (xs: (string | false)[]) => xs.filter(Boolean).join(', ');

	/** Строки записки: пустая строка значит, что ответа пока нет. */
	const lines = $derived([
		{
			label: 'Маршрут',
			value: from.trim() || to.trim() ? `${from.trim() || '…'} → ${to.trim() || '…'}` : ''
		},
		{ label: 'Время', value: time && low(time) },
		{ label: 'Груз', value: list([mass, pallets && 'на паллетах', cold && 'нужен температурный режим']) },
		{ label: 'Отгрузки', value: often && low(often) },
		{ label: 'Въезд', value: free ? 'ограничений нет' : list(access.map(low)) },
		{ label: 'Оплата', value: list([vat && low(vat), ...pay.map((p) => (p === 'ЭДО' ? p : low(p)))]) }
	]);
	const known = $derived(lines.filter((l) => l.value).length);

	const text = $derived(
		['Здравствуйте! Нужна перевозка по городу.', ...lines.filter((l) => l.value).map((l) => `${l.label}: ${l.value}.`)].join(
			'\n'
		)
	);

	// «Ограничений нет» снимает остальные отметки и наоборот
	function toggleFree() {
		if (free) access = [];
	}
	function toggleAccess() {
		if (access.length) free = false;
	}

	/** Перенос в заявку: адреса в маршрут, остальные строки в комментарий. */
	function send() {
		draft.division = 'gorod';
		draft.from = from.trim();
		draft.to = to.trim();
		draft.details = lines
			.slice(1)
			.filter((l) => l.value)
			.map((l) => `${l.label}: ${l.value}.`)
			.join(' ');
	}

	let copied = $state('');
	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
			copied = 'Текст записки скопирован. Его можно отправить логисту в мессенджер.';
		} catch {
			copied = 'Не получилось скопировать. Выделите текст записки и скопируйте вручную.';
		}
	}
</script>

<section class="note-section" aria-labelledby="brief-title">
	<div class="wrap">
		<h2 class="display h-section" id="brief-title">{title}</h2>
		<p class="intro text">Ответьте на шесть вопросов, и записка для логиста соберётся сама. С ней расчёт займёт меньше времени.</p>

		<div class="grid">
			<form class="asks" onsubmit={(e) => e.preventDefault()}>
				<fieldset class:on={!!lines[0].value}>
					<legend><span class="dot" aria-hidden="true"></span>Откуда и куда</legend>
					<div class="pair">
						<label class="field-wrap">
							<span class="sub">Погрузка</span>
							<input class="field" type="text" autocomplete="off" placeholder="Город, адрес" bind:value={from} />
						</label>
						<label class="field-wrap">
							<span class="sub">Выгрузка</span>
							<input class="field" type="text" autocomplete="off" placeholder="Город, адрес" bind:value={to} />
						</label>
					</div>
				</fieldset>

				<fieldset class:on={!!time}>
					<legend><span class="dot" aria-hidden="true"></span>Когда нужно быть на месте</legend>
					<div class="chips">
						{#each TIMES as t (t)}
							<label class="chip"><input type="radio" name="note-time" value={t} bind:group={time} />{t}</label>
						{/each}
					</div>
				</fieldset>

				<fieldset class:on={!!lines[2].value}>
					<legend><span class="dot" aria-hidden="true"></span>Груз</legend>
					<div class="chips">
						{#each MASSES as m (m)}
							<label class="chip"><input type="radio" name="note-mass" value={m} bind:group={mass} />{m}</label>
						{/each}
						<label class="chip"><input type="checkbox" bind:checked={pallets} />На паллетах</label>
						<label class="chip"><input type="checkbox" bind:checked={cold} />Температурный режим</label>
					</div>
				</fieldset>

				<fieldset class:on={!!often}>
					<legend><span class="dot" aria-hidden="true"></span>Как часто</legend>
					<div class="chips">
						{#each OFTEN as o (o)}
							<label class="chip"><input type="radio" name="note-often" value={o} bind:group={often} />{o}</label>
						{/each}
					</div>
				</fieldset>

				<fieldset class:on={!!lines[4].value}>
					<legend><span class="dot" aria-hidden="true"></span>Въезд и ограничения у получателя</legend>
					<div class="chips">
						{#each ACCESS as a (a)}
							<label class="chip"
								><input type="checkbox" value={a} bind:group={access} onchange={toggleAccess} />{a}</label
							>
						{/each}
						<label class="chip"><input type="checkbox" bind:checked={free} onchange={toggleFree} />Ограничений нет</label>
					</div>
				</fieldset>

				<fieldset class:on={!!lines[5].value}>
					<legend><span class="dot" aria-hidden="true"></span>Оплата</legend>
					<div class="chips">
						{#each VAT as v (v)}
							<label class="chip"><input type="radio" name="note-vat" value={v} bind:group={vat} />{v}</label>
						{/each}
						{#each PAY as p (p)}
							<label class="chip"><input type="checkbox" value={p} bind:group={pay} />{p}</label>
						{/each}
					</div>
				</fieldset>
			</form>

			<aside class="note" aria-label="Записка логисту">
				<div class="note-head">
					<p class="note-title">Записка логисту</p>
					<p class="lights" aria-label="Заполнено {known} из 6">
						{#each lines as l (l.label)}
							<span class="light" class:on={!!l.value}></span>
						{/each}
					</p>
				</div>

				<p class="hello">Здравствуйте! Нужна перевозка по городу.</p>
				<dl class="rows">
					{#each lines as l (l.label)}
						<div class="row" class:empty={!l.value}>
							<dt>{l.label}</dt>
							<dd>
								{#if l.value}
									{#key l.value}<span class="val">{l.value}</span>{/key}
								{:else}
									<span class="blank">пока не указано</span>
								{/if}
							</dd>
						</div>
					{/each}
				</dl>

				<div class="note-actions">
					<a class="btn btn-primary" href="#raschet" onclick={send}>
						{known ? 'Перенести в заявку' : 'Перейти к заявке'}
					</a>
					<button class="btn copy" type="button" onclick={copy} disabled={!known}>Скопировать текст</button>
				</div>
				<p class="copied" role="status">{copied}</p>
			</aside>
		</div>
	</div>
</section>

<style>
	.note-section {
		padding-block: var(--section-y) var(--block-y);
	}

	.intro {
		max-width: 36rem;
		margin-top: 1rem;
		color: var(--color-body);
	}

	.grid {
		display: grid;
		gap: 2rem 4rem;
		margin-top: clamp(1.75rem, 1rem + 2vw, 3rem);
	}

	/* ——— вопросы ——— */
	.asks {
		display: grid;
	}

	fieldset {
		min-width: 0;
		margin: 0;
		padding: 1.25rem 0;
		border: 0;
	}

	fieldset + fieldset {
		border-top: 1px solid var(--color-line);
	}

	fieldset:first-child {
		padding-top: 0;
	}

	legend {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		width: 100%;
		margin-bottom: 0.85rem;
		padding: 0;
		font-weight: 550;
		color: var(--color-ink);
	}

	/* огонёк вопроса: пустой кружок, после ответа светится */
	.dot {
		flex: none;
		width: 0.6rem;
		height: 0.6rem;
		border: 1.5px solid var(--color-road);
		border-radius: 50%;
		transition:
			background-color 200ms ease-out,
			box-shadow 200ms ease-out;
	}

	.on .dot {
		background: var(--color-road);
		box-shadow: 0 0 0.6rem rgb(36 80 224 / 0.55);
	}

	.pair {
		display: grid;
		gap: 0.75rem;
	}

	.field-wrap {
		display: grid;
		gap: 0.35rem;
	}

	.sub {
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.field {
		width: 100%;
		min-height: 3rem;
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--color-line);
		border-radius: 0.75rem;
		background: #fff;
		font: inherit;
		font-size: 1rem;
		color: var(--color-ink);
	}

	.field:focus-visible {
		outline: 2px solid var(--color-road);
		outline-offset: 1px;
		border-color: transparent;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.chip {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-line);
		border-radius: 999px;
		background: #fff;
		font-size: 0.9375rem;
		color: var(--color-body);
		cursor: pointer;
		user-select: none;
		transition:
			background-color 150ms ease-out,
			border-color 150ms ease-out,
			color 150ms ease-out;
	}

	.chip input {
		position: absolute;
		inset: 0;
		opacity: 0;
		margin: 0;
		cursor: pointer;
	}

	@media (hover: hover) {
		.chip:hover {
			border-color: var(--color-road);
		}
	}

	.chip:has(:checked) {
		border-color: var(--color-road);
		background: var(--color-road);
		color: #fff;
	}

	.chip:has(:focus-visible) {
		outline: 2px solid var(--color-road);
		outline-offset: 2px;
	}

	/* ——— записка ——— */
	.note {
		align-self: start;
		display: grid;
		gap: 1.25rem;
		padding: clamp(1.25rem, 1rem + 1.5vw, 2.25rem);
		border-radius: 1.25rem;
		background: #fff;
		box-shadow: 0 24px 48px -32px rgb(3 8 30 / 0.5);
	}

	.note-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 1rem;
		border-bottom: 1px dashed var(--color-line);
	}

	.note-title {
		font-weight: 550;
		color: var(--color-ink);
	}

	.lights {
		display: flex;
		gap: 0.4rem;
	}

	.light {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		background: var(--color-line);
		transition:
			background-color 300ms ease-out,
			box-shadow 300ms ease-out;
	}

	.light.on {
		background: var(--color-road);
		box-shadow: 0 0 0.6rem rgb(36 80 224 / 0.6);
	}

	.hello {
		color: var(--color-ink);
	}

	.rows {
		display: grid;
		gap: 0.7rem;
		margin: 0;
	}

	.row {
		display: grid;
		grid-template-columns: 6rem minmax(0, 1fr);
		gap: 1rem;
		font-size: 0.9375rem;
	}

	dt {
		color: var(--color-muted);
	}

	dd {
		margin: 0;
		color: var(--color-ink);
		overflow-wrap: anywhere;
	}

	.blank {
		color: var(--color-muted);
		opacity: 0.7;
	}

	.note-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		padding-top: 0.25rem;
	}

	.copy {
		border: 1px solid var(--color-line);
		background: transparent;
		color: var(--color-ink);
	}

	.copy:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.copied {
		min-height: 1.25rem;
		font-size: 0.875rem;
		color: var(--color-muted);
	}

	.copied:empty {
		display: none;
	}

	/* новая строка записки проявляется, будто её только что дописали */
	@media (prefers-reduced-motion: no-preference) {
		.val {
			display: inline-block;
			animation: write 260ms ease-out both;
		}
	}

	@keyframes write {
		from {
			opacity: 0;
			translate: 0 4px;
		}
	}

	@media (min-width: 40rem) {
		.pair {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 64rem) {
		.grid {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			align-items: start;
		}

		/* записка едет рядом с вопросами, пока их заполняют */
		.note {
			position: sticky;
			top: 6rem;
		}
	}
</style>
