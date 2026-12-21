<script lang="ts">
	/* У каждого направления своя раскладка: межгород, негабарит и город. */
	import Seo from '#lib/components/Seo.svelte';
	import MezhgorodPage from '#lib/components/MezhgorodPage.svelte';
	import NegabaritPage from '#lib/components/NegabaritPage.svelte';
	import GorodPage from '#lib/components/GorodPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const d = $derived(data.division);
</script>

<Seo title={d.metaTitle} description={d.metaDescription} />

{#if d.id === 'mezhgorod'}
	<MezhgorodPage {d} services={data.services} fleetShots={data.fleetShots} />
{:else if d.id === 'negabarit'}
	<NegabaritPage {d} services={data.services} />
{:else}
	<GorodPage {d} fleetShots={data.fleetShots} />
{/if}
