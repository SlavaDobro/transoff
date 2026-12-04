import type { DivisionId } from './content/types';

/** Черновик заявки. Подбор транспорта заполняет его, форма внизу страницы читает. */
export const draft = $state<{
	division: DivisionId | '';
	mass: string;
	dims: string;
	cargo: string;
}>({
	division: '',
	mass: '',
	dims: '',
	cargo: ''
});
