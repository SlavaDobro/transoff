<script lang="ts">
	/*
	  Фото машины Трансофф во всю ширину экрана, между блоками страницы направления.
	  Снимки настоящие, из автопарка заказчика, лежат в static/fleet в трёх ширинах.
	  При прокрутке кадр медленно смещается внутри рамки, как вид из окна.
	  Если включено «уменьшить движение» или браузер не умеет scroll-driven анимации, фото стоит на месте.
	*/
	import { url } from '#lib/url.ts';

	let {
		name,
		alt,
		caption,
		width,
		height,
		focus = '50% 50%'
	}: {
		/** имя файла без ширины: static/fleet/{name}-{800|1280|1920}.webp */
		name: string;
		alt: string;
		caption: string;
		/** размеры самого большого файла, для пропорции до загрузки */
		width: number;
		height: number;
		/** какая часть кадра остаётся в рамке на узких экранах */
		focus?: string;
	} = $props();

	const src = (w: number) => url(`/fleet/${name}-${w}.webp`);
</script>

<figure class="band">
	<div class="frame" style:--ar="{width} / {height}">
		<img
			src={src(1280)}
			srcset="{src(800)} 800w, {src(1280)} 1280w, {src(1920)} 1920w"
			sizes="100vw"
			{width}
			{height}
			{alt}
			loading="lazy"
			decoding="async"
			style:object-position={focus}
		/>
	</div>
	<figcaption class="wrap">{caption}</figcaption>
</figure>

<style>
	/* сверху отступ даёт предыдущий блок, снизу небольшой запас под подпись: следующий блок может быть тёмным */
	.band {
		margin: 0;
		padding-bottom: clamp(1.5rem, 1rem + 2vw, 2.75rem);
	}

	/* на телефоне рамка по пропорции снимка, чтобы машина влезала целиком; шире — полоса фиксированной высоты */
	.frame {
		overflow: hidden;
		aspect-ratio: var(--ar);
		background: var(--color-night);
	}

	@media (min-width: 48rem) {
		.frame {
			aspect-ratio: auto;
			height: clamp(18rem, 38vw, 34rem);
		}
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	figcaption {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding-top: 0.875rem;
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	/* огонёк, как у подписей в отзывах */
	figcaption::before {
		content: '';
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--color-road);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.5);
	}

	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			img {
				height: 112%;
				animation: drift linear both;
				animation-timeline: view();
				animation-range: entry 0% exit 100%;
			}
		}
	}

	@keyframes drift {
		from {
			translate: 0 -10%;
		}
		to {
			translate: 0 0;
		}
	}
</style>
