import { _ as ZodTypeAny, b as ZodUnion, c as ZodIntersection, d as ZodObject, f as ZodOptional, g as ZodType, i as ZodBoolean, l as ZodLiteral, m as ZodString, o as ZodEffects, t as TypeOf, u as ZodNumber, v as ZodTypeDef, y as ZodUndefined } from "./types-OgqGmnkF.js";
import { ConnectionOptions } from "tls";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "drizzle-orm/postgres";
//#region src/cli/validations/postgres.d.ts
declare const dsqlCredentials: ZodIntersection<ZodUnion<[ZodObject<{
  url: ZodString;
}, "strip", ZodTypeAny, {
  url: string;
}, {
  url: string;
}>, ZodObject<{
  host: ZodString;
  port: ZodOptional<ZodNumber>;
  user: ZodOptional<ZodString>;
  database: ZodString;
  ssl: ZodOptional<ZodUnion<[ZodLiteral<"require">, ZodLiteral<"allow">, ZodLiteral<"prefer">, ZodLiteral<"verify-full">, ZodBoolean, ZodType<ConnectionOptions, ZodTypeDef, ConnectionOptions>]>>;
}, "strip", ZodTypeAny, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}>]>, ZodObject<{
  profile: ZodOptional<ZodString>;
  region: ZodOptional<ZodString>;
  customCredentialsProvider: ZodOptional<ZodObject<{
    accessKeyId: ZodString;
    secretAccessKey: ZodString;
    sessionToken: ZodOptional<ZodString>;
    credentialScope: ZodOptional<ZodString>;
    accountId: ZodOptional<ZodString>;
  }, "strip", ZodTypeAny, {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  }, {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  }>>;
}, "strip", ZodTypeAny, {
  profile?: string | undefined;
  region?: string | undefined;
  customCredentialsProvider?: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  } | undefined;
}, {
  profile?: string | undefined;
  region?: string | undefined;
  customCredentialsProvider?: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  } | undefined;
}>>;
declare const pgDefaultCredentials: ZodUnion<[ZodObject<{
  url: ZodString;
}, "strip", ZodTypeAny, {
  url: string;
}, {
  url: string;
}>, ZodObject<{
  host: ZodString;
  port: ZodOptional<ZodNumber>;
  user: ZodOptional<ZodString>;
  password: ZodOptional<ZodString>;
  database: ZodString;
  ssl: ZodOptional<ZodUnion<[ZodLiteral<"require">, ZodLiteral<"allow">, ZodLiteral<"prefer">, ZodLiteral<"verify-full">, ZodBoolean, ZodType<ConnectionOptions, ZodTypeDef, ConnectionOptions>]>>;
}, "strip", ZodTypeAny, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  password?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  password?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}>]>;
declare const awsDataApiCredentials: ZodObject<{
  database: ZodString;
  secretArn: ZodString;
  resourceArn: ZodString;
}, "strip", ZodTypeAny, {
  database: string;
  secretArn: string;
  resourceArn: string;
}, {
  database: string;
  secretArn: string;
  resourceArn: string;
}>;
declare const pgLiteCredentials: ZodObject<{
  url: ZodString;
}, "strip", ZodTypeAny, {
  url: string;
}, {
  url: string;
}>;
declare const pgLiteClientCredentials: ZodObject<{
  client: ZodType<PGlite, ZodTypeDef, PGlite>;
}, "strip", ZodTypeAny, {
  client: PGlite;
}, {
  client: PGlite;
}>;
declare const postgresClientCredentials: ZodObject<{
  client: ZodType<Pool, ZodTypeDef, Pool>;
}, "strip", ZodTypeAny, {
  client: Pool;
}, {
  client: Pool;
}>;
declare const postgresCredentials: ZodUnion<[ZodEffects<ZodIntersection<ZodObject<{
  driver: ZodUndefined;
  client: ZodUndefined;
}, "strip", ZodTypeAny, {
  client?: undefined;
  driver?: undefined;
}, {
  client?: undefined;
  driver?: undefined;
}>, ZodUnion<[ZodObject<{
  url: ZodString;
}, "strip", ZodTypeAny, {
  url: string;
}, {
  url: string;
}>, ZodObject<{
  host: ZodString;
  port: ZodOptional<ZodNumber>;
  user: ZodOptional<ZodString>;
  password: ZodOptional<ZodString>;
  database: ZodString;
  ssl: ZodOptional<ZodUnion<[ZodLiteral<"require">, ZodLiteral<"allow">, ZodLiteral<"prefer">, ZodLiteral<"verify-full">, ZodBoolean, ZodType<ConnectionOptions, ZodTypeDef, ConnectionOptions>]>>;
}, "strip", ZodTypeAny, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  password?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  password?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}>]>>, ({
  client?: undefined;
  driver?: undefined;
} & {
  url: string;
}) | ({
  client?: undefined;
  driver?: undefined;
} & {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  password?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}), {
  client?: undefined;
  driver?: undefined;
} & ({
  url: string;
} | {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  password?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
})>, ZodEffects<ZodIntersection<ZodObject<{
  driver: ZodUndefined;
}, "strip", ZodTypeAny, {
  driver?: undefined;
}, {
  driver?: undefined;
}>, ZodObject<{
  client: ZodType<Pool, ZodTypeDef, Pool>;
}, "strip", ZodTypeAny, {
  client: Pool;
}, {
  client: Pool;
}>>, {
  client: Pool;
}, {
  driver?: undefined;
} & {
  client: Pool;
}>, ZodIntersection<ZodObject<{
  driver: ZodLiteral<"aws-data-api">;
}, "strip", ZodTypeAny, {
  driver: "aws-data-api";
}, {
  driver: "aws-data-api";
}>, ZodObject<{
  database: ZodString;
  secretArn: ZodString;
  resourceArn: ZodString;
}, "strip", ZodTypeAny, {
  database: string;
  secretArn: string;
  resourceArn: string;
}, {
  database: string;
  secretArn: string;
  resourceArn: string;
}>>, ZodIntersection<ZodObject<{
  driver: ZodLiteral<"pglite">;
}, "strip", ZodTypeAny, {
  driver: "pglite";
}, {
  driver: "pglite";
}>, ZodUnion<[ZodObject<{
  url: ZodString;
}, "strip", ZodTypeAny, {
  url: string;
}, {
  url: string;
}>, ZodObject<{
  client: ZodType<PGlite, ZodTypeDef, PGlite>;
}, "strip", ZodTypeAny, {
  client: PGlite;
}, {
  client: PGlite;
}>]>>, ZodIntersection<ZodObject<{
  driver: ZodLiteral<"dsql">;
}, "strip", ZodTypeAny, {
  driver: "dsql";
}, {
  driver: "dsql";
}>, ZodIntersection<ZodUnion<[ZodObject<{
  url: ZodString;
}, "strip", ZodTypeAny, {
  url: string;
}, {
  url: string;
}>, ZodObject<{
  host: ZodString;
  port: ZodOptional<ZodNumber>;
  user: ZodOptional<ZodString>;
  database: ZodString;
  ssl: ZodOptional<ZodUnion<[ZodLiteral<"require">, ZodLiteral<"allow">, ZodLiteral<"prefer">, ZodLiteral<"verify-full">, ZodBoolean, ZodType<ConnectionOptions, ZodTypeDef, ConnectionOptions>]>>;
}, "strip", ZodTypeAny, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}, {
  database: string;
  host: string;
  port?: number | undefined;
  user?: string | undefined;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | ConnectionOptions | undefined;
}>]>, ZodObject<{
  profile: ZodOptional<ZodString>;
  region: ZodOptional<ZodString>;
  customCredentialsProvider: ZodOptional<ZodObject<{
    accessKeyId: ZodString;
    secretAccessKey: ZodString;
    sessionToken: ZodOptional<ZodString>;
    credentialScope: ZodOptional<ZodString>;
    accountId: ZodOptional<ZodString>;
  }, "strip", ZodTypeAny, {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  }, {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  }>>;
}, "strip", ZodTypeAny, {
  profile?: string | undefined;
  region?: string | undefined;
  customCredentialsProvider?: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  } | undefined;
}, {
  profile?: string | undefined;
  region?: string | undefined;
  customCredentialsProvider?: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string | undefined;
    credentialScope?: string | undefined;
    accountId?: string | undefined;
  } | undefined;
}>>>]>;
type PostgresCredentials = TypeOf<typeof postgresCredentials>;
//#endregion
export { pgLiteClientCredentials as a, pgDefaultCredentials as i, awsDataApiCredentials as n, pgLiteCredentials as o, dsqlCredentials as r, postgresClientCredentials as s, PostgresCredentials as t };