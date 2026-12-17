<script lang="ts">
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const v = $derived(data.vacancies);
	// вакансии меняют в админке, поэтому описание для поисковиков собирается из их названий
	const description = $derived(
		v.items.length
			? `Открытые вакансии транспортной компании Трансофф: ${v.items.map((j) => j.title.charAt(0).toLowerCase() + j.title.slice(1)).join(', ')}.`
			: 'Вакансии транспортной компании Трансофф.'
	);
</script>

<Seo title="Вакансии в Трансофф — работа в транспортной компании" {description} />

<PageHero title="Вакансии" lead={v.lead} />

<section class="jobs">
	<div class="wrap">
		{#if v.items.length}
			<ul>
				{#each v.items as job, i (i)}
					<li>
						<h2 class="display h-block">{job.title}</h2>
						<p>{nbsp(job.text)}</p>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="empty">Сейчас открытых вакансий нет.</p>
		{/if}
		{#if v.contact}
			<p class="contact">
				{v.items.length ? 'Чтобы откликнуться, напишите или позвоните:' : 'Резюме можно прислать заранее:'}
				<strong>{v.contact}</strong>
			</p>
		{/if}
	</div>
</section>

<style>
	.jobs {
		padding-block: var(--block-y) var(--section-y);
	}

	li {
		display: grid;
		gap: 0.9rem;
		padding-block: clamp(1.5rem, 3vw, 2.25rem);
		border-top: 1px solid var(--color-line);
	}

	li p {
		max-width: 42rem;
		color: var(--color-body);
	}

	.empty {
		padding-block: clamp(1.5rem, 3vw, 2.25rem);
		border-top: 1px solid var(--color-line);
		color: var(--color-body);
		font-size: 1.0625rem;
	}

	.contact {
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-line);
		font-size: 1.0625rem;
	}

	@media (min-width: 64rem) {
		li {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			gap: 3rem;
		}
	}
</style>
