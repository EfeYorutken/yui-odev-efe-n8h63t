import { CustomType } from "./registry.js";
//#region src/geometry.d.ts
declare function parseBox(s: string): number[];
interface GeoJson {
  type: string;
  coordinates?: unknown;
  geometries?: GeoJson[];
  srid?: number;
}
/** Parse (E)WKB bytes -> GeoJSON-shaped object. Handles both EWKB dimension flags (PostGIS)
 *  and ISO WKB type offsets (1000=Z, 2000=M, 3000=ZM), nested byte orders, and SRID. */
declare function parseWkb(b: Buffer, pos?: number): {
  geo: GeoJson;
  end: number;
};
declare const parseEwkbHex: (hex: string) => GeoJson;
/** PostGIS `geometry`: raw EWKB hex text bare/:hex; GeoJSON-shaped object (:geojson); Buffer (:wkb);
 *  Point-declared columns: {x,y} (:xy) or the coordinate array (:tuple) — non-Point values THROW. */
declare const geometry: CustomType<"hex" | "geojson" | "wkb" | "xy" | "tuple">;
/** PostGIS `geography` — same wire text as geometry. */
declare const geography: CustomType<"hex" | "geojson" | "wkb" | "xy" | "tuple">;
/** PostGIS `box2d`: raw 'BOX(…)' text bare; {xmin,ymin,xmax,ymax} (:xy); flat numbers (:tuple). */
declare const box2d: CustomType<"xy" | "tuple">;
/** PostGIS `box3d`: raw 'BOX3D(…)' text bare; {xmin,…,zmax} (:xy); flat numbers (:tuple). */
declare const box3d: CustomType<"xy" | "tuple">;
//#endregion
export { GeoJson, box2d, box3d, geography, geometry, parseBox, parseEwkbHex, parseWkb };