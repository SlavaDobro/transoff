<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import { ScrollTrigger } from 'gsap/ScrollTrigger';
	import { nbsp } from '#lib/format.ts';

	/*
	  Комплект документов по рейсу. Листы лежат стопкой и при прокрутке раскрываются веером,
	  как карты в руке. Раскрытие задаёт одна переменная --k (0 — стопка, 1 — веер):
	  без JS и при «уменьшить движение» веер сразу раскрыт.
	*/

	const docs = [
		{ code: 'Договор', name: 'перевозки или экспедиции' },
		{ code: 'Заявка', name: 'маршрут, груз и ставка' },
		{ code: 'ЭТрН', name: 'электронная транспортная накладная', accent: true },
		{ code: 'Акт', name: 'выполненных работ' },
		{ code: 'Счёт-фактура', name: 'с НДС' }
	];

	const points = [
		{ title: 'Электронный документооборот', text: 'ЭДО и ЭТрН: документы приходят без курьеров и почты.' },
		{ title: 'Личный кабинет Transoff Space', text: 'Статусы перевозки и документы по каждому рейсу в одном месте.' },
		{ title: 'Страхование', text: 'Ответственность застрахована на 15 млн ₽. Груз страхуем дополнительно, если нужно.' }
	];

	let fan = $state<HTMLElement>();

	onMount(() => {
		if (!fan) return;
		gsap.registerPlugin(ScrollTrigger);
		const mm = gsap.matchMedia();
		mm.add('(prefers-reduced-motion: no-preference)', () => {
			gsap.fromTo(
				fan!,
				{ '--k': 0 },
				{
					'--k': 1,
					ease: 'none',
					scrollTrigger: { trigger: fan, start: 'top 85%', end: 'center 50%', scrub: 0.6 }
				}
			);
		});
		return () => mm.revert();
	});
</script>

<section class="docs" aria-labelledby="docs-title">
	<div class="wrap grid">
		<div class="text">
			<h2 class="display h-section" id="docs-title">Документы по каждому рейсу</h2>
			<p class="lead">
				{nbsp('Работаем официально, по договору. После рейса бухгалтерия получает полный комплект закрывающих документов, без скрытых платежей.')}
			</p>
			<dl class="points">
				{#each points as p (p.title)}
					<div>
						<dt>{p.title}</dt>
						<dd>{nbsp(p.text)}</dd>
					</div>
				{/each}
			</dl>
		</div>

		<div class="table">
			<ul class="fan" bind:this={fan} aria-label="Комплект документов">
				{#each docs as d, i (d.code)}
					<li style:--i={i - (docs.length - 1) / 2} style:--n={i}>
						<div class="sheet" class:accent={d.accent}>
							<b class="display">{d.code}</b>
							<span>{d.name}</span>
							<i aria-hidden="true"></i>
						</div>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<style>
	.docs {
		padding-block: clamp(4rem, 9vw, 8rem);
		background: var(--color-fog);
		overflow-x: clip;
	}

	.grid {
		display: grid;
		gap: clamp(2.5rem, 6vw, 4rem);
	}

	.text {
		display: grid;
		gap: 1.25rem;
		align-content: start;
	}

	.lead {
		max-width: 34rem;
		color: var(--color-body);
	}

	.points {
		display: grid;
		gap: 1.1rem;
		margin-top: 0.5rem;
		max-width: 34rem;
	}

	.points dt {
		font-weight: 550;
		font-size: 1.0625rem;
		line-height: 1.3;
	}

	.points dd {
		color: var(--color-body);
	}

	/* --- веер документов ------------------------------------------------------------------- */
	.table {
		display: grid;
		place-items: center;
	}

	.fan {
		--k: 1;
		--w: 7.75rem;
		--h: 10.5rem;
		--turn: 9deg;
		--step: 1rem;
		position: relative;
		width: 100%;
		height: calc(var(--h) * 1.32);
	}

	.fan li {
		/* каждый лист начинает раскрываться чуть позже соседа слева */
		--t: clamp(0, calc(var(--k) * 1.5 - var(--n) * 0.12), 1);
		position: absolute;
		left: calc(50% - var(--w) / 2);
		bottom: 0;
		width: var(--w);
		height: var(--h);
		transform-origin: 50% 165%;
		rotate: calc(var(--i) * var(--turn) * var(--t));
		translate: calc(var(--i) * var(--step) * var(--t)) calc(var(--n) * -0.2rem * (1 - var(--t)));
	}

	.sheet {
		display: grid;
		grid-template-rows: auto auto 1fr;
		gap: 0.35rem;
		height: 100%;
		padding: 0.75rem 0.7rem;
		border-radius: 0.5rem;
		background: #fff;
		color: var(--color-ink);
		box-shadow:
			0 1px 0 rgb(11 26 74 / 0.05),
			0 1.25rem 2rem -1.25rem rgb(11 26 74 / 0.45);
		transition: translate 200ms var(--ease-out);
	}

	.sheet b {
		font-weight: 400;
		font-size: 1.1rem;
		line-height: 1.05;
		letter-spacing: -0.01em;
		color: var(--color-road);
		overflow-wrap: anywhere;
	}

	.sheet span {
		font-size: 0.75rem;
		line-height: 1.3;
		color: var(--color-muted);
	}

	/* строки бланка: только рисунок, без выдуманных данных */
	.sheet i {
		align-self: end;
		height: 45%;
		background:
			linear-gradient(var(--line-c), var(--line-c)) 0 0 / 100% 2px no-repeat,
			linear-gradient(var(--line-c), var(--line-c)) 0 28% / 82% 2px no-repeat,
			linear-gradient(var(--line-c), var(--line-c)) 0 56% / 92% 2px no-repeat,
			linear-gradient(var(--line-c), var(--line-c)) 0 84% / 58% 2px no-repeat;
		--line-c: var(--color-line);
	}

	.sheet.accent {
		background: var(--color-road);
		color: #fff;
	}

	.sheet.accent b {
		color: #fff;
	}

	.sheet.accent span {
		color: var(--color-mist);
	}

	.sheet.accent i {
		--line-c: rgb(255 255 255 / 0.3);
	}

	@media (hover: hover) {
		.fan li:hover .sheet {
			translate: 0 -0.75rem;
		}
	}

	@media (min-width: 30rem) {
		.fan {
			--w: 11rem;
			--h: 14.5rem;
			--turn: 10deg;
			--step: 2rem;
		}

		.sheet {
			padding: 0.9rem 0.85rem;
		}

		.sheet b {
			font-size: 1.45rem;
		}
	}

	@media (min-width: 64rem) {
		.fan {
			--w: 14.5rem;
			--h: 19rem;
			--turn: 8deg;
			--step: 5.25rem;
		}

		.sheet {
			padding: 1.25rem 1.15rem;
			gap: 0.5rem;
		}

		.sheet b {
			font-size: 1.75rem;
		}

		.sheet span {
			font-size: 0.8125rem;
		}
	}

	/* рядом с текстом веер получает свою колонку и масштабируется по её ширине */
	@media (min-width: 80rem) {
		.grid {
			grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
			align-items: center;
			gap: 4rem;
		}

		.table {
			container-type: inline-size;
		}

		.fan {
			--w: min(14.5rem, 26.5cqi);
			--h: calc(var(--w) * 1.31);
			--step: calc(var(--w) * 0.362);
		}
	}
</style>
