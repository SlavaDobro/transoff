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
	<!-- знак на пиксельной сетке 47×24: горизонтальные края попадают ровно в пиксели, листы не перекрываются -->
	<svg class="mark" viewBox="0 0 47 24" width="47" height="24" aria-hidden="true">
		<path class="sheet back" d="M3.5 21H26.5L24.57 24H1.57Z" />
		<path class="sheet mid" d="M9.71 16H32.71L30.79 19H7.79Z" />
		<path class="sheet front" d="M23 0H46L37 14H14Z" />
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
		width: 47px;
		height: 24px;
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
