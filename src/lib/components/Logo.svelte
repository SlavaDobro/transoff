<script lang="ts">
	/*
	  Логотип Transoff в системе «Огни». Основа — фирменный знак с transoff.ru: стопка летящих
	  листов и A без перекладины с синей ногой. Листы повторяют контур оригинала
	  со ступенькой-стрелкой: передний белый, задние серо-голубые из палитры сайта. Название набрано шрифтом сайта.
	  Логотип стоит на тёмном фоне (шапка, меню, подвал).
	*/
	let { tagline = false }: { tagline?: boolean } = $props();
</script>

<span class="logo-art" class:with-tagline={tagline}>
	<!-- фирменный знак transoff.ru: три листа со ступенькой-стрелкой на левом крае, каждый следующий левее и ниже -->
	<svg class="mark" viewBox="0 0 109 71" width="43" height="28" aria-hidden="true">
		<path class="sheet back" d="M19 14L85 12L42 70L9 61L18 47L1 48.5Z" />
		<path class="sheet mid" d="M31 9L97 7L54 65L21 56L30 42L13 43.5Z" />
		<path class="sheet front" d="M42 3L108 1L65 59L32 50L41 36L24 37.5Z" />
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

	/* размер в пикселях, а не от шрифта: при дробном размере края знака размываются */
	.mark {
		flex: none;
		width: 43px;
		height: 28px;
	}

	/* задние листы серо-голубые, как серые листы оригинала, но из палитры сайта */
	.sheet.back {
		fill: var(--color-edge);
	}

	.sheet.mid {
		fill: #c3cee6;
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
