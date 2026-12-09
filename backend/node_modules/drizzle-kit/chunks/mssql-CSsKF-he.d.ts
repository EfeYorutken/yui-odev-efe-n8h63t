import { _ as ZodTypeAny, b as ZodUnion, d as ZodObject, f as ZodOptional, i as ZodBoolean, m as ZodString, t as TypeOf, u as ZodNumber } from "./types-OgqGmnkF.js";
//#region src/cli/validations/mssql.d.ts
declare const mssqlCredentials: ZodUnion<[ZodObject<{
  url: ZodString;
}, "strip", ZodTypeAny, {
  url: string;
}, {
  url: string;
}>, ZodObject<{
  port: ZodOptional<ZodNumber>;
  user: ZodString;
  password: ZodString;
  database: ZodOptional<ZodString>;
  server: ZodString;
  options: ZodOptional<ZodObject<{
    encrypt: ZodOptional<ZodBoolean>;
    trustServerCertificate: ZodOptional<ZodBoolean>;
  }, "strip", ZodTypeAny, {
    encrypt?: boolean | undefined;
    trustServerCertificate?: boolean | undefined;
  }, {
    encrypt?: boolean | undefined;
    trustServerCertificate?: boolean | undefined;
  }>>;
}, "strip", ZodTypeAny, {
  user: string;
  password: string;
  server: string;
  options?: {
    encrypt?: boolean | undefined;
    trustServerCertificate?: boolean | undefined;
  } | undefined;
  port?: number | undefined;
  database?: string | undefined;
}, {
  user: string;
  password: string;
  server: string;
  options?: {
    encrypt?: boolean | undefined;
    trustServerCertificate?: boolean | undefined;
  } | undefined;
  port?: number | undefined;
  database?: string | undefined;
}>]>;
type MssqlCredentials = TypeOf<typeof mssqlCredentials>;
//#endregion
export { mssqlCredentials as n, MssqlCredentials as t };