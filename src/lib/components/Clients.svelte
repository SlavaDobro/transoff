<script lang="ts">
	import { url } from '#lib/url.ts';
	import { pictureSrc } from '#lib/picture.ts';
	import type { Company } from '#lib/content/company.ts';
	/*
	  «Среди наших клиентов»: логотипы с transoff.ru, все одного вида: белый знак на прозрачном фоне.
	  На сервере заголовок и логотипы из админки: «Главная» → «Клиенты: логотипы» (c.image из её медиатеки).
	  Пока там пусто и в демо: company.clients и файлы static/clients/{id}.webp.
	  Высота подобрана по площади: широкий логотип ниже квадратного, чтобы все весили одинаково.
	*/
	type Client = Company['clients'][number];
	let { title, items }: { title: string; items: Client[] } = $props();

	/** Высота в em: квадратный знак около 3,4em, длинный пропорционально ниже. */
	const size = (c: Client) => Math.min(3.4, 4 / Math.sqrt(c.w / c.h)) * (c.k ?? 1);
</script>

<div class="clients">
	<h2 class="title">{title}</h2>
	<ul>
		{#each items as c, i (i)}
			<li>
				<img
					src={c.image ? pictureSrc(c.image, 400) : url(`/clients/${c.id}.webp`)}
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
