<script lang="ts">
	/*
	  Уведомление о cookie. Показывается, пока посетитель не нажмёт «Хорошо», потом браузер помнит ответ.
	  Метрику не задерживает: это сообщение, а не запрос согласия.
	  На телефоне стоит под пультом: пока плашка открыта, пульт и плашка подбора поднимаются на --cookie-h.
	*/
	import { onMount } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade, fly } from 'svelte/transition';
	import { url } from '#lib/url.ts';

	const STORE = 'transoff-cookie';
	let open = $state(false);
	let height = $state(0);

	onMount(() => {
		try {
			open = !localStorage.getItem(STORE);
		} catch {
			// хранилище закрыто: покажем, после нажатия плашка уйдёт до перезагрузки
			open = true;
		}
	});

	$effect(() => {
		document.documentElement.style.setProperty('--cookie-h', open && height ? `${height + 8}px` : '0px');
	});

	function accept() {
		open = false;
		try {
			localStorage.setItem(STORE, '1');
		} catch {
			// запомнить негде
		}
	}
</script>

{#if open}
	<section
		class="cookie-note on-dark"
		aria-label="Уведомление о cookie"
		bind:offsetHeight={height}
		in:fly={{ y: prefersReducedMotion.current ? 0 : 12, duration: 250, easing: cubicOut }}
		out:fade={{ duration: 150 }}
	>
		<p>Сайт использует cookie. Подробнее в&nbsp;<a class="link" href={url('/politika')}>политике конфиденциальности</a>.</p>
		<button class="btn btn-light" type="button" onclick={accept}>Хорошо</button>
	</section>
{/if}

<style>
	.cookie-note {
		position: fixed;
		z-index: 31;
		left: 0.75rem;
		right: 0.75rem;
		bottom: calc(0.75rem + env(safe-area-inset-bottom));
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.5rem 0.5rem 0.5rem 1rem;
		border: 1px solid transparent;
		border-radius: 1.25rem;
		background: color-mix(in srgb, var(--color-night) 92%, transparent);
		background-clip: padding-box;
		backdrop-filter: blur(14px) saturate(1.4);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.12),
			0 1.25rem 2.5rem -0.75rem rgb(3 8 30 / 0.55);
		color: #fff;
		font-size: 0.875rem;
		line-height: 1.4;
	}

	.btn {
		flex: none;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		user-select: none;
		touch-action: manipulation;
	}

	/* пока открыта клавиатура, места на экране мало: плашка уходит вместе с пультом */
	@media (max-width: 63.99rem) {
		:global(body:has(:is(input:not([type='checkbox'], [type='radio']), textarea, select):focus)) .cookie-note {
			visibility: hidden;
		}
	}

	/* справа: слева внизу первого экрана переключатель направлений, его закрывать нельзя */
	@media (min-width: 40rem) {
		.cookie-note {
			left: auto;
			max-width: 24rem;
			gap: 1.5rem;
			padding: 0.625rem 0.625rem 0.625rem 1.125rem;
			font-size: 0.9375rem;
		}
	}

	@media (min-width: 64rem) {
		.cookie-note {
			right: 1.5rem;
			bottom: 1.5rem;
		}
	}

	/* от этой ширины одна строка помещается рядом с переключателем */
	@media (min-width: 80rem) {
		.cookie-note {
			max-width: none;
		}
	}
</style>
