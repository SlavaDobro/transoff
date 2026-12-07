<script lang="ts">
	/*
	  Логотип Transoff в системе «Огни». Основа — фирменный знак с transoff.ru: стопка летящих
	  листов со ступенькой-стрелкой и A без перекладины с синей ногой. Название набрано шрифтом сайта.

	  Знак стоит в строке названия как первая буква: рисунок чуть выше заглавных
	  и стоит по их середине. Задние листы уходят ниже и левее,
	  как след движения, а при наведении на ссылку отъезжают ещё немного: стопка летит.
	  Логотип стоит на тёмном фоне (шапка, меню, подвал).
	*/
	let { tagline = false }: { tagline?: boolean } = $props();
</script>

<span class="logo-art">
	<span class="word" aria-hidden="true"
		><svg class="mark" viewBox="0 0 109 71"
			><path class="sheet back" d="M19 14L85 12L42 70L9 61L18 47L1 48.5Z" /><path
				class="sheet mid"
				d="M31 9L97 7L54 65L21 56L30 42L13 43.5Z"
			/><path class="sheet front" d="M42 3L108 1L65 59L32 50L41 36L24 37.5Z" /></svg
		>TR<svg class="a" viewBox="0 0 69 70"
			><path class="a-left" d="M28 0H41L13 70H0Z" /><path class="a-right" d="M28 0H41L69 70H56Z" /></svg
		>NSOFF</span
	>
	{#if tagline}<span class="tagline"><span>С заботой о вашем грузе</span></span>{/if}
</span>

<style>
	.logo-art {
		display: inline-grid;
		gap: 0.3em;
		font-family: var(--font-display);
		line-height: 1;
		color: #fff;
	}

	.word {
		font-weight: 500;
		letter-spacing: 0.14em;
		white-space: nowrap;
	}

	/*
	  Знак в единицах шрифта: весь рисунок высотой 1,1 em, его середина на середине заглавных Jost
	  (заглавные 0,7 em, середина 0,35 em над строкой). Верх рисунка на 0,2 em выше букв, низ на 0,2 em
	  ниже строки, поэтому vertical-align: -0.2em. Вертикальных полей нет: у картинки в строке
	  на линию букв встаёт край полей, и отрицательное поле сдвигает знак вниз.
	*/
	.mark {
		display: inline-block;
		width: 1.689em;
		height: 1.1em;
		margin-right: 0.3em;
		vertical-align: -0.2em;
		overflow: visible;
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

	/* слоган начинается под буквой T: отступ равен знаку с зазором */
	.tagline {
		padding-left: 1.989em;
	}

	.tagline span {
		font-size: 0.62em;
		font-weight: 400;
		letter-spacing: 0.02em;
		color: var(--color-haze);
	}

	/* при наведении на ссылку задние листы отлетают дальше: смещение в единицах рисунка */
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.sheet.mid,
		.sheet.back {
			transition: translate 250ms var(--ease-out);
		}

		:global(a:hover) .sheet.mid {
			translate: -5px 2.5px;
		}

		:global(a:hover) .sheet.back {
			translate: -10px 5px;
		}
	}
</style>
