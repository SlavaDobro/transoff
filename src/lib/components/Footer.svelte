<script lang="ts">
	import { url } from '#lib/url.ts';
	import { page } from '$app/state';
	import type { Nav } from '#lib/content/site.ts';
	import { tel } from '#lib/format.ts';

	const nav = $derived(page.data.nav as Nav);
	const year = new Date().getFullYear();
</script>

<footer class="footer on-dark">
	<div class="wrap">
		<div class="top">
			<div class="brand">
				<a class="logo" href={url('/')} aria-label="TRANSOFF, на главную"><span class="mark" aria-hidden="true">T</span>TRANSOFF</a>
				<p>Транспортно-логистическая компания для юридических лиц. Перевозки по России и СНГ.</p>
				<a class="phone nums" href={nav.company.phoneHref}>{nav.company.phone}</a>
				<a class="link" href="mailto:{nav.company.email}">{nav.company.email}</a>
			</div>

			<nav class="columns" aria-label="Карта сайта">
				{#each nav.divisions as d (d.id)}
					{@const list = nav.services.filter((s) => s.division === d.id)}
					<div class="column">
						<a class="sign sign-sm sign-{d.id}" href={url(`/${d.path}`)}>{d.sign}</a>
						<ul>
							{#each list as s (s.path)}
								<li><a href={url(`/${s.path}`)}>{s.title}</a></li>
							{/each}
							{#if d.phone}
								<li class="direct">
									Логисты направления<br />
									<a class="nums" href={tel(d.phone)}>{d.phone}</a>
								</li>
							{/if}
						</ul>
					</div>
				{/each}
				<div class="column">
					<p class="column-title">Компания</p>
					<ul>
						{#each nav.links as link (link.href)}
							<li><a href={url(link.href)}>{link.label}</a></li>
						{/each}
						{#each nav.company.socials as social (social.href)}
							<li><a href={social.href} target="_blank" rel="noopener">{social.label}</a></li>
						{/each}
					</ul>
				</div>
			</nav>
		</div>

		<div class="bottom">
			<p>© {year} Трансофф</p>
			<p>{nav.company.address}, {nav.company.metro}</p>
			<a class="link" href={url('/politika')}>Политика конфиденциальности</a>
			<p class="credit">Рельеф на карте: SRTM, GMTED, ETOPO1 (Terrain Tiles, AWS Open Data)</p>
		</div>
	</div>
</footer>

<style>
	.footer {
		padding-block: var(--section-y) 2rem;
		background:
			radial-gradient(50% 80% at 10% 0%, rgb(23 58 163 / 0.45), transparent 70%),
			var(--color-night);
		color: var(--color-mist);
		font-size: 0.9375rem;
	}

	.top {
		display: grid;
		gap: 3rem;
	}

	.brand {
		display: grid;
		gap: 0.75rem;
		justify-items: start;
		align-content: start;
		max-width: 22rem;
	}

	.logo {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 1.125rem;
		line-height: 1;
		letter-spacing: 0.14em;
		color: #fff;
	}

	.mark {
		display: grid;
		place-items: center;
		width: 2.125rem;
		height: 2.125rem;
		border-radius: 0.45rem;
		background: #fff;
		color: var(--color-navy);
		font-weight: 600;
		font-size: 1.375rem;
		letter-spacing: 0;
	}

	.phone {
		margin-top: 0.5rem;
		font-family: var(--font-display);
		font-weight: 300;
		font-size: 2.25rem;
		line-height: 1;
		letter-spacing: -0.02em;
		color: #fff;
	}

	.columns {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 2.5rem 1.5rem;
	}

	.column {
		display: grid;
		gap: 1rem;
		align-content: start;
		justify-items: start;
	}

	.column-title {
		font-family: var(--font-display);
		font-weight: 550;
		font-size: 1.25rem;
		line-height: 1.45;
		color: #fff;
	}

	.column ul {
		display: grid;
		gap: 0.1rem;
	}

	.column li a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		transition: color 150ms var(--ease-out);
	}

	@media (hover: hover) {
		.column li a:hover {
			color: #fff;
		}
	}

	.direct {
		margin-top: 0.6rem;
		font-size: 0.8125rem;
		line-height: 1.4;
		color: var(--color-haze);
	}

	.direct a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-size: 0.9375rem;
		font-weight: 500;
		color: var(--color-mist);
	}

	.bottom {
		display: grid;
		gap: 0.5rem;
		margin-top: clamp(2.5rem, 6vw, 4.5rem);
		padding-top: 1.5rem;
		border-top: 1px solid rgb(255 255 255 / 0.14);
		font-size: 0.8125rem;
		color: var(--color-haze);
	}

	/* источник данных для рельефа: отдельной строкой под остальным */
	.credit {
		grid-column: 1 / -1;
		opacity: 0.8;
	}

	@media (min-width: 48rem) {
		.columns {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.bottom {
			grid-template-columns: auto 1fr auto;
			gap: 2rem;
		}
	}

	@media (min-width: 72rem) {
		.top {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			gap: 4rem;
		}
	}
</style>
