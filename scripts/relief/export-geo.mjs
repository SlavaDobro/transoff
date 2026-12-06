// Экспорт параметров проекции карты сайта и контуров стран для построения рельефа.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const project = path.resolve(process.argv[2]);
const out = process.argv[3];
const require = createRequire(project + '/package.json');
const { geoConicEqualArea, geoPath } = await import(pathToFileURL(require.resolve('d3-geo')).href);
const { feature } = await import(pathToFileURL(require.resolve('topojson-client')).href);
const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const countries = feature(world, world.objects.countries).features;
const russia = countries.find((f) => f.id === '643');

// проекция подобрана под первый экран сайта; менять вместе с points.py и build-height.py
const WIDTH = 1600;
const PAD = 24;
const projection = geoConicEqualArea().rotate([-100, 0]).parallels([50, 70]).precision(0.1);
projection.fitWidth(WIDTH - PAD * 2, russia);
const [[bx0, by0], [bx1, by1]] = geoPath(projection).bounds(russia);
const [tx, ty] = projection.translate();
projection.translate([tx - bx0 + PAD, ty - by0 + PAD]);
const HEIGHT = Math.ceil(by1 - by0 + PAD * 2);

const ringsOf = (f) => {
	const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
	return polys.map((poly) => poly.map((ring) => ring.map((c) => projection(c)).filter(Boolean)));
};

const lands = [];
for (const f of countries) {
	const b = geoPath(projection).bounds(f);
	if (!isFinite(b[0][0])) continue;
	// только то, что попадает в кадр с запасом
	if (b[1][0] < -400 || b[0][0] > WIDTH + 400 || b[1][1] < -400 || b[0][1] > HEIGHT + 600) continue;
	lands.push({ id: f.id, name: f.properties.name, polys: ringsOf(f) });
}

fs.writeFileSync(
	out,
	JSON.stringify({
		width: WIDTH,
		height: HEIGHT,
		scale: projection.scale(),
		translate: projection.translate(),
		rotate: projection.rotate(),
		parallels: [50, 70],
		lands
	})
);
console.log('ok', WIDTH, HEIGHT, projection.scale(), projection.translate(), lands.length, lands.map((l) => l.name).join(', '));
