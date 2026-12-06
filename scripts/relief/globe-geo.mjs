// Контуры всех стран в долготе и широте для текстуры глобуса.
// node scripts/relief/globe-geo.mjs <папка проекта> <файл json>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const project = path.resolve(process.argv[2]);
const out = process.argv[3];
const require = createRequire(project + '/package.json');
const { feature, mesh } = await import(pathToFileURL(require.resolve('topojson-client')).href);
const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const countries = feature(world, world.objects.countries).features;

const round = (c) => [Math.round(c[0] * 1000) / 1000, Math.round(c[1] * 1000) / 1000];
const polysOf = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p.map((r) => r.map(round)));

// границы между странами отдельно: на глобусе рисуем их тонкими линиями
const borders = mesh(world, world.objects.countries, (a, b) => a !== b).coordinates.map((l) => l.map(round));

fs.writeFileSync(
	out,
	JSON.stringify({
		countries: countries.map((f) => ({ id: f.id, polys: polysOf(f.geometry) })),
		borders
	})
);
console.log('countries', countries.length, 'borders', borders.length);
