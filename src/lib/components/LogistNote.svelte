<script lang="ts">
	/*
	  «Что сообщить логисту» одной фразой.
	  Крупное предложение с пропусками: машина, сколько рейсов, откуда и куда. Пропуски заполняются
	  прямо в тексте, кнопка переносит ответ в заявку внизу страницы. Остальное логист спросит сам.
	*/
	import { draft } from '#lib/lead.svelte.ts';

	let { title }: { title: string } = $props();

	const MASSES = ['до 1,5 т', 'до 5 т', 'до 10 т'] as const;
	const TRIPS = ['на один рейс', 'на регулярные рейсы'] as const;

	let mass = $state<string>(MASSES[0]);
	let trips = $state<string>(TRIPS[0]);
	let from = $state('');
	let to = $state('');

	/** Перенос в заявку: адреса в маршрут, машина и рейсы в комментарий. */
	function send() {
		draft.division = 'gorod';
		draft.from = from.trim();
		draft.to = to.trim();
		draft.details = `Нужна машина ${mass} ${trips}.`;
	}
</script>

<section class="phrase-section" aria-labelledby="brief-title">
	<div class="wrap">
		<h2 class="display h-section" id="brief-title">{title}</h2>

		<form class="phrase display" onsubmit={(e) => e.preventDefault()}>
			Нужна машина
			<span class="pick">
				<select aria-label="Грузоподъёмность машины" bind:value={mass}>
					{#each MASSES as m (m)}<option>{m}</option>{/each}
				</select>
			</span>
			<span class="pick">
				<select aria-label="Сколько рейсов" bind:value={trips}>
					{#each TRIPS as t (t)}<option>{t}</option>{/each}
				</select>
			</span>
			по маршруту
			<input class="blank ym-disable-keys" type="text" autocomplete="off" aria-label="Откуда" placeholder="откуда" size="7" bind:value={from} />
			<span class="arrow" aria-hidden="true">→</span>
			<input class="blank ym-disable-keys" type="text" autocomplete="off" aria-label="Куда" placeholder="куда" size="5" bind:value={to} />
		</form>

		<div class="foot">
			<a class="btn btn-primary" href="#raschet" onclick={send}>Передать логисту</a>
			<p class="rest">Окна выгрузки, пропуск и оплату логист уточнит, когда перезвонит.</p>
		</div>
	</div>
</section>

<style>
	.phrase-section {
		padding-block: var(--section-y) var(--block-y);
	}

	/* фраза крупно, пропуски выделены синим подчёркиванием, как строки бланка */
	.phrase {
		max-width: 62rem;
		margin-top: clamp(1.5rem, 1rem + 2vw, 2.75rem);
		font-size: clamp(1.5rem, 1rem + 2.4vw, 3rem);
		line-height: 1.6;
		color: var(--color-ink);
	}

	.pick {
		position: relative;
		display: inline-block;
	}

	/* стрелка выбора: в select её не нарисовать, поэтому на обёртке */
	.pick::after {
		content: '';
		position: absolute;
		right: 0.1em;
		top: 50%;
		width: 0.32em;
		height: 0.32em;
		border-right: 2px solid var(--color-road);
		border-bottom: 2px solid var(--color-road);
		translate: 0 -70%;
		rotate: 45deg;
		pointer-events: none;
	}

	select,
	.blank {
		max-width: 100%;
		margin: 0;
		padding: 0 0.1em;
		border: 0;
		border-bottom: 2px solid var(--color-road);
		border-radius: 0;
		background: transparent;
		font: inherit;
		color: var(--color-road);
		field-sizing: content;
	}

	select {
		appearance: none;
		padding-right: 0.85em;
		cursor: pointer;
	}

	.blank {
		min-width: 3.5em;
	}

	.blank::placeholder {
		color: var(--color-road);
		opacity: 0.45;
	}

	select:focus-visible,
	.blank:focus-visible {
		outline: 2px solid var(--color-road);
		outline-offset: 4px;
		border-radius: 0.25rem;
	}

	.arrow {
		color: var(--color-muted);
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem 1.75rem;
		margin-top: clamp(1.5rem, 1rem + 1.5vw, 2.5rem);
	}

	.rest {
		max-width: 26rem;
		font-size: 0.9375rem;
		color: var(--color-muted);
	}
</style>
