import { url } from '#lib/url.ts';

/**
 * Фото из медиатеки админки. set: готовые размеры по возрастанию ширины, последний самый крупный.
 * w и h: размеры самого крупного файла. Собирает такие объекты src/lib/server/media.ts.
 */
export type Picture = { set: { src: string; w: number }[]; w: number; h: number };

export const pictureSrcset = (p: Picture) => p.set.map((v) => `${url(v.src)} ${v.w}w`).join(', ');

/** Файл для src: не уже want, а если такого нет, самый крупный. */
export const pictureSrc = (p: Picture, want: number) =>
	url((p.set.find((v) => v.w >= want) ?? p.set[p.set.length - 1]).src);
