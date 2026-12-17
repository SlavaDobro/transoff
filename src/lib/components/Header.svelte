<script lang="ts">
	import Logo from './Logo.svelte';
	import { route, url } from '#lib/url.ts';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import type { Nav } from '#lib/content/site.ts';

	const nav = $derived(page.data.nav as Nav);
	const path = $derived(route(page.url.pathname));

	let megaOpen = $state(false);
	let scrolled = $state(false);
	let dialog = $state<HTMLDialogElement>();
	let primary = $state<HTMLElement>();
	/** Escape закрыл панель: не открываем её снова, пока фокус не уйдёт из меню. */
	let muted = false;

	afterNavigate(() => {
		megaOpen = false;
		dialog?.close();
	});

	function onScroll() {
		scrolled = window.scrollY > 12;
	}

	// после перезагрузки в середине страницы шапка сразу получает фон
	onMount(onScroll);

	function onFocusOut(event: FocusEvent) {
		const next = event.relatedTarget as Node | null;
		if (!next || !(event.currentTarget as HTMLElement).contains(next)) {
			megaOpen = false;
			muted = false;
		}
	}

	function onFocusIn() {
		if (!muted) megaOpen = true;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !megaOpen) return;
		megaOpen = false;
		const active = document.activeElement;
		if (!primary || !active || !primary.contains(active)) return;
		muted = true;
		// фокус из закрытой панели возвращается на ссылку того же направления
		const column = active.closest('.mega section');
		if (column) {
			const index = [...column.parentElement!.children].indexOf(column);
			primary.querySelectorAll<HTMLAnchorElement>('.divisions a')[index]?.focus();
		}
	}

	const isCurrent = (href: string) => path === href || path.startsWith(href + '/');
</script>

<svelte:window onscroll={onScroll} onkeydown={onKeydown} />

<header class="header on-dark" class:solid={scrolled || megaOpen}>
	<div class="wrap bar">
		<a class="logo" href={url('/')} aria-label="TRANSOFF, на главную">
			<Logo />
		</a>

		<nav
			class="primary"
		bind:this={primary}
			aria-label="Направления перевозок"
			onpointerenter={(e) => e.pointerType === 'mouse' && (megaOpen = true)}
			onpointerleave={() => (megaOpen = false)}
			onfocusin={onFocusIn}
			onfocusout={onFocusOut}
		>
			<ul class="divisions">
				{#each nav.divisions as d (d.id)}
					<li>
						<a href={url(`/${d.path}`)} aria-current={isCurrent('/' + d.path) ? 'page' : undefined}>
							<span class="swatch swatch-{d.id}" aria-hidden="true"></span>
							{d.sign}
						</a>
					</li>
				{/each}
			</ul>

			<div class="mega" class:open={megaOpen}>
				<div class="wrap mega-grid">
					{#each nav.divisions as d (d.id)}
						{@const list = nav.services.filter((s) => s.division === d.id)}
						<section aria-label={d.sign}>
							<a class="sign sign-{d.id}" href={url(`/${d.path}`)} tabindex={megaOpen ? 0 : -1}>{d.sign}</a>
							{#if list.length}
								<ul>
									{#each list as s (s.path)}
										<li>
											<a href={url(`/${s.path}`)} tabindex={megaOpen ? 0 : -1} aria-current={path === '/' + s.path ? 'page' : undefined}>
												<span class="t">{s.title}</span>
												<span class="n">{s.note}</span>
											</a>
										</li>
									{/each}
								</ul>
							{:else}
								<ul>
									{#each d.points as point, ix (ix)}
										<li class="point">{point}</li>
									{/each}
								</ul>
							{/if}
						</section>
					{/each}
				</div>
			</div>
		</nav>

		<ul class="secondary">
			{#each nav.links.filter((l) => l.href !== '/vakansii') as link (link.href)}
				<li><a href={url(link.href)} aria-current={isCurrent(link.href) ? 'page' : undefined}>{link.label}</a></li>
			{/each}
		</ul>

		<a class="phone nums" href={nav.company.phoneHref}>{nav.company.phone}</a>
		<a class="btn btn-light cta" href="#raschet">Рассчитать</a>

		<button class="burger" type="button" aria-haspopup="dialog" onclick={() => dialog?.showModal()}>
			<span aria-hidden="true"></span>
			Меню
		</button>
	</div>
</header>

<dialog bind:this={dialog} class="menu on-dark" aria-label="Меню сайта">
	<div class="menu-bar wrap">
		<a class="logo" href={url('/')} aria-label="TRANSOFF, на главную">
			<Logo />
		</a>
		<button class="close" type="button" onclick={() => dialog?.close()}>Закрыть</button>
	</div>

	<div class="menu-body wrap">
		{#each nav.divisions as d (d.id)}
			{@const list = nav.services.filter((s) => s.division === d.id)}
			<section>
				<a class="sign sign-lg sign-{d.id}" href={url(`/${d.path}`)}>{d.sign}</a>
				{#if list.length}
					<ul>
						{#each list as s (s.path)}
							<li><a href={url(`/${s.path}`)}>{s.title}</a></li>
						{/each}
					</ul>
				{:else}
					<!-- у города нет отдельных услуг: коротко о том, что он даёт -->
					<ul class="menu-points">
						{#each d.points as point, ix (ix)}
							<li>{point}</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/each}

		<ul class="menu-links">
			{#each nav.links as link (link.href)}
				<li><a href={url(link.href)}>{link.label}</a></li>
			{/each}
		</ul>

		<!-- звонок и расчёт всегда внизу меню, сколько бы его ни листали -->
		<div class="menu-contact">
			<a class="btn btn-ghost menu-phone nums" href={nav.company.phoneHref}>{nav.company.phone}</a>
			<a class="btn btn-light" href="#raschet" onclick={() => dialog?.close()}>Рассчитать перевозку</a>
		</div>
	</div>
</dialog>

<style>
	.header {
		position: fixed;
		z-index: 40;
		inset: 0 0 auto 0;
		color: #fff;
		transition: background-color 200ms var(--ease-out);
	}

	.header.solid {
		background: color-mix(in srgb, var(--color-night) 82%, transparent);
		backdrop-filter: blur(14px) saturate(1.4);
		box-shadow: inset 0 -1px 0 rgb(255 255 255 / 0.08);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: clamp(1rem, 2.2vw, 2.25rem);
		height: 4.5rem;
	}

	.logo {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-right: auto;
		min-height: 2.75rem;
		/* логотип широкий: на самых узких экранах уменьшаем, чтобы рядом поместилась кнопка «Меню» */
		font-size: clamp(0.95rem, 4.8vw, 1.25rem);
	}

	.primary {
		align-self: stretch;
		display: none;
		align-items: center;
	}

	.divisions,
	.secondary {
		display: flex;
		align-items: center;
		gap: clamp(0.25rem, 1vw, 1rem);
	}

	.divisions a,
	.secondary a {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 0.85rem;
		border-radius: 999px;
		font-size: 0.9375rem;
		font-weight: 450;
		white-space: nowrap;
		color: var(--color-mist);
		transition: background-color 150ms var(--ease-out);
	}

	.divisions a {
		font-weight: 500;
		color: #fff;
	}

	.divisions a[aria-current='page'],
	.secondary a[aria-current='page'] {
		background: rgb(255 255 255 / 0.12);
	}

	@media (hover: hover) {
		.divisions a:hover,
		.secondary a:hover {
			background: rgb(255 255 255 / 0.1);
		}
	}

	/* огонёк направления, как точка на карте */
	.swatch {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: #5f8bff;
		box-shadow: 0 0 0.5rem #5f8bff;
	}

	.swatch-negabarit {
		background: var(--color-beacon);
		box-shadow: 0 0 0.5rem var(--color-beacon);
	}

	.swatch-gorod {
		background: #fff;
		box-shadow: 0 0 0.5rem rgb(255 255 255 / 0.8);
	}

	.secondary {
		display: none;
	}

	.phone {
		display: none;
		font-weight: 450;
		white-space: nowrap;
	}

	.cta {
		display: none;
		min-height: 2.75rem;
		padding-block: 0.5rem;
	}

	.burger,
	.close {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		padding: 0 0.9rem;
		border: 1px solid rgb(255 255 255 / 0.35);
		border-radius: 999px;
		font-weight: 500;
		font-size: 0.9375rem;
	}

	.burger span {
		width: 1.1rem;
		height: 0.55rem;
		border-block: 2px solid currentColor;
	}

	/* Панель со всеми услугами */
	.mega {
		position: absolute;
		inset: 100% 0 auto 0;
		background:
			radial-gradient(60% 140% at 85% 0%, rgb(23 58 163 / 0.55), transparent 70%),
			var(--color-night);
		border-top: 1px solid rgb(255 255 255 / 0.1);
		box-shadow: 0 2rem 3rem -1rem rgb(3 8 30 / 0.7);
		opacity: 0;
		visibility: hidden;
		translate: 0 -4px;
		transition:
			opacity 150ms var(--ease-out),
			translate 150ms var(--ease-out),
			visibility 0s 150ms;
	}

	.mega.open {
		opacity: 1;
		visibility: visible;
		translate: 0 0;
		transition:
			opacity 200ms var(--ease-out),
			translate 200ms var(--ease-out),
			visibility 0s;
	}

	@media (prefers-reduced-motion: reduce) {
		.mega {
			translate: none;
		}
	}

	.mega-grid {
		display: grid;
		grid-template-columns: 4fr 5fr 3fr;
		gap: 3rem;
		padding-block: 2.25rem 2.75rem;
	}

	.mega section {
		display: grid;
		gap: 1.1rem;
		align-content: start;
		justify-items: start;
	}

	.mega ul {
		display: grid;
		gap: 0.15rem;
		width: 100%;
	}

	.mega li a {
		display: grid;
		gap: 0.1rem;
		padding: 0.55rem 0.75rem;
		margin-inline: -0.75rem;
		border-radius: 0.75rem;
		transition: background-color 150ms var(--ease-out);
	}

	.mega li a[aria-current='page'] {
		background: rgb(255 255 255 / 0.1);
	}

	@media (hover: hover) {
		.mega li a:hover {
			background: rgb(255 255 255 / 0.08);
		}
	}

	.mega .t {
		font-weight: 500;
	}

	.mega .n,
	.mega .point {
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--color-haze);
	}

	.mega .point {
		padding-block: 0.3rem;
	}

	/* Мобильное меню */
	.menu {
		width: 100%;
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--color-night);
		color: #fff;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.menu::backdrop {
		background: var(--color-night);
	}

	.menu[open] {
		animation: menu-in 250ms var(--ease-out);
	}

	@keyframes menu-in {
		from {
			opacity: 0;
			transform: translateY(-8px);
		}
	}

	.menu-bar {
		position: sticky;
		top: 0;
		z-index: 1;
		display: flex;
		align-items: center;
		height: 4.5rem;
		background: var(--color-night);
	}

	.menu-body {
		display: grid;
		gap: 2rem;
		padding-block: 1rem 0;
	}

	.menu-body section {
		display: grid;
		gap: 0.75rem;
		justify-items: start;
	}

	.menu-body section ul {
		display: grid;
		width: 100%;
	}

	.menu-body section li a {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
		font-size: 1.0625rem;
		color: var(--color-mist);
	}

	.menu-links {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding-top: 1.25rem;
		border-top: 1px solid rgb(255 255 255 / 0.14);
	}

	.menu-links a {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 500;
	}

	.menu-points {
		display: grid;
		gap: 0.35rem;
		padding-top: 0.25rem;
		font-size: 0.9375rem;
		line-height: 1.45;
		color: var(--color-haze);
	}

	.menu-contact {
		position: sticky;
		bottom: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
		gap: 0.625rem;
		margin-top: -1rem;
		padding-block: 1rem calc(1rem + env(safe-area-inset-bottom));
		background: var(--color-night);
		box-shadow: 0 -1px 0 rgb(255 255 255 / 0.1), 0 -1.5rem 1.5rem -0.5rem var(--color-night);
	}

	.menu-contact .btn {
		padding-inline: 0.75rem;
		font-size: 0.9375rem;
	}

	.menu-phone {
		border-color: rgb(255 255 255 / 0.35);
		white-space: nowrap;
	}

	@media (min-width: 40rem) {
		.phone {
			display: block;
		}

		/* на планшете кнопки не растягиваются во всю ширину */
		.menu-contact {
			grid-template-columns: repeat(2, 16rem);
		}
	}

	@media (min-width: 64rem) {
		.primary {
			display: flex;
		}

		.cta {
			display: inline-flex;
		}

		.logo {
			margin-right: clamp(0.5rem, 2vw, 2rem);
		}

		.phone {
			margin-left: auto;
		}
	}

	/* до этой ширины «О компании», «Статьи» и «Контакты» живут в меню */
	@media (min-width: 80rem) {
		.secondary {
			display: flex;
		}

		.burger {
			display: none;
		}
	}
</style>
