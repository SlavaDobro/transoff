<script lang="ts">
	/*
	  Шаги как маршрут на карте вместо «01, 02, 03»: точка отправления — кольцо,
	  промежуточные этапы — остановки на линии, последний — метка назначения.
	  При прокрутке линия загорается от остановки к остановке (CSS scroll-driven animations).
	  Где это не поддерживается или включено «уменьшить движение», маршрут сразу горит целиком.
	  Порядок для экранных дикторов передаёт сам <ol>.
	*/
	import { nbsp } from '#lib/format.ts';

	let { items }: { items: { title: string; text: string }[] } = $props();
</script>

<ol class="route">
	{#each items as item, i (i)}
		{@const kind = i === 0 ? 'start' : i === items.length - 1 ? 'end' : 'stop'}
		<li class={kind}>
			<span class="mark" aria-hidden="true">
				{#if kind === 'end'}
					<svg viewBox="0 0 20 26"><path d="M10 25s8-8.2 8-14.2A8 8 0 0 0 2 10.8C2 16.8 10 25 10 25Z" /><circle cx="10" cy="10.5" r="3" /></svg>
				{/if}
			</span>
			<div class="body">
				<h3>{nbsp(item.title)}</h3>
				<p>{nbsp(item.text)}</p>
			</div>
		</li>
	{/each}
</ol>

<style>
	.route {
		--dim: var(--color-line);
		--lit: var(--color-road);
		--axis: 1rem; /* середина колонки с метками */
		--y: 1.35rem; /* высота центра метки от верха пункта */
		display: grid;
	}

	li {
		position: relative;
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		gap: 1rem;
		padding-block: 0.65rem 1.9rem;
		view-timeline: --leg block;
	}

	/* отрезок пути до следующей остановки: под ним серая дорога, сверху горящая линия */
	li:not(.end)::before,
	li:not(.end)::after {
		content: '';
		position: absolute;
		left: calc(var(--axis) - 1px);
		top: calc(0.65rem + var(--y));
		width: 2px;
		height: 100%;
		border-radius: 2px;
	}

	li:not(.end)::before {
		background: repeating-linear-gradient(var(--dim) 0 6px, transparent 6px 11px);
	}

	li:not(.end)::after {
		background: var(--lit);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.45);
		transform-origin: top;
	}

	.mark {
		position: relative;
		z-index: 1;
		justify-self: center;
		display: grid;
		place-items: center;
		width: 0.75rem;
		height: 0.75rem;
		margin-top: calc(var(--y) - 0.375rem);
		border-radius: 50%;
		background: var(--lit);
		box-shadow:
			0 0 0 0.3rem rgb(36 80 224 / 0.14),
			0 0 0.75rem rgb(36 80 224 / 0.5);
	}

	/* точка отправления: кольцо */
	.start .mark {
		width: 1.125rem;
		height: 1.125rem;
		margin-top: calc(var(--y) - 0.5625rem);
		border: 0.2rem solid var(--lit);
		background: var(--route-bg, var(--color-paper));
	}

	/* назначение: метка на карте */
	.end .mark {
		width: 1.25rem;
		height: auto;
		margin-top: calc(var(--y) - 1.3rem);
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

	.body {
		display: grid;
		gap: 0.35rem;
		max-width: 40rem;
	}

	h3 {
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.3;
		padding-top: calc(var(--y) - 0.7rem);
	}

	p {
		color: var(--color-body);
	}

	/* при прокрутке путь загорается: отрезок дотягивается до следующей остановки, метка вспыхивает */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			li:not(.end)::after {
				animation: draw linear both;
				animation-timeline: --leg;
				animation-range: cover 35% cover 62%;
			}

			.mark {
				animation: light linear both;
				animation-timeline: --leg;
				animation-range: cover 22% cover 36%;
			}
		}
	}

	@keyframes draw {
		from {
			transform: scaleY(0);
		}
		to {
			transform: scaleY(1);
		}
	}

	@keyframes light {
		from {
			opacity: 0.3;
			scale: 0.7;
		}
		to {
			opacity: 1;
			scale: 1;
		}
	}
</style>
