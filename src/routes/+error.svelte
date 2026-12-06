<script lang="ts">
	import { url } from '#lib/url.ts';
	import { page } from '$app/state';
	import PageHero from '#lib/components/PageHero.svelte';
	import type { Nav } from '#lib/content/site.ts';

	const company = $derived((page.data.nav as Nav | undefined)?.company);
</script>

<svelte:head><title>{page.status === 404 ? 'Страница не найдена' : 'Ошибка'} — Трансофф</title></svelte:head>

<PageHero
	title={page.status === 404 ? 'Такой страницы нет' : 'Что-то сломалось'}
	lead={page.status === 404
		? 'Возможно, адрес изменился после объединения сайтов. Выберите направление в меню или начните с главной.'
		: 'Обновите страницу. Если не поможет, позвоните нам.'}
>
	<div class="actions">
		<a class="btn btn-light" href={url('/')}>На главную</a>
		{#if page.status !== 404 && company}
			<a class="phone nums" href={company.phoneHref}>{company.phone}</a>
		{/if}
	</div>
</PageHero>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem 1.75rem;
	}

	.phone {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-family: var(--font-display);
		font-weight: 350;
		font-size: 2rem;
		line-height: 1;
	}
</style>
