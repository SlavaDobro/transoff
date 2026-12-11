import type { DivisionId } from './content/types';

/** Черновик заявки. Подбор транспорта и записка логисту заполняют его, форма внизу страницы читает. */
export const draft = $state<{
	division: DivisionId | '';
	mass: string;
	dims: string;
	cargo: string;
	from: string;
	to: string;
	details: string;
}>({
	division: '',
	mass: '',
	dims: '',
	cargo: '',
	from: '',
	to: '',
	details: ''
});
