<script lang="ts">
	/*
	  «Стоянка»: настоящие фото машин Трансофф в один ряд на одной высоте, каждый кадр целиком.
	  На широком экране ряд едет вбок, пока страница прокручивается: машины проезжают мимо.
	  На телефоне, без поддержки scroll-driven анимаций или при «уменьшить движение»
	  это обычная лента с горизонтальной прокруткой и примагничиванием к кадрам.
	  Файлы лежат в static/fleet: {name}-420.webp и {name}-840.webp, по высоте.
	*/
	import { url } from '#lib/url.ts';
	import type { FleetShot } from '#lib/content/fleet.ts';

	let { shots, label, title }: { shots: FleetShot[]; label: string; title?: string } = $props();

	// ширина кадра на экране: высота ленты (до 24rem = 384px) × пропорция; для телефона 15rem = 240px
	const sizes = (s: FleetShot) =>
		`(min-width: 64rem) ${Math.round((384 * s.w) / s.h)}px, ${Math.round((240 * s.w) / s.h)}px`;
</script>

<div class="lot">
	{#if title}
		<h2 class="wrap display lot-title">{title}</h2>
	{/if}
	<!-- tabindex: ленту можно прокрутить с клавиатуры -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="strip" tabindex="0" role="region" aria-label={label}>
		<ul class="track">
			{#each shots as s (s.name)}
				<li style:--ar="{s.w} / {s.h}">
					<figure>
						<img
							src={url(`/fleet/${s.name}-840.webp`)}
							srcset="{url(`/fleet/${s.name}-420.webp`)} {Math.round((420 * s.w) / s.h)}w, {url(
								`/fleet/${s.name}-840.webp`
							)} {s.w}w"
							sizes={sizes(s)}
							width={s.w}
							height={s.h}
							alt={s.alt}
							loading="lazy"
							decoding="async"
						/>
						<figcaption>{s.caption}</figcaption>
					</figure>
				</li>
			{/each}
		</ul>
	</div>
</div>

<style>
	.lot {
		/* левый край, как у .wrap */
		--edge: calc(max(0px, (100% - 96rem) / 2) + clamp(1rem, 4vw, 4.5rem));
		--h: 15rem;
	}

	.lot-title {
		margin-bottom: clamp(1.25rem, 1rem + 1vw, 2rem);
		font-size: clamp(1.5rem, 1.1rem + 1.4vw, 2.25rem);
		line-height: 1.15;
		color: var(--color-ink);
	}

	.strip {
		container-type: inline-size;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scroll-padding-inline: var(--edge);
		scrollbar-width: none;
	}

	.strip::-webkit-scrollbar {
		display: none;
	}

	.strip:focus-visible {
		outline: 2px solid var(--color-road);
		outline-offset: 4px;
	}

	.track {
		display: flex;
		gap: clamp(0.75rem, 1.5vw, 1.25rem);
		width: max-content;
		padding-inline: var(--edge);
		margin: 0;
		list-style: none;
	}

	li {
		scroll-snap-align: start;
	}

	figure {
		display: grid;
		gap: 0.75rem;
		margin: 0;
	}

	/* кадр целиком: высота общая, ширина по пропорции снимка */
	img {
		display: block;
		height: var(--h);
		width: auto;
		aspect-ratio: var(--ar);
		border-radius: 0.75rem;
		background: var(--color-line);
	}

	figcaption {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	/* огонёк перед подписью, как в отзывах */
	figcaption::before {
		content: '';
		flex: none;
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		background: var(--color-road);
		box-shadow: 0 0 0.5rem rgb(36 80 224 / 0.5);
	}

	@media (min-width: 48rem) {
		.lot {
			--h: clamp(16rem, 24vw, 24rem);
		}
	}

	/*
	  Широкий экран: ряд проезжает вбок за прокруткой страницы. overflow: clip не делает ленту
	  прокручиваемой, поэтому шкала view() берётся от страницы. Конец ряда упирается в правый край
	  ленты (100cqw), а если кадры короче ленты, ряд стоит на месте.
	*/
	@supports (animation-timeline: view()) {
		@media (min-width: 64rem) and (prefers-reduced-motion: no-preference) {
			.strip {
				overflow: clip;
				scroll-snap-type: none;
			}

			.strip:focus-visible {
				outline: none;
			}

			.track {
				animation: pass linear both;
				animation-timeline: view();
				animation-range: cover 5% cover 95%;
			}
		}
	}

	@keyframes pass {
		from {
			translate: 0 0;
		}
		to {
			translate: min(0px, calc(100cqw - 100%)) 0;
		}
	}
</style>
