<script lang="ts">
	/*
	  Логотип Transoff в системе «Огни». Основа — фирменный знак с transoff.ru: стопка летящих
	  листов и A без перекладины с синей ногой. Листы окрашены как огни сайта: задний кобальтовый,
	  средний светло-синий, передний белый. Название набрано шрифтом сайта.
	  Логотип стоит на тёмном фоне (шапка, меню, подвал).
	*/
	let { tagline = false }: { tagline?: boolean } = $props();
</script>

<span class="logo-art" class:with-tagline={tagline}>
	<svg class="mark" viewBox="0 0 54 30" aria-hidden="true">
		<path class="sheet back" d="M16 8H42L30 28H4Z" />
		<path class="sheet mid" d="M21 5H47L35 25H9Z" />
		<path class="sheet front" d="M26 2H52L40 22H14Z" />
	</svg>
	<span class="text">
		<span class="word" aria-hidden="true"
			>TR<svg class="a" viewBox="0 0 69 70"
				><path class="a-left" d="M28 0H41L13 70H0Z" /><path class="a-right" d="M28 0H41L69 70H56Z" /></svg
			>NSOFF</span
		>
		{#if tagline}<span class="tagline">С заботой о вашем грузе</span>{/if}
	</span>
</span>

<style>
	.logo-art {
		display: inline-flex;
		align-items: center;
		gap: 0.55em;
		font-family: var(--font-display);
		line-height: 1;
		color: #fff;
	}

	.mark {
		flex: none;
		width: 2.4em;
		height: auto;
		overflow: visible;
	}

	.sheet.back {
		fill: var(--color-road);
	}

	.sheet.mid {
		fill: var(--color-sky);
	}

	.sheet.front {
		fill: #fff;
	}

	.text {
		display: grid;
		gap: 0.45em;
	}

	.word {
		font-weight: 500;
		letter-spacing: 0.14em;
		white-space: nowrap;
	}

	/* A без перекладины: левая нога синяя, как на фирменном знаке; размеры и толщина штриха по заглавным Jost */
	.a {
		display: inline-block;
		width: 0.69em;
		height: 0.7em;
		margin-right: 0.14em;
		vertical-align: baseline;
	}

	.a-left {
		fill: var(--color-sky);
	}

	.a-right {
		fill: currentColor;
	}

	.tagline {
		font-size: 0.62em;
		font-weight: 400;
		letter-spacing: 0.02em;
		color: var(--color-haze);
	}
</style>
