/*
  Глобус первого экрана без библиотек: шар считается прямо во фрагментном шейдере
  (луч из каждой точки экрана пересекает единичную сферу), поэтому геометрии нет вовсе.
  Ортографическая проекция одна и та же в шейдере и в project(): подписи и дуги
  в разметке стоят ровно на тех местах, что и рельеф на холсте.
*/

export type Vec3 = [number, number, number];
export type View = { lon: number; lat: number; r: number; cx: number; cy: number };

const RAD = Math.PI / 180;

/** Точка на единичной сфере: x на восток от Гринвича, y к северному полюсу, z к нулевому меридиану. */
export function dir(lon: number, lat: number): Vec3 {
	const l = lon * RAD;
	const p = lat * RAD;
	return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)];
}

/** Оси экрана в координатах мира для глобуса, повёрнутого центром к (lon, lat). */
export function basis(lon: number, lat: number) {
	const l = lon * RAD;
	const p = lat * RAD;
	const east: Vec3 = [Math.cos(l), 0, -Math.sin(l)];
	const north: Vec3 = [-Math.sin(l) * Math.sin(p), Math.cos(p), -Math.cos(l) * Math.sin(p)];
	return { east, north, center: dir(lon, lat) };
}

export type Basis = ReturnType<typeof basis>;
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Экранные координаты точки мира; hidden — точка за шаром; facing — насколько она смотрит на зрителя. */
export function project(w: Vec3, b: Basis, v: View) {
	const x = dot(w, b.east);
	const y = dot(w, b.north);
	const z = dot(w, b.center);
	const hidden = z < 0 && x * x + y * y < 1;
	return { x: v.cx + x * v.r, y: v.cy - y * v.r, z, hidden };
}

/** Дуга по большому кругу, приподнятая над шаром тем выше, чем дальше конец. */
export function arc(a: Vec3, b: Vec3, steps = 40): Vec3[] {
	const th = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
	const s = Math.sin(th) || 1;
	const lift = 0.025 + 0.16 * th;
	const out: Vec3[] = [];
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		const ka = Math.sin((1 - t) * th) / s;
		const kb = Math.sin(t * th) / s;
		const h = 1 + lift * Math.sin(Math.PI * t);
		out.push([(a[0] * ka + b[0] * kb) * h, (a[1] * ka + b[1] * kb) * h, (a[2] * ka + b[2] * kb) * h]);
	}
	return out;
}

/** SVG-путь по точкам мира: невидимые за шаром участки пропускаются. */
export function path(pts: Vec3[], b: Basis, v: View, close = false) {
	let d = '';
	let pen = false;
	let all = true;
	for (const w of pts) {
		const p = project(w, b, v);
		if (p.hidden) {
			pen = false;
			all = false;
			continue;
		}
		d += `${pen ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
		pen = true;
	}
	return close && all ? d + 'Z' : d;
}

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uR;
uniform mat3 uRot;
uniform sampler2D uBase;
uniform sampler2D uRu;
uniform vec4 uRect;
uniform float uDim;
uniform float uEdge;
out vec4 o;
const float PI = 3.14159265359;

void main() {
	vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	vec2 q = (p - uCenter) / uR;
	q.y = -q.y;
	float d = length(q);
	float aa = 1.5 / uR;

	// ореол атмосферы вокруг шара
	float halo = exp(-max(d - 1.0, 0.0) * 14.0) * 0.5 * smoothstep(1.0 - aa, 1.0 + aa, d);
	vec3 haloCol = vec3(0.43, 0.62, 1.0);
	// на телефоне края поля гаснут здесь, а не CSS-маской: маска пересчитывается каждый кадр
	float edge = 1.0;
	if (uEdge > 0.0) {
		vec2 e = min(p, uRes - p) / (uRes * uEdge);
		edge = clamp(e.x, 0.0, 1.0) * clamp(e.y, 0.0, 1.0);
	}
	if (d > 1.0 + aa) { o = vec4(haloCol * halo, halo) * edge; return; }

	vec3 nv = vec3(q, sqrt(max(0.0, 1.0 - d * d)));
	vec3 w = uRot * nv;
	float lat = asin(clamp(w.y, -1.0, 1.0));
	float lon = atan(w.x, w.z);

	vec2 uv = vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI);
	vec2 dx = dFdx(uv), dy = dFdy(uv);
	dx.x -= round(dx.x); dy.x -= round(dy.x);
	vec3 c = textureGrad(uBase, uv, dx, dy).rgb;

	// Россия крупно: своя текстура поверх общей
	float span = uRect.y - uRect.x;
	float lr = lon < uRect.x ? lon + 2.0 * PI : lon;
	vec2 uv2 = vec2((lr - uRect.x) / span, (uRect.w - lat) / (uRect.w - uRect.z));
	vec2 dx2 = dFdx(uv2), dy2 = dFdy(uv2);
	float wrap = 2.0 * PI / span;
	dx2.x -= round(dx2.x / wrap) * wrap; dy2.x -= round(dy2.x / wrap) * wrap;
	float inside = smoothstep(0.0, 0.01, uv2.x) * smoothstep(1.0, 0.99, uv2.x) * smoothstep(0.0, 0.03, uv2.y) * smoothstep(1.0, 0.97, uv2.y);
	if (inside > 0.0) c = mix(c, textureGrad(uRu, clamp(uv2, 0.0, 1.0), dx2, dy2).rgb, inside);

	// мягкий свет слева сверху, край шара темнее и подсвечен изнутри
	vec3 L = normalize(vec3(-0.5, 0.55, 0.75));
	float lit = 0.42 + 0.72 * smoothstep(-0.35, 1.0, dot(nv, L));
	c *= lit;
	float rim = pow(1.0 - nv.z, 2.5);
	c += haloCol * rim * 0.28;
	// «Город»: рельеф уходит в глубину, остаётся тёмный фон под схемой
	c = mix(c, vec3(0.02, 0.05, 0.17), uDim * 0.94);

	float m = smoothstep(1.0 + aa, 1.0 - aa, d);
	o = vec4(c * m + haloCol * halo * (1.0 - m), m + halo * (1.0 - m)) * edge;
}`;

export type Globe = {
	ready: Promise<void>;
	/** edge: доля поля, на которой гаснут края (0 — без растушёвки, её делает CSS). */
	draw: (v: View, b: Basis, dim: number, dpr: number, edge?: number) => void;
	resize: (w: number, h: number) => void;
	dispose: () => void;
};

export const RU_RECT = [17, 197, 39, 83] as const;

/** Возвращает null, если WebGL2 недоступен: тогда показываем плоскую карту. */
export function createGlobe(canvas: HTMLCanvasElement, base: string, ru: string, anisotropy = 8): Globe | null {
	const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true, alpha: true });
	if (!gl) return null;

	const sh = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
		return s;
	};
	let prog: WebGLProgram;
	try {
		prog = gl.createProgram()!;
		gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
		gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
	} catch (e) {
		console.warn('globe:', e);
		return null;
	}
	gl.useProgram(prog);

	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const loc = gl.getAttribLocation(prog, 'a');
	gl.enableVertexAttribArray(loc);
	gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

	const u = (n: string) => gl.getUniformLocation(prog, n);
	const U = {
		res: u('uRes'),
		center: u('uCenter'),
		r: u('uR'),
		rot: u('uRot'),
		base: u('uBase'),
		ru: u('uRu'),
		rect: u('uRect'),
		dim: u('uDim'),
		edge: u('uEdge')
	};
	gl.uniform1i(U.base, 0);
	gl.uniform1i(U.ru, 1);
	gl.uniform4f(U.rect, RU_RECT[0] * RAD, RU_RECT[1] * RAD, RU_RECT[2] * RAD, RU_RECT[3] * RAD);

	const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
	const load = (src: string, unit: number, repeatX: boolean) =>
		new Promise<void>((resolve, reject) => {
			const img = new Image();
			img.decoding = 'async';
			img.onload = () => {
				const t = gl.createTexture();
				gl.activeTexture(gl.TEXTURE0 + unit);
				gl.bindTexture(gl.TEXTURE_2D, t);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
				gl.generateMipmap(gl.TEXTURE_2D);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeatX ? gl.REPEAT : gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, anisotropy);
				resolve();
			};
			img.onerror = () => reject(new Error('texture ' + src));
			img.src = src;
		});

	const ready = Promise.all([load(base, 0, true), load(ru, 1, false)]).then(() => undefined);

	return {
		ready,
		resize(w, h) {
			canvas.width = w;
			canvas.height = h;
			gl.viewport(0, 0, w, h);
		},
		draw(v, b, dim, dpr, edge = 0) {
			gl.uniform2f(U.res, canvas.width, canvas.height);
			gl.uniform2f(U.center, v.cx * dpr, v.cy * dpr);
			gl.uniform1f(U.r, v.r * dpr);
			gl.uniformMatrix3fv(U.rot, false, [...b.east, ...b.north, ...b.center]);
			gl.uniform1f(U.dim, dim);
			gl.uniform1f(U.edge, edge);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		dispose() {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
