import { defineType } from "./registry.js";
//#region src/geometry.ts
function parseBox(s) {
	const open = s.indexOf("(");
	const [lo, hi] = s.slice(open + 1, -1).split(",");
	return [...lo.trim().split(/\s+/), ...hi.trim().split(/\s+/)].map(Number);
}
const GEO_TYPES = [
	"",
	"Point",
	"LineString",
	"Polygon",
	"MultiPoint",
	"MultiLineString",
	"MultiPolygon",
	"GeometryCollection"
];
/** Parse (E)WKB bytes -> GeoJSON-shaped object. Handles both EWKB dimension flags (PostGIS)
*  and ISO WKB type offsets (1000=Z, 2000=M, 3000=ZM), nested byte orders, and SRID. */
function parseWkb(b, pos = 0) {
	const le = b[pos] === 1;
	const u32 = (o) => le ? b.readUInt32LE(o) : b.readUInt32BE(o);
	const f64 = (o) => le ? b.readDoubleLE(o) : b.readDoubleBE(o);
	const raw = u32(pos + 1);
	let p = pos + 5;
	const hasZflag = (raw & 2147483648) !== 0, hasMflag = (raw & 1073741824) !== 0;
	const hasSrid = (raw & 536870912) !== 0;
	const isoBase = (raw & 268435455) % 1e3;
	const isoDims = Math.floor((raw & 268435455) / 1e3);
	const typeId = isoBase;
	const dims = 2 + (hasZflag || isoDims === 1 || isoDims === 3 ? 1 : 0) + (hasMflag || isoDims === 2 || isoDims === 3 ? 1 : 0);
	let srid;
	if (hasSrid) {
		srid = u32(p);
		p += 4;
	}
	const point = () => {
		const c = [];
		for (let d = 0; d < dims; d++) {
			c.push(f64(p));
			p += 8;
		}
		return c;
	};
	const ring = () => {
		const n = u32(p);
		p += 4;
		const out = [];
		for (let i = 0; i < n; i++) out.push(point());
		return out;
	};
	const type = GEO_TYPES[typeId];
	if (!type) throw new Error(`@drizzle/postgres: unsupported WKB geometry type ${typeId}`);
	let geo;
	switch (type) {
		case "Point":
			geo = {
				type,
				coordinates: point()
			};
			break;
		case "LineString":
			geo = {
				type,
				coordinates: ring()
			};
			break;
		case "Polygon": {
			const n = u32(p);
			p += 4;
			const rings = [];
			for (let i = 0; i < n; i++) rings.push(ring());
			geo = {
				type,
				coordinates: rings
			};
			break;
		}
		default: {
			const n = u32(p);
			p += 4;
			const parts = [];
			for (let i = 0; i < n; i++) {
				const r = parseWkb(b, p);
				parts.push(r.geo);
				p = r.end;
			}
			geo = type === "GeometryCollection" ? {
				type,
				geometries: parts
			} : {
				type,
				coordinates: parts.map((g) => g.coordinates)
			};
		}
	}
	if (srid !== void 0) geo.srid = srid;
	return {
		geo,
		end: p
	};
}
const parseEwkbHex = (hex) => parseWkb(Buffer.from(hex, "hex")).geo;
const ewkbPointCoords = (s) => {
	const geo = parseEwkbHex(s);
	if (geo.type !== "Point") throw new Error(`@drizzle-team/postgres/geometry: :xy/:tuple expect a Point geometry, got ${geo.type || "an empty geometry"} — use :geojson for mixed geometry columns`);
	return geo.coordinates;
};
const GEO_TARGETS = {
	geojson: parseEwkbHex,
	wkb: (s) => Buffer.from(s, "hex"),
	hex: (s) => s,
	xy: (s) => {
		const c = ewkbPointCoords(s);
		return {
			x: c[0],
			y: c[1]
		};
	},
	tuple: ewkbPointCoords
};
/** PostGIS `geometry`: raw EWKB hex text bare/:hex; GeoJSON-shaped object (:geojson); Buffer (:wkb);
*  Point-declared columns: {x,y} (:xy) or the coordinate array (:tuple) — non-Point values THROW. */
const geometry = defineType("geometry", {
	ascii: true,
	delim: ":",
	targets: GEO_TARGETS
});
/** PostGIS `geography` — same wire text as geometry. */
const geography = defineType("geography", {
	ascii: true,
	delim: ":",
	targets: GEO_TARGETS
});
const boxTargets = (is3d) => ({
	tuple: parseBox,
	xy: (s) => {
		const n = parseBox(s);
		return is3d ? {
			xmin: n[0],
			ymin: n[1],
			zmin: n[2],
			xmax: n[3],
			ymax: n[4],
			zmax: n[5]
		} : {
			xmin: n[0],
			ymin: n[1],
			xmax: n[2],
			ymax: n[3]
		};
	}
});
/** PostGIS `box2d`: raw 'BOX(…)' text bare; {xmin,ymin,xmax,ymax} (:xy); flat numbers (:tuple). */
const box2d = defineType("box2d", {
	ascii: true,
	targets: boxTargets(false)
});
/** PostGIS `box3d`: raw 'BOX3D(…)' text bare; {xmin,…,zmax} (:xy); flat numbers (:tuple). */
const box3d = defineType("box3d", {
	ascii: true,
	targets: boxTargets(true)
});
//#endregion
export { box2d, box3d, geography, geometry, parseBox, parseEwkbHex, parseWkb };
