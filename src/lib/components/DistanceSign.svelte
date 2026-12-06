<script lang="ts">
	/*
	  Указатель расстояний, как синий знак на трассе: города и километры от Москвы.
	  Расстояния по автодорогам, округлены до 5–100 км; точный маршрут считает логист.
	*/
	const ROWS = [
		{ city: 'Санкт-Петербург', km: 705 },
		{ city: 'Минск', km: 715 },
		{ city: 'Казань', km: 815 },
		{ city: 'Ростов-на-Дону', km: 1070 },
		{ city: 'Екатеринбург', km: 1790 },
		{ city: 'Новосибирск', km: 3300 },
		{ city: 'Владивосток', km: 9200 }
	];
	const km = (n: number) => n.toLocaleString('ru-RU');
</script>

<figure class="sign-board">
	<div class="plate">
		<dl>
			{#each ROWS as row (row.city)}
				<div class="row">
					<dt>{row.city}</dt>
					<dd class="nums">{km(row.km)}<span> км</span></dd>
				</div>
			{/each}
		</dl>
	</div>
	<div class="posts" aria-hidden="true"></div>
	<figcaption>Расстояния от Москвы по трассе, округлены</figcaption>
</figure>

<style>
	.sign-board {
		display: grid;
		max-width: 30rem;
		margin-left: auto;
	}

	/* две стойки под табличкой */
	.posts {
		height: clamp(2rem, 5vw, 3.5rem);
		margin-inline: 22%;
		background:
			linear-gradient(90deg, #8d9bc2, #4c5a80) left / 0.45rem 100% no-repeat,
			linear-gradient(90deg, #8d9bc2, #4c5a80) right / 0.45rem 100% no-repeat;
		mask-image: linear-gradient(#000 40%, transparent);
	}

	/* синяя табличка с белой каймой, как знак 6.12 */
	.plate {
		position: relative;
		overflow: hidden;
		padding: 0.4rem;
		border-radius: 1.1rem;
		background: var(--color-road);
		box-shadow:
			0 1.5rem 3rem -1rem rgb(2 8 30 / 0.7),
			0 0 0 1px rgb(255 255 255 / 0.08);
	}

	dl {
		display: grid;
		padding: clamp(0.9rem, 2vw, 1.25rem) clamp(1rem, 2.4vw, 1.5rem);
		border: 2px solid #fff;
		border-radius: 0.8rem;
		color: #fff;
	}

	.row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1.5rem;
		padding-block: 0.32rem;
		font-family: var(--font-display);
		font-size: clamp(1.125rem, 1rem + 0.6vw, 1.5rem);
		font-weight: 450;
		line-height: 1.15;
	}

	dd {
		white-space: nowrap;
		font-weight: 500;
	}

	dd span {
		font-size: 0.7em;
		font-weight: 400;
		opacity: 0.85;
	}

	figcaption {
		margin-top: 0.5rem;
		font-size: 0.875rem;
		color: var(--color-haze);
	}

	/* полоса света от фар проходит по табличке один раз, светоотражающие буквы вспыхивают */
	.plate::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			100deg,
			transparent 35%,
			rgb(255 255 255 / 0.05) 42%,
			rgb(255 255 255 / 0.32) 50%,
			rgb(255 255 255 / 0.05) 58%,
			transparent 65%
		);
		background-size: 300% 100%;
		background-position: 120% 0;
		pointer-events: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.plate::after {
			animation: sweep 1.6s var(--ease-in-out) 0.5s both;
		}

		.row {
			animation: flare 1.6s var(--ease-out) 0.75s both;
		}
	}

	@keyframes sweep {
		from {
			background-position: 120% 0;
		}
		to {
			background-position: -20% 0;
		}
	}

	@keyframes flare {
		0%,
		20% {
			text-shadow: none;
		}
		40% {
			text-shadow:
				0 0 0.6rem rgb(255 255 255 / 0.9),
				0 0 1.4rem rgb(156 192 255 / 0.7);
		}
		100% {
			text-shadow: none;
		}
	}

	@media (max-width: 63.99rem) {
		.sign-board {
			margin-left: 0;
		}
	}
</style>
