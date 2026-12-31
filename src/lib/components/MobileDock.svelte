<script lang="ts">
	/*
	  Пульт внизу экрана на телефоне: звонок и расчёт всегда под большим пальцем.
	  Появляется, когда первый экран с кнопками уже прокручен, и уходит, пока на экране
	  форма заявки, подвал или поля подбора машины (у них свои кнопки), а также пока открыта клавиатура.
	  Огонёк на кнопке звонка — цвет направления, чей телефон набирается.
	*/
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { route } from '#lib/url.ts';
	import { tel } from '#lib/format.ts';
	import type { Nav } from '#lib/content/site.ts';

	const nav = $derived(page.data.nav as Nav);
	const path = $derived(route(page.url.pathname));
	/** На странице направления звонок идёт логистам этого направления. */
	const division = $derived(nav.divisions.find((d) => path === '/' + d.path || path.startsWith('/' + d.path + '/')));
	const phone = $derived(division?.phone ?? nav.company.phone);
	const href = $derived(division?.phone ? tel(division.phone) : nav.company.phoneHref);

	let scrolled = $state(false);
	let covered = $state(0);
	let typing = $state(false);
	const shown = $derived(scrolled && covered === 0 && !typing);

	let observer: IntersectionObserver | undefined;
	const seen = new Set<Element>();

	function watch() {
		observer?.disconnect();
		seen.clear();
		covered = 0;
		observer = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.isIntersecting) seen.add(e.target);
					else seen.delete(e.target);
				}
				covered = seen.size;
			},
			{ rootMargin: '0px 0px -12% 0px' }
		);
		document.querySelectorAll('[data-dock-hide]').forEach((el) => observer!.observe(el));
	}

	function onScroll() {
		scrolled = window.scrollY > window.innerHeight * 0.6;
	}

	const isField = (t: EventTarget | null) =>
		t instanceof HTMLElement && t.matches('input:not([type=checkbox]):not([type=radio]), textarea, select');

	onMount(() => {
		onScroll();
		watch();
		return () => observer?.disconnect();
	});

	// новая страница: другие блоки, за которыми пульт прячется
	afterNavigate(() => {
		onScroll();
		watch();
	});
</script>

<svelte:window onscroll={onScroll} />
<svelte:document
	onfocusin={(e) => isField(e.target) && (typing = true)}
	onfocusout={(e) => isField(e.target) && (typing = false)}
/>

<div class="pult on-dark" class:shown inert={!shown}>
	<a class="call" {href} aria-label="Позвонить: {phone}">
		{#if division?.phone}<span class="light light-{division.id}" aria-hidden="true"></span>{/if}
		<svg viewBox="0 0 24 24" aria-hidden="true"
			><path
				d="M6.6 2.8 9 2.3a1 1 0 0 1 1.1.6l1.2 3a1 1 0 0 1-.3 1.1L9.4 8.4a12 12 0 0 0 6.2 6.2l1.4-1.6a1 1 0 0 1 1.1-.3l3 1.2a1 1 0 0 1 .6 1.1l-.5 2.4a1.6 1.6 0 0 1-1.6 1.3A16.6 16.6 0 0 1 5.3 4.4a1.6 1.6 0 0 1 1.3-1.6Z"
			/></svg
		>
	</a>
	<a class="btn btn-light go" href="#raschet">Рассчитать перевозку</a>
</div>

<style>
	.pult {
		position: fixed;
		z-index: 30;
		left: 0.75rem;
		right: 0.75rem;
		/* выше уведомления о cookie, пока оно открыто */
		bottom: calc(0.75rem + env(safe-area-inset-bottom) + var(--cookie-h, 0px));
		display: flex;
		gap: 0.5rem;
		padding: 0.375rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-night) 86%, transparent);
		backdrop-filter: blur(14px) saturate(1.4);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.12),
			0 1.25rem 2.5rem -0.75rem rgb(3 8 30 / 0.55);
		color: #fff;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 150ms var(--ease-out),
			translate 150ms var(--ease-out),
			visibility 0s 150ms;
	}

	.pult.shown {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 250ms var(--ease-out),
			translate 250ms var(--ease-out),
			bottom var(--drop, 0s) var(--ease-out),
			visibility 0s;
	}

	@media (prefers-reduced-motion: no-preference) {
		.pult {
			--drop: 250ms;
			translate: 0 0.75rem;
		}

		.pult.shown {
			translate: 0 0;
		}
	}

	.call {
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: 3.25rem;
		height: 3.25rem;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.1);
		transition: scale 150ms var(--ease-out);
	}

	.call:active {
		scale: 0.96;
	}

	.call svg {
		width: 1.35rem;
		height: 1.35rem;
		fill: currentColor;
	}

	/* огонёк направления, как на карте и в шапке */
	.light {
		position: absolute;
		top: 0.55rem;
		right: 0.55rem;
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		background: #5f8bff;
		box-shadow: 0 0 0.5rem #5f8bff;
	}

	.light-negabarit {
		background: var(--color-beacon);
		box-shadow: 0 0 0.5rem var(--color-beacon);
	}

	.light-gorod {
		background: #fff;
		box-shadow: 0 0 0.5rem rgb(255 255 255 / 0.8);
	}

	.go {
		flex: 1;
		min-height: 3.25rem;
		padding-inline: 1rem;
	}

	/* с 64rem кнопка расчёта и телефон есть в шапке */
	@media (min-width: 64rem) {
		.pult {
			display: none;
		}
	}
</style>
