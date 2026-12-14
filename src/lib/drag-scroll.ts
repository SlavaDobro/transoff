import type { Attachment } from 'svelte/attachments';

/** С какого сдвига мыши это уже перетаскивание, а не нажатие на ссылку. */
const THRESHOLD = 5;

/**
 * Перетаскивание горизонтальной ленты мышью. Палец и тачпад листают ленту сами.
 * Пока тянут, на ленте висит класс `dragging`: в нём компонент выключает примагничивание.
 * onrelease получает, на сколько пикселей протянули (минус: влево, к следующему кадру).
 */
export function dragScroll(onrelease?: (dx: number) => void): Attachment<HTMLElement> {
	return (strip) => {
		let pressed = false;
		let dragging = false;
		let startX = 0;
		let startLeft = 0;

		const down = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse' || e.button !== 0) return;
			pressed = true;
			dragging = false;
			startX = e.clientX;
			startLeft = strip.scrollLeft;
		};

		const move = (e: PointerEvent) => {
			if (!pressed) return;
			const dx = e.clientX - startX;
			if (!dragging) {
				if (Math.abs(dx) < THRESHOLD) return;
				dragging = true;
				strip.classList.add('dragging');
				strip.setPointerCapture(e.pointerId);
			}
			strip.scrollLeft = startLeft - dx;
		};

		const up = (e: PointerEvent) => {
			if (!pressed) return;
			pressed = false;
			if (!dragging) return;
			if (strip.hasPointerCapture(e.pointerId)) strip.releasePointerCapture(e.pointerId);
			strip.classList.remove('dragging');
			onrelease?.(e.clientX - startX);
			// клик приходит сразу после отпускания, его гасит click ниже
			setTimeout(() => (dragging = false));
		};

		// протянули ленту за ссылку: переходить по ней не нужно
		const click = (e: MouseEvent) => {
			if (dragging) {
				e.preventDefault();
				e.stopPropagation();
			}
		};

		const nativeDrag = (e: DragEvent) => e.preventDefault();

		strip.addEventListener('pointerdown', down);
		strip.addEventListener('pointermove', move);
		strip.addEventListener('pointerup', up);
		strip.addEventListener('pointercancel', up);
		strip.addEventListener('click', click, true);
		strip.addEventListener('dragstart', nativeDrag);

		return () => {
			strip.removeEventListener('pointerdown', down);
			strip.removeEventListener('pointermove', move);
			strip.removeEventListener('pointerup', up);
			strip.removeEventListener('pointercancel', up);
			strip.removeEventListener('click', click, true);
			strip.removeEventListener('dragstart', nativeDrag);
		};
	};
}
