<script lang="ts">
	import { onMount } from 'svelte';
	import { url } from '#lib/url.ts';
	import { rememberUtm } from '#lib/utm.ts';
	import '../app.css';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import LeadForm from '#lib/components/LeadForm.svelte';
	import MobileDock from '#lib/components/MobileDock.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// метки есть только в адресе входа, форма отправляется позже и с другой страницы
	onMount(() => rememberUtm(location.search));
</script>

<svelte:head>
	<!-- ?v= меняется вместе со знаком: браузеры подолгу держат старую иконку -->
	<link rel="icon" href={url('/favicon.svg?v=4')} type="image/svg+xml" />
</svelte:head>

<a class="skip" href="#content">Перейти к содержанию</a>
<Header />
<main id="content">
	{@render children()}
</main>
<LeadForm />
<Footer />
<MobileDock />

<style>
	.skip {
		position: fixed;
		z-index: 50;
		top: 0.5rem;
		left: 0.5rem;
		padding: 0.75rem 1rem;
		border-radius: 0.5rem;
		background: #fff;
		color: var(--color-ink);
		font-weight: 500;
		translate: 0 -200%;
	}

	.skip:focus-visible {
		translate: 0 0;
	}
</style>
