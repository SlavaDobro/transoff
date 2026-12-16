<script lang="ts">
	import { url } from '#lib/url.ts';
	/*
	  «Нам доверяют свои грузы»: логотипы клиентов с transoff.ru.
	  Росатом и OZON убраны по просьбе заказчика (2026-12-16), не возвращать без его согласия.
	  Все приведены к одному виду: белый знак на прозрачном фоне (static/clients, webp).
	  Высота подобрана по площади: широкий логотип ниже квадратного, чтобы все весили одинаково.
	*/
	const CLIENTS = [
		{ id: 'gazpromneft', name: 'Газпром нефть', w: 377, h: 180 },
		{ id: 'severstal', name: 'Северсталь', w: 159, h: 180 },
		{ id: 'wildberries', name: 'Wildberries', w: 480, h: 131 },
		{ id: 'askona', name: 'Askona', w: 476, h: 111 },
		{ id: 'tn', name: 'ТЕХНОНИКОЛЬ', w: 179, h: 180, k: 0.85 },
		{ id: 'rusprodukt', name: 'Русский продукт', w: 342, h: 180 },
		{ id: 'arhbum', name: 'АрхБум', w: 295, h: 156 },
		{ id: 'sintec', name: 'SINTEC Group', w: 180, h: 180, k: 0.8 },
		{ id: 'polyplastic', name: 'Полипластик', w: 285, h: 180 }
	];

	/** Высота в em: квадратный знак около 3,4em, длинный пропорционально ниже. */
	const size = (c: (typeof CLIENTS)[number]) => Math.min(3.4, 4 / Math.sqrt(c.w / c.h)) * (c.k ?? 1);
</script>

<div class="clients">
	<h2 class="title">Среди наших клиентов</h2>
	<ul>
		{#each CLIENTS as c (c.id)}
			<li>
				<img
					src={url(`/clients/${c.id}.webp`)}
					alt={c.name}
					width={c.w}
					height={c.h}
					loading="lazy"
					decoding="async"
					style:height="{size(c).toFixed(2)}em"
				/>
			</li>
		{/each}
	</ul>
</div>

<style>
	.clients {
		display: grid;
		gap: clamp(1.5rem, 3vw, 2.25rem);
		margin-top: var(--block-y);
		padding-top: var(--block-y);
		border-top: 1px solid rgb(255 255 255 / 0.16);
	}

	.title {
		font-size: 0.9375rem;
		font-weight: 500;
		color: var(--color-haze);
	}

	ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 2rem 1rem;
		align-items: center;
		justify-items: center;
		font-size: 0.8rem;
	}

	img {
		display: block;
		width: auto;
		max-width: 100%;
		opacity: 0.88;
	}

	/* девять логотипов: на телефоне и планшете сетка 3 × 3 без пустых мест */
	@media (min-width: 40rem) {
		ul {
			font-size: 0.9rem;
		}
	}

	@media (min-width: 64rem) {
		/* пять в ряд, второй ряд из четырёх по центру */
		ul {
			display: flex;
			flex-wrap: wrap;
			justify-content: center;
			gap: 2.5rem 3rem;
			font-size: 1rem;
		}

		li {
			display: flex;
			justify-content: center;
			flex: 0 0 calc((100% - 4 * 3rem) / 5);
		}
	}
</style>
