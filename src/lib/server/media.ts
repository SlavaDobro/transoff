import type { Picture } from '#lib/picture.ts';
import type { FleetShot } from '#lib/content/fleet.ts';
import { cached, cmsGet } from './cms.ts';

/**
 * Фото из медиатеки админки. Админка наружу закрыта, поэтому файлы сайт отдаёт сам:
 * /media/<имя файла> (src/routes/media/[file]/+server.ts) берёт их из /uploads админки.
 * Подпись, описание для незрячих и точку фокуса сотрудники задают в свойствах файла в медиатеке.
 */

type CmsFormat = { url: string; width: number; height: number };

export type CmsFile = {
	name: string;
	url: string;
	width: number | null;
	height: number | null;
	alternativeText: string | null;
	caption: string | null;
	focalPoint?: { x: number; y: number } | null;
	updatedAt: string;
	formats?: Record<string, CmsFormat> | null;
};

/** Картинка с размерами для srcset. Не картинка или файла нет: undefined, на сайте останется фото из кода. */
export function toPicture(file: CmsFile | null | undefined): Picture | undefined {
	if (!file?.url || !file.width || !file.height) return undefined;
	// файл можно заменить в медиатеке под тем же именем, поэтому в адресе время правки: браузер возьмёт новый
	const version = new Date(file.updatedAt).getTime().toString(36);
	const src = (u: string) => `/media/${u.slice(u.lastIndexOf('/') + 1)}?v=${version}`;
	const set = Object.entries(file.formats ?? {})
		// thumbnail нужен самой админке, сайту хватает размеров из cms/config/plugins.ts
		.filter(([key, f]) => key !== 'thumbnail' && f.width < file.width!)
		.map(([, f]) => ({ src: src(f.url), w: f.width }))
		.sort((a, b) => a.w - b.w);
	set.push({ src: src(file.url), w: file.width });
	return { set, w: file.width, h: file.height };
}

/** Точка фокуса из медиатеки в виде object-position. */
export const focusOf = (file: CmsFile) => (file.focalPoint ? `${file.focalPoint.x}% ${file.focalPoint.y}%` : undefined);

/** Кадры ленты автопарка: подпись из поля «Заголовок» файла, описание из «Альтернативного текста». */
export function toShots(files: CmsFile[] | null | undefined): FleetShot[] {
	return (files ?? []).flatMap((file) => {
		const image = toPicture(file);
		return image
			? [{ name: file.name, w: image.w, h: image.h, caption: file.caption ?? '', alt: file.alternativeText ?? '', image }]
			: [];
	});
}

/** Лента фото на странице направления. undefined: в админке фото нет, страница берёт кадры из fleet.ts. */
export function getFleetShots(id: 'mezhgorod' | 'gorod'): Promise<FleetShot[] | undefined> {
	return cached<FleetShot[] | undefined>(
		`фото автопарка ${id}`,
		async (base) => {
			const { data } = await cmsGet<{ data: { fleetPhotos?: CmsFile[] | null } }>(
				base,
				`/api/${id}-page?fields[0]=documentId&populate[fleetPhotos]=true`
			);
			const shots = toShots(data.fleetPhotos);
			return shots.length ? shots : undefined;
		},
		undefined
	);
}
