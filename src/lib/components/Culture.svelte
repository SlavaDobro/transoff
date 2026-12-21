<script lang="ts">
	/*
	  «Корпоративная культура»: четыре принципа и четыре фото, связанные попарно.
	  Выбираешь принцип (или само фото), и его кадр в мозаике вырастает, остальные уступают место.
	  Высота мозаики постоянная, поэтому страница при этом не сдвигается.
	  Ниже слово директора с небольшим круглым фото.
	  На сервере фото берутся из медиатеки админки (item.image, ceo.photo). Пока их там нет и в демо,
	  из static/culture: {photo}-{ширина}.webp, ширины в WIDTHS, alt в company.ts.
	  Ширин много намеренно: если файл вдвое крупнее места на экране, браузер ужимает его на лету
	  и мелкие детали (лица, кирпичи, надписи) рябят.
	*/
	import { url } from '#lib/url.ts';
	import { nbsp } from '#lib/format.ts';
	import { pictureSrc, pictureSrcset } from '#lib/picture.ts';
	import type { Company } from '#lib/content/company.ts';

	let { culture, ceo }: { culture: Company['about']['culture']; ceo: Company['about']['ceo'] } = $props();

	const WIDTHS = [480, 640, 800, 960, 1200];
	const srcset = (photo: string) => WIDTHS.map((w) => `${url(`/culture/${photo}-${w}.webp`)} ${w}w`).join(', ');
	const face = (w: number) => url(`/team/anton-shaulov-krug-${w}.webp`);

	let active = $state(0);

	/** Мозаика из двух рядов по два кадра. */
	const rows = $derived([culture.items.slice(0, 2), culture.items.slice(2, 4)]);
</script>

<section class="culture" id="kultura" aria-labelledby="culture-title">
	<div class="wrap">
		<div class="split">
			<div class="words">
				<h2 class="display h-section" id="culture-title">{culture.title}</h2>
				<p class="intro-text">{nbsp(culture.text)}</p>
			</div>

			<div class="mosaic">
				{#each rows as row, r (r)}
					<div class="line" class:grown={Math.floor(active / 2) === r}>
						{#each row as item, c (c)}
							{@const i = r * 2 + c}
							<!-- нажатие на фото дублирует кнопку принципа в списке, с клавиатуры работает она -->
							<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
							<figure class="shot" class:grown={active === i} onclick={() => (active = i)}>
								<img
									src={item.image ? pictureSrc(item.image, 800) : url(`/culture/${item.photo}-800.webp`)}
									srcset={item.image ? pictureSrcset(item.image) : srcset(item.photo)}
									sizes="(min-width: 40rem) 600px, 95vw"
									width={item.image?.w ?? 1200}
									height={item.image?.h ?? 800}
									style:--focus={item.focus}
									style:--focus-phone={item.focusPhone}
									alt={item.alt}
									loading="lazy"
									decoding="async"
								/>
							</figure>
						{/each}
					</div>
				{/each}
			</div>

			<ul class="rules">
				{#each culture.items as item, i (i)}
					<li>
						<button type="button" aria-pressed={active === i} onclick={() => (active = i)}>
							<span class="rule-title">{item.title}</span>
							<span class="rule-text">{nbsp(item.text)}</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>

		<figure class="ceo">
			<figcaption class="person">
				<img
					class="face"
					src={ceo.photo ? pictureSrc(ceo.photo, 240) : face(240)}
					srcset={ceo.photo ? pictureSrcset(ceo.photo) : `${face(160)} 160w, ${face(240)} 240w, ${face(400)} 400w`}
					sizes="(min-width: 48rem) 120px, 96px"
					width="240"
					height="240"
					alt={ceo.photoAlt}
					loading="lazy"
					decoding="async"
				/>
				<span class="person-text">
					<span class="person-name">{ceo.name}</span>
					<span class="person-role">{ceo.role}</span>
					<a class="link person-tg" href={ceo.telegram.href} target="_blank" rel="noopener">{ceo.telegram.label}</a>
				</span>
			</figcaption>
			<blockquote class="display">
				<p>«{nbsp(ceo.quote)}»</p>
			</blockquote>
		</figure>
	</div>
</section>

<style>
	.culture {
		padding-bottom: var(--section-y);
	}

	.split {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.75rem;
	}

	.words {
		display: grid;
		gap: 1rem;
		align-content: start;
	}

	.intro-text {
		max-width: 32rem;
		color: var(--color-body);
	}

	/* ——— мозаика ——— */
	.mosaic {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		height: clamp(19rem, 92vw, 32rem);
	}

	.line {
		display: flex;
		flex: 1 1 0;
		gap: 0.5rem;
		min-height: 0;
	}

	.line.grown {
		flex-grow: 1.6;
	}

	.shot {
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		margin: 0;
		overflow: hidden;
		border-radius: 0.75rem;
		background: var(--color-line);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* в ряду без выбранного кадра фото разной ширины, чтобы мозаика не стала таблицей */
	.line:first-child .shot:first-child,
	.line:last-child .shot:last-child {
		flex-grow: 1.3;
	}

	.line.grown .shot {
		flex-grow: 1;
	}

	.line.grown .shot.grown {
		flex-grow: 2;
	}

	.shot img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--focus-phone, var(--focus, 50% 50%));
	}

	@media (min-width: 40rem) {
		.shot img {
			object-position: var(--focus, 50% 50%);
		}
	}

	/* невыбранные кадры в вечерней синеве, выбранный в полном свете */
	.shot::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: rgb(7 15 51 / 0.34);
		outline: 1px solid rgb(0 0 0 / 0.1);
		outline-offset: -1px;
		transition: background-color 250ms ease-out;
		pointer-events: none;
	}

	.shot.grown::after {
		background: transparent;
	}

	@media (hover: hover) {
		.shot:not(.grown):hover::after {
			background: rgb(7 15 51 / 0.12);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.line,
		.shot {
			transition: flex-grow 450ms var(--ease-out);
		}
	}

	/* ——— принципы ——— */
	.rules {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		overflow-wrap: break-word;
	}

	.rules li + li {
		border-top: 1px solid var(--color-line);
	}

	.rules button {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.15rem;
		width: 100%;
		padding: 0.85rem 0 0.85rem 1.75rem;
		text-align: start;
		touch-action: manipulation;
	}

	/* отклик на палец сразу, до отпускания */
	.rules button:active .rule-title {
		color: var(--color-road);
	}

	/* огонёк принципа: горит у выбранного */
	.rules button::before {
		content: '';
		position: absolute;
		left: 0.15rem;
		top: 1.375rem;
		width: 0.625rem;
		height: 0.625rem;
		border: 1.5px solid var(--color-edge);
		border-radius: 50%;
		transition:
			background-color 200ms ease-out,
			border-color 200ms ease-out,
			box-shadow 200ms ease-out;
	}

	.rules button[aria-pressed='true']::before {
		border-color: var(--color-road);
		background: var(--color-road);
		box-shadow: 0 0 0.75rem rgb(36 80 224 / 0.6);
	}

	.rule-title {
		font-size: 1.1875rem;
		font-weight: 550;
		line-height: 1.35;
		color: var(--color-ink);
		transition: color 200ms ease-out;
	}

	.rules button[aria-pressed='true'] .rule-title {
		color: var(--color-road);
	}

	@media (hover: hover) {
		.rules button:hover .rule-title {
			color: var(--color-road);
		}
	}

	.rule-text {
		line-height: 1.45;
		color: var(--color-body);
	}

	/* ——— слово директора ——— */
	.ceo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		margin: var(--block-y) 0 0;
		padding-top: var(--block-y);
		background: var(--seam);
	}

	.person {
		display: flex;
		align-items: center;
		gap: 1.25rem;
	}

	.face {
		flex: none;
		width: 6rem;
		height: 6rem;
		border-radius: 50%;
		/* фото из админки может быть не квадратным: в круг идёт середина кадра, без сплющивания */
		object-fit: cover;
		background: radial-gradient(90% 90% at 70% 15%, rgb(47 92 220 / 0.9), transparent 75%) var(--color-night);
	}

	.person-text {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		overflow-wrap: anywhere;
		justify-items: start;
		line-height: 1.35;
	}

	.person-name {
		font-size: 1.1875rem;
		font-weight: 550;
		color: var(--color-ink);
	}

	.person-role {
		font-size: 0.9375rem;
		color: var(--color-muted);
	}

	.person-tg {
		display: inline-flex;
		align-items: center;
		min-height: 2.25rem;
		font-size: 0.9375rem;
	}

	blockquote p {
		max-width: 44rem;
		font-size: clamp(1.3125rem, 1rem + 1.1vw, 1.875rem);
		line-height: 1.35;
		letter-spacing: -0.01em;
		color: var(--color-ink);
	}

	@media (min-width: 48rem) {
		.face {
			width: 7.5rem;
			height: 7.5rem;
		}

		/* планшет: принципы в два столбца, чтобы мозаика и список были на экране вместе */
		.rules {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 2.5rem;
		}

		.rules li:nth-child(2) {
			border-top: 0;
		}
	}

	/* слева текст и принципы, справа мозаика на всю высоту; директор в тех же колонках */
	@media (min-width: 64rem) {
		.split,
		.ceo {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			column-gap: 4rem;
		}

		.split {
			grid-template-rows: auto 1fr;
			row-gap: 2rem;
		}

		.mosaic {
			grid-column: 2;
			grid-row: 1 / span 2;
			height: 100%;
			min-height: 34rem;
			gap: 0.75rem;
		}

		.line {
			gap: 0.75rem;
		}

		.rules {
			grid-template-columns: minmax(0, 1fr);
			align-content: end;
		}

		.rules li:nth-child(2) {
			border-top: 1px solid var(--color-line);
		}

		.ceo {
			align-items: center;
		}
	}
</style>
