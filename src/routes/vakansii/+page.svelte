<script lang="ts">
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { nbsp } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const v = $derived(data.vacancies);
</script>

<Seo
	title="Вакансии в Трансофф — работа в транспортной компании"
	description="Открытые вакансии транспортно-логистической компании Трансофф: менеджер по продажам, водитель категории C."
/>

<PageHero title="Вакансии" lead={v.lead} />

<section class="jobs">
	<div class="wrap">
		<ul>
			{#each v.items as job (job.title)}
				<li>
					<h2 class="display h-block">{job.title}</h2>
					<p>{nbsp(job.text)}</p>
				</li>
			{/each}
		</ul>
		{#if v.contact}
			<p class="contact">Чтобы откликнуться, напишите или позвоните: <strong>{v.contact}</strong></p>
		{/if}
	</div>
</section>

<style>
	.jobs {
		padding-block: clamp(2.5rem, 6vw, 5rem) clamp(4rem, 8vw, 7rem);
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
