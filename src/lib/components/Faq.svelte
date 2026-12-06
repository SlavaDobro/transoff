<script lang="ts">
	import type { Faq } from '#lib/content/types.ts';
	import { nbsp } from '#lib/format.ts';

	let { items, title = 'Частые вопросы' }: { items: Faq[]; title?: string } = $props();
</script>

<section class="faq">
	<div class="wrap row">
		<h2 class="display h-block">{title}</h2>
		<div class="list">
			{#each items as item (item.q)}
				<details>
					<summary>{nbsp(item.q)}</summary>
					<p>{nbsp(item.a)}</p>
				</details>
			{/each}
		</div>
	</div>
</section>

<style>
	.faq {
		padding-block: clamp(2.5rem, 5vw, 4.5rem);
	}

	.row {
		display: grid;
		gap: 1.5rem;
		padding-top: clamp(2.5rem, 5vw, 4.5rem);
		border-top: 1px solid var(--color-line);
	}

	details {
		border-top: 1px solid var(--color-line);
	}

	details:last-child {
		border-bottom: 1px solid var(--color-line);
	}

	summary {
		display: flex;
		justify-content: space-between;
		gap: 1.5rem;
		padding-block: 1.1rem;
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.35;
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary::after {
		content: '';
		flex: none;
		width: 0.6rem;
		height: 0.6rem;
		margin-top: 0.3rem;
		border-right: 2px solid currentColor;
		border-bottom: 2px solid currentColor;
		rotate: 45deg;
		transition: rotate 200ms var(--ease-out);
	}

	details[open] summary::after {
		rotate: -135deg;
	}

	details p {
		max-width: 42rem;
		padding-bottom: 1.25rem;
		color: var(--color-body);
	}

	@media (min-width: 64rem) {
		.row {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			gap: 3rem;
		}
	}
</style>
