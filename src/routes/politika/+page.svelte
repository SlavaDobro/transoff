<script lang="ts">
	import PageHero from '#lib/components/PageHero.svelte';
	import Seo from '#lib/components/Seo.svelte';
</script>

<Seo
	title="Политика конфиденциальности — Трансофф"
	description="Как Трансофф обрабатывает персональные данные, оставленные в формах на сайте."
/>
<svelte:head><meta name="robots" content="noindex" /></svelte:head>

<PageHero title="Политика конфиденциальности" />

<section class="wrap body">
	<div class="prose">
		<p>
			Заявки с сайта содержат контактные данные представителя компании: имя, телефон, название
			организации. Трансофф использует их только для расчёта и организации перевозки.
		</p>
		<p class="note">
			Полный текст политики обработки персональных данных нужно перенести со старого сайта и
			согласовать с юристом компании перед запуском.
		</p>
	</div>
</section>

<style>
	.body {
		padding-block: clamp(2.5rem, 6vw, 5rem) clamp(4rem, 8vw, 7rem);
	}
</style>
