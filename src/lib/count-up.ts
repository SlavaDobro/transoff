/**
 * Число набирается от нуля, когда блок впервые показывается на экране.
 * Текст вокруг числа («+», «%», «ТОП-») остаётся на месте. Без JS и при «уменьшить движение»
 * сразу видно итоговое значение.
 */
export function countUp(node: HTMLElement, delay = 0) {
	const text = node.textContent ?? '';
	const match = text.match(/\d+(?:,\d+)?/);
	// «ТОП-100» не считаем: промежуточные «ТОП-37» читались бы как настоящий рейтинг
	if (!match || match.index !== 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	const [raw] = match;
	const decimals = raw.includes(',') ? raw.split(',')[1].length : 0;
	const target = parseFloat(raw.replace(',', '.'));
	const before = text.slice(0, match.index);
	const after = text.slice((match.index ?? 0) + raw.length);
	const format = (n: number) => before + n.toFixed(decimals).replace('.', ',') + after;
	// ширина не прыгает, пока цифры меняются
	node.style.fontVariantNumeric = 'tabular-nums';

	let raf = 0;
	const io = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			io.disconnect();
			const start = performance.now() + delay;
			const duration = 1400;
			const step = (now: number) => {
				const t = Math.min(1, Math.max(0, (now - start) / duration));
				// ease-out-expo: быстро набирает и плавно встаёт на место
				const k = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
				node.textContent = format(target * k);
				if (t < 1) raf = requestAnimationFrame(step);
				else node.textContent = text;
			};
			node.textContent = format(0);
			raf = requestAnimationFrame(step);
		},
		{ threshold: 0.6 }
	);
	io.observe(node);

	return {
		destroy() {
			io.disconnect();
			cancelAnimationFrame(raf);
			node.textContent = text;
		}
	};
}
