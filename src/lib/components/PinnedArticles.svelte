<script lang="ts">
	/*
	  Закреплённые статьи под «Корпоративной культурой»: карусель, где одна статья открыта целиком,
	  а следующая выглядывает сбоку. Листается стрелками, мышью (зажать и потянуть) и пальцем, сама не едет.
	  На сервере закреплённые статьи и обложки (a.image) задаёт админка: «О компании» → «Закреплённые статьи»,
	  обложка в самой статье. Пока там пусто и в демо: about.articles.pinned в company.ts, обложки в static/articles:
	  {photo}-800.webp и {photo}-1600.webp, пропорция 3:2.
	*/
	import { url } from '#lib/url.ts';
	import { nbsp } from '#lib/format.ts';
	import { dragScroll } from '#lib/drag-scroll.ts';
	import { pictureSrc, pictureSrcset, type Picture } from '#lib/picture.ts';

	type Pinned = {
		slug: string;
		title: string;
		category: string;
		lead: string;
		date: string;
		dateLabel: string;
		photo?: string;
		image?: Picture;
		alt: string;
		focus?: string;
	};

	const cover = (a: Pinned, w: number) => url(`/articles/${a.photo}-${w}.webp`);

	let { title, articles }: { title: string; articles: Pinned[] } = $props();

	/** «чек-лист» и подобные слова не рвутся по дефису. */
	const solid = (text: string) => nbsp(text).replace(/([а-яё])-(?=[а-яё])/gi, '$1\u2011');

	let strip: HTMLUListElement;
	let active = $state(0);

	/** Куда прокрутить ленту, чтобы открыть статью i. Последняя упирается в правый край. */
	function stop(i: number) {
		const first = strip.children[0] as HTMLElement;
		const card = strip.children[i] as HTMLElement;
		return Math.min(card.offsetLeft - first.offsetLeft, strip.scrollWidth - strip.clientWidth);
	}

	function track() {
		let best = 0;
		for (let i = 1; i < articles.length; i++) {
			if (Math.abs(stop(i) - strip.scrollLeft) < Math.abs(stop(best) - strip.scrollLeft)) best = i;
		}
		active = best;
	}

	function go(i: number) {
		const target = Math.max(0, Math.min(articles.length - 1, i));
		const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		strip.scrollTo({ left: stop(target), behavior: calm ? 'instant' : 'smooth' });
	}

	/** С клавиатуры: карточка, на которую перешли, открывается целиком. Мышь сюда не попадает. */
	function focused(e: FocusEvent, i: number) {
		if ((e.target as HTMLElement).matches(':focus-visible')) go(i);
	}

	/** Статья, с которой начали тянуть: короткого движения хватает, чтобы перейти к соседней. */
	let from = 0;
	const release = (dx: number) => go(Math.abs(dx) > 60 ? from - Math.sign(dx) : from);
</script>

<section class="pinned" aria-labelledby="pinned-title">
	<div class="wrap head">
		<h2 class="display h-block" id="pinned-title">{title}</h2>
		<div class="tools">
			<a class="link" href={url('/stati')}>Все статьи</a>
			{#if articles.length > 1}
				<div class="arrows">
					<button
						type="button"
						aria-label="Предыдущая статья"
						aria-disabled={active === 0}
						onclick={() => go(active - 1)}
					>
						<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4.5 6.5 10l5.5 5.5" /></svg>
					</button>
					<button
						type="button"
						aria-label="Следующая статья"
						aria-disabled={active === articles.length - 1}
						onclick={() => go(active + 1)}
					>
						<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4.5 13.5 10 8 15.5" /></svg>
					</button>
				</div>
			{/if}
		</div>
	</div>

	<ul
		class="cards"
		class:single={articles.length === 1}
		bind:this={strip}
		onscroll={track}
		onpointerdown={() => (from = active)}
		{@attach dragScroll(release)}
	>
		{#each articles as a, i (i)}
			<li class="card" class:open={active === i} onfocusin={(e) => focused(e, i)}>
				<div class="photo">
					<img
						src={a.image ? pictureSrc(a.image, 1600) : cover(a, 1600)}
						srcset={a.image ? pictureSrcset(a.image) : `${cover(a, 800)} 800w, ${cover(a, 1600)} 1600w`}
						sizes="(min-width: 64rem) 75vw, 85vw"
						width={a.image?.w ?? 1600}
						height={a.image?.h ?? 1067}
						style:--focus={a.focus}
						alt={a.alt}
						draggable="false"
						loading="lazy"
						decoding="async"
					/>
				</div>
				<div class="panel">
					<div class="name">
						<p class="meta">{a.category}, <time datetime={a.date}>{a.dateLabel}</time></p>
						<h3><a href={url(`/stati/${a.slug}`)} draggable="false">{solid(a.title)}</a></h3>
					</div>
					<p class="excerpt">{nbsp(a.lead)}</p>
				</div>
			</li>
		{/each}
	</ul>
</section>

<style>
	.pinned {
		/* левый край, как у .wrap */
		--edge: calc(max(0px, (100% - 96rem) / 2) + clamp(1rem, 4vw, 4.5rem));
		padding-bottom: var(--section-y);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.5rem;
		margin-bottom: clamp(1.25rem, 1rem + 1vw, 2rem);
	}

	.tools {
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
	}

	.tools .link {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 500;
	}

	.arrows {
		display: flex;
		gap: 0.75rem;
	}

	.arrows button {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid var(--color-edge);
		border-radius: 50%;
		color: var(--color-ink);
		touch-action: manipulation;
		transition:
			background-color 150ms var(--ease-out),
			border-color 150ms var(--ease-out),
			color 150ms var(--ease-out),
			scale 150ms var(--ease-out);
	}

	.arrows svg {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.arrows button[aria-disabled='true'] {
		border-color: var(--color-line);
		color: var(--color-edge);
		cursor: default;
	}

	.arrows button:not([aria-disabled='true']):active {
		scale: 0.96;
	}

	/* ——— лента ——— */
	.cards {
		display: flex;
		gap: clamp(0.75rem, 1.5vw, 1.25rem);
		padding-inline: var(--edge);
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scroll-padding-inline: var(--edge);
		scrollbar-width: none;
	}

	.cards::-webkit-scrollbar {
		display: none;
	}

	.cards:not(.single) {
		cursor: grab;
	}

	/* класс ставит dragScroll */
	.cards:global(.dragging) {
		scroll-snap-type: none;
		cursor: grabbing;
		user-select: none;
	}

	.card {
		position: relative;
		isolation: isolate;
		display: flex;
		flex: 0 0 88%;
		flex-direction: column;
		overflow: hidden;
		border-radius: 1rem;
		background: #fff;
		scroll-snap-align: start;
	}

	.card:last-child {
		scroll-snap-align: end;
	}

	.single .card {
		flex-basis: 100%;
	}

	.photo {
		position: relative;
		background: var(--color-line);
	}

	.photo img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		user-select: none;
	}

	/* закрытая статья в вечерней синеве, как невыбранные фото в мозаике выше */
	.photo::after {
		content: '';
		position: absolute;
		inset: 0;
		background: rgb(7 15 51 / 0.34);
		transition: background-color 250ms ease-out;
		pointer-events: none;
	}

	.open .photo::after {
		background: transparent;
	}

	.panel {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		align-content: start;
		padding: 1.125rem 1.125rem 1.375rem;
	}

	.name {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.4rem;
	}

	.meta {
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--color-muted);
	}

	.meta time {
		white-space: nowrap;
	}

	h3 {
		font-size: clamp(1.1875rem, 1.05rem + 0.5vw, 1.5rem);
		font-weight: 500;
		line-height: 1.25;
		letter-spacing: -0.01em;
		overflow-wrap: break-word;
		color: var(--color-ink);
		transition: color 150ms var(--ease-out);
	}

	/* ссылка накрывает всю карточку */
	h3 a::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: inherit;
	}

	h3 a:focus-visible {
		outline: none;
	}

	h3 a:focus-visible::after {
		border-radius: 1rem;
		outline: 3px solid var(--color-road);
		outline-offset: -3px;
	}

	.excerpt {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
		font-size: 1rem;
		line-height: 1.5;
		color: var(--color-body);
	}

	@media (hover: hover) {
		.arrows button:not([aria-disabled='true']):hover {
			border-color: var(--color-road);
			background: var(--color-road);
			color: #fff;
		}

		.card:hover h3 {
			color: var(--color-road);
		}
	}

	@media (min-width: 40rem) {
		.tools {
			flex: 0 0 auto;
		}
	}

	/* планшет и ПК: фото во всю карточку, подпись белой плашкой снизу */
	@media (min-width: 48rem) {
		.card {
			flex-basis: 80%;
			justify-content: flex-end;
			min-height: clamp(28rem, 38vw, 34rem);
		}

		/* фото под плашкой, а ссылка из заголовка накрывает карточку целиком, вместе с фото */
		.photo {
			position: absolute;
			inset: 0;
			z-index: -1;
		}

		.photo img {
			height: 100%;
			aspect-ratio: auto;
			object-position: var(--focus, 50% 50%);
		}

		.panel {
			margin: 0.5rem;
			padding: 1.25rem 1.5rem 1.375rem;
			border-radius: 0.625rem;
			background: #fff;
		}
	}

	@media (min-width: 64rem) {
		.panel {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 2.5rem;
		}

		.excerpt {
			align-self: end;
		}
	}
</style>
