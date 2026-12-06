<script lang="ts">
	import type { Section } from '#lib/content/types.ts';
	import { nbsp } from '#lib/format.ts';

	let { sections }: { sections: Section[] } = $props();
</script>

{#each sections as section, i (i)}
	<section class="block">
		<div class="wrap row">
			<header>
				<h2 class="display h-block">{nbsp(section.title)}</h2>
				{#if 'intro' in section && section.intro}
					<p class="intro">{nbsp(section.intro)}</p>
				{/if}
			</header>

			<div class="content">
				{#if section.type === 'text'}
					<div class="text">
						{#each section.paragraphs as p, j (j)}
							<p>{nbsp(p)}</p>
						{/each}
					</div>
				{:else if section.type === 'list'}
					<ul class="items" class:plain={section.items.every((item) => !item.title)}>
						{#each section.items as item, j (j)}
							<li>
								{#if item.title}<h3>{nbsp(item.title)}</h3>{/if}
								<p>{nbsp(item.text)}</p>
							</li>
						{/each}
					</ul>
				{:else if section.type === 'steps'}
					<ol class="steps">
						{#each section.items as item, j (j)}
							<li>
								<span class="num display" aria-hidden="true">{String(j + 1).padStart(2, '0')}</span>
								<div>
									<h3>{nbsp(item.title)}</h3>
									<p>{nbsp(item.text)}</p>
								</div>
							</li>
						{/each}
					</ol>
				{:else if section.type === 'table'}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex: область с прокруткой должна быть доступна с клавиатуры -->
					<div class="table-scroll" tabindex="0" role="region" aria-label={section.title}>
						<table class="data-table">
							<thead>
								<tr>
									{#each section.head as cell, j (j)}<th scope="col">{cell}</th>{/each}
								</tr>
							</thead>
							<tbody>
								{#each section.rows as row, j (j)}
									<tr>
										{#each row as cell, c (c)}
											{#if c === 0}<th scope="row">{nbsp(cell)}</th>{:else}<td>{nbsp(cell)}</td>{/if}
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					{#if section.note}<p class="note">{nbsp(section.note)}</p>{/if}
				{:else if section.type === 'compare'}
					<div class="compare">
						{#each [section.left, section.right] as side, j (j)}
							<div class="side" class:second={j === 1}>
								<h3>{nbsp(side.title)}</h3>
								<ul>
									{#each side.items as item, n (n)}
										<li>{nbsp(item)}</li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
					{#if section.note}<p class="note">{nbsp(section.note)}</p>{/if}
				{/if}
			</div>
		</div>
	</section>
{/each}

<style>
	.block {
		padding-block: clamp(2.5rem, 5vw, 4.5rem);
	}

	.block + .block .row {
		padding-top: clamp(2.5rem, 5vw, 4.5rem);
		border-top: 1px solid var(--color-line);
	}

	.block + .block {
		padding-top: 0;
	}

	.row {
		display: grid;
		gap: 1.5rem;
	}

	header {
		display: grid;
		gap: 0.9rem;
		align-content: start;
	}

	.intro {
		color: var(--color-muted);
		max-width: 30rem;
	}

	.content {
		min-width: 0;
	}

	.text {
		display: grid;
		gap: 1em;
		max-width: 42rem;
		font-size: 1.0625rem;
	}

	h3 {
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.3;
	}

	.items {
		display: grid;
		gap: 0 2.5rem;
	}

	.items li {
		display: grid;
		gap: 0.35rem;
		align-content: start;
		padding-block: 1.1rem;
		border-top: 1px solid var(--color-line);
	}

	.items li p {
		color: var(--color-body);
	}

	.items.plain li p {
		color: var(--color-ink);
	}

	.steps {
		display: grid;
	}

	.steps li {
		display: grid;
		grid-template-columns: 3.5rem minmax(0, 1fr);
		gap: 1rem;
		padding-block: 1.25rem;
		border-top: 1px solid var(--color-line);
	}

	.steps li > div {
		display: grid;
		gap: 0.35rem;
		max-width: 40rem;
	}

	.steps p {
		color: var(--color-body);
	}

	.num {
		font-size: 2.5rem;
		line-height: 0.9;
		color: var(--color-road);
	}

	.table-scroll {
		overflow-x: auto;
		margin-inline: calc(clamp(1rem, 4vw, 4.5rem) * -1);
		padding-inline: clamp(1rem, 4vw, 4.5rem);
	}

	.note {
		margin-top: 1rem;
		font-size: 0.875rem;
		color: var(--color-muted);
		max-width: 42rem;
	}

	.compare {
		display: grid;
		gap: 1rem;
	}

	.side {
		display: grid;
		gap: 0.9rem;
		align-content: start;
		padding: clamp(1.25rem, 2.5vw, 2rem);
		border-radius: 0.75rem;
		background: #fff;
		border-top: 4px solid var(--color-road);
	}

	.side.second {
		border-top-color: var(--color-beacon);
	}

	.side h3 {
		font-family: var(--font-display);
		font-weight: 350;
		font-size: 1.75rem;
		line-height: 1;
	}

	.side ul {
		display: grid;
		gap: 0.6rem;
	}

	.side li {
		position: relative;
		padding-left: 1.25rem;
	}

	.side li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.7em;
		width: 0.6rem;
		height: 2px;
		background: currentColor;
		opacity: 0.5;
	}

	@media (min-width: 48rem) {
		.items {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.compare {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 64rem) {
		.row {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			gap: 3rem;
		}

		header {
			position: sticky;
			top: 6.5rem;
			align-self: start;
		}

		.table-scroll {
			margin-inline: 0;
			padding-inline: 0;
		}
	}
</style>
