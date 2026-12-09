import { t as Dialect } from "./chunks/schemaValidator-OgLXlvBV.js";
import { n as MissingHint, r as MissingHintsResponse, t as Hint } from "./chunks/hints-BQRI4FvZ.js";
import "./chunks/postgres-CZxl-ioE.js";
import "drizzle-orm/_relations";
import "drizzle-orm/pg-core";
//#region src/cli/commands/check-postgres.d.ts
type CheckWarning = {
  kind: 'schema_changed' | 'merge_needed' | 'not_compared';
  message: string;
};
//#endregion
//#region ../node_modules/.pnpm/@drizzle-team+brocli@0.12.1/node_modules/@drizzle-team/brocli/index.d.ts
type OptionType = 'string' | 'boolean' | 'number' | 'positional';
type OutputType = string | boolean | number | undefined;
type BuilderConfig<TType extends OptionType = OptionType> = {
  name?: string | undefined;
  aliases: string[];
  type: TType;
  description?: string;
  default?: OutputType;
  isHidden?: boolean;
  isRequired?: boolean;
  isInt?: boolean;
  minVal?: number;
  maxVal?: number;
  enumVals?: [string, ...string[]];
};
declare class OptionBuilderBase<TBuilderConfig extends BuilderConfig = BuilderConfig, TOutput extends OutputType = string, TOmit extends string = '', TEnums extends string | undefined = undefined> {
  _: {
    config: TBuilderConfig;
    /**
     * Type-level only field
     *
     * Do not attempt to access at a runtime
     */
    $output: TOutput;
  };
  private config;
  constructor(config?: TBuilderConfig);
  string<TName extends string>(name: TName): Omit<OptionBuilderBase<BuilderConfig<'string'>, string | undefined, TOmit | OptionType | 'min' | 'max' | 'int'>, TOmit | OptionType | 'min' | 'max' | 'int'>;
  string(): Omit<OptionBuilderBase<BuilderConfig<'string'>, string | undefined, TOmit | OptionType | 'min' | 'max' | 'int'>, TOmit | OptionType | 'min' | 'max' | 'int'>;
  number<TName extends string>(name: TName): Omit<OptionBuilderBase<BuilderConfig<'number'>, number | undefined, TOmit | OptionType | 'enum'>, TOmit | OptionType | 'enum'>;
  number(): Omit<OptionBuilderBase<BuilderConfig<'number'>, string | undefined, TOmit | OptionType | 'enum'>, TOmit | OptionType | 'enum'>;
  boolean<TName extends string>(name: TName): Omit<OptionBuilderBase<BuilderConfig<'boolean'>, boolean | undefined, TOmit | OptionType | 'min' | 'max' | 'enum' | 'int'>, TOmit | OptionType | 'min' | 'max' | 'enum' | 'int'>;
  boolean(): Omit<OptionBuilderBase<BuilderConfig<'boolean'>, boolean | undefined, TOmit | OptionType | 'min' | 'max' | 'enum' | 'int'>, TOmit | OptionType | 'min' | 'max' | 'enum' | 'int'>;
  positional<TName extends string>(displayName: TName): Omit<OptionBuilderBase<BuilderConfig<'positional'>, string | undefined, TOmit | OptionType | 'min' | 'max' | 'int' | 'alias'>, TOmit | OptionType | 'min' | 'max' | 'int' | 'alias'>;
  positional(): Omit<OptionBuilderBase<BuilderConfig<'positional'>, string | undefined, TOmit | OptionType | 'min' | 'max' | 'int' | 'alias'>, TOmit | OptionType | 'min' | 'max' | 'int' | 'alias'>;
  alias(...aliases: string[]): Omit<OptionBuilderBase<TBuilderConfig, TOutput, TOmit | 'alias'>, TOmit | 'alias'>;
  desc<TDescription extends string>(description: TDescription): Omit<OptionBuilderBase<TBuilderConfig, TOutput, TOmit | 'desc'>, TOmit | 'desc'>;
  hidden(): Omit<OptionBuilderBase<TBuilderConfig, TOutput, TOmit | 'hidden'>, TOmit | 'hidden'>;
  required(): Omit<OptionBuilderBase<TBuilderConfig, Exclude<TOutput, undefined>, TOmit | 'required' | 'default'>, TOmit | 'required' | 'default'>;
  default<TDefVal extends TEnums extends undefined ? Exclude<TOutput, undefined> : TEnums>(value: TDefVal): Omit<OptionBuilderBase<TBuilderConfig, Exclude<TOutput, undefined>, TOmit | 'enum' | 'required' | 'default', TEnums>, TOmit | 'enum' | 'required' | 'default'>;
  enum<TValues extends [string, ...string[]], TUnion extends TValues[number] = TValues[number]>(...values: TValues): Omit<OptionBuilderBase<TBuilderConfig, TUnion | (TOutput extends undefined ? undefined : never), TOmit | 'enum', TUnion>, TOmit | 'enum'>;
  min(value: number): Omit<OptionBuilderBase<TBuilderConfig, TOutput, TOmit | 'min'>, TOmit | 'min'>;
  max(value: number): Omit<OptionBuilderBase<TBuilderConfig, TOutput, TOmit | 'max'>, TOmit | 'max'>;
  int(): Omit<OptionBuilderBase<TBuilderConfig, TOutput, TOmit | 'int'>, TOmit | 'int'>;
}
type GenericBuilderInternalsFields = {
  /**
   * Type-level only field
   *
   * Do not attempt to access at a runtime
   */
  $output: OutputType;
  config: BuilderConfig;
};
type GenericBuilderInternals = {
  _: GenericBuilderInternalsFields;
};
type Simplify<T> = { [K in keyof T]: T[K]; } & {};
//#endregion
//#region src/@types/utils.d.ts
declare global {
  interface String {
    trimChar(char: string): string;
    squashSpaces(): string;
    capitalise(): string;
    camelCase(): string;
    snake_case(): string;
    concatIf(it: string, condition: boolean): string;
  }
  interface Array<T> {
    random(): T;
  }
}
//#endregion
//#region src/cli/schema.d.ts
declare const generateOptions: {
  readonly config: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly dialect: Omit<OptionBuilderBase<BuilderConfig<"string">, "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach" | "duckdb" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly driver: Omit<OptionBuilderBase<BuilderConfig<"string">, "d1-http" | "expo" | "durable-sqlite" | "sqlite-cloud" | "aws-data-api" | "pglite" | "dsql" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly schema: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly out: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly name: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly breakpoints: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly custom: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly ignoreConflicts: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly fixConflicts: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly explain: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly output: Omit<OptionBuilderBase<BuilderConfig<"string">, "text" | "json", "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly hints: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly hintsFile: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
};
declare const pushOptions: {
  readonly verbose: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly strict: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly force: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly output: Omit<OptionBuilderBase<BuilderConfig<"string">, "text" | "json", "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly explain: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly hints: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly hintsFile: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly url: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly host: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly port: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly user: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly password: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly database: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly ssl: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly authToken: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly tlsSecurity: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly driver: Omit<OptionBuilderBase<BuilderConfig<"string">, "d1-http" | "expo" | "durable-sqlite" | "sqlite-cloud" | "aws-data-api" | "pglite" | "dsql" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly tablesFilter: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly schemaFilter: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly extensionsFilters: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly config: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly dialect: Omit<OptionBuilderBase<BuilderConfig<"string">, "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach" | "duckdb" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly schema: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
};
declare const checkOptions: {
  readonly config: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly dialect: Omit<OptionBuilderBase<BuilderConfig<"string">, "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach" | "duckdb" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly out: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly schema: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly ignoreConflicts: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly output: Omit<OptionBuilderBase<BuilderConfig<"string">, "text" | "json", "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
};
declare const upOptions: {
  readonly config: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly dialect: Omit<OptionBuilderBase<BuilderConfig<"string">, "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach" | "duckdb" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly out: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly output: Omit<OptionBuilderBase<BuilderConfig<"string">, "text" | "json", "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
};
declare const pullOptions: {
  readonly output: Omit<OptionBuilderBase<BuilderConfig<"string">, "text" | "json", "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly url: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly host: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly port: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly user: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly password: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly database: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly ssl: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly authToken: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly tlsSecurity: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly driver: Omit<OptionBuilderBase<BuilderConfig<"string">, "d1-http" | "expo" | "durable-sqlite" | "sqlite-cloud" | "aws-data-api" | "pglite" | "dsql" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly tablesFilter: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly schemaFilter: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly extensionsFilters: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly config: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly dialect: Omit<OptionBuilderBase<BuilderConfig<"string">, "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach" | "duckdb" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly out: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly breakpoints: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly casing: Omit<OptionBuilderBase<BuilderConfig<"string">, "camel" | "preserve" | undefined, "enum" | "min" | "max" | OptionType | "int", "camel" | "preserve">, "enum" | "min" | "max" | OptionType | "int">;
  readonly init: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
};
declare const exportOptions: {
  readonly sql: Omit<OptionBuilderBase<BuilderConfig<"boolean">, boolean, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
  readonly config: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly dialect: Omit<OptionBuilderBase<BuilderConfig<"string">, "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach" | "duckdb" | undefined, "enum" | "min" | "max" | OptionType | "int" | "desc", undefined>, "enum" | "min" | "max" | OptionType | "int" | "desc">;
  readonly schema: Omit<OptionBuilderBase<BuilderConfig<"string">, string | undefined, "min" | "max" | OptionType | "int" | "desc", undefined>, "min" | "max" | OptionType | "int" | "desc">;
  readonly output: Omit<OptionBuilderBase<BuilderConfig<"string">, "text" | "json", "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc", undefined>, "default" | "enum" | "required" | "min" | "max" | OptionType | "int" | "desc">;
};
//#endregion
//#region src/cli/contract.d.ts
type BrocliInputOf<TOptions extends Record<string, GenericBuilderInternals>> = Simplify<{ [K in keyof TOptions]?: TOptions[K]['_']['$output'] | undefined; }>;
type GenerateOptionsInput = BrocliInputOf<typeof generateOptions> & {
  dialect?: Dialect;
};
type PushOptionsInput = BrocliInputOf<typeof pushOptions> & {
  dialect?: Dialect;
};
/**
 * Public SDK option type; the `output` flag is omitted because the SDK always
 * runs in JSON mode internally and never accepts a caller-supplied output mode.
 * `hints` is a raw `Hint[]`, whereas the CLI `--hints` flag takes a JSON string.
 */
type GenerateOptions = Omit<GenerateOptionsInput, 'output' | 'hints'> & {
  hints?: Hint[];
};
/**
 * Public SDK option type; the `output` flag is omitted because the SDK always
 * runs in JSON mode internally and never accepts a caller-supplied output mode.
 * `hints` is a raw `Hint[]`, whereas the CLI `--hints` flag takes a JSON string.
 */
type PushOptions = Omit<PushOptionsInput, 'output' | 'hints'> & {
  hints?: Hint[];
};
type CheckOptionsInput = BrocliInputOf<typeof checkOptions> & {
  dialect?: Dialect;
};
type CheckOptions = Omit<CheckOptionsInput, 'output'>;
type ExportOptionsInput = BrocliInputOf<typeof exportOptions> & {
  dialect?: Dialect;
};
type ExportOptions = Omit<ExportOptionsInput, 'output'>;
type UpOptionsInput = BrocliInputOf<typeof upOptions> & {
  dialect?: Dialect;
};
type UpOptions = Omit<UpOptionsInput, 'output'>;
type PullOptionsInput = BrocliInputOf<typeof pullOptions> & {
  dialect?: Dialect;
};
type PullOptions = Omit<PullOptionsInput, 'output'>;
//#endregion
//#region src/cli-sdk/check.d.ts
declare const check: (opts: CheckOptions) => Promise<{
  status: "error";
  error: {
    cause?: string | undefined;
    code: string;
    sql?: undefined;
    params?: undefined;
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    sql: string;
    params: any[];
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    message: string;
    sql?: undefined;
    params?: undefined;
  };
} | {
  warnings?: CheckWarning[] | undefined;
  status: "ok";
  dialect: "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach" | "duckdb";
}>;
//#endregion
//#region src/cli-sdk/export.d.ts
declare const exportSql: (opts: ExportOptions) => Promise<{
  status: "error";
  error: {
    cause?: string | undefined;
    code: string;
    sql?: undefined;
    params?: undefined;
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    sql: string;
    params: any[];
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    message: string;
    sql?: undefined;
    params?: undefined;
  };
} | {
  status: "ok";
  dialect: "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach";
  statements: string[];
  warnings: string[];
}>;
//#endregion
//#region src/cli-sdk/generate.d.ts
declare const generate: (opts: GenerateOptions) => Promise<{
  status: "error";
  error: {
    cause?: string | undefined;
    code: string;
    sql?: undefined;
    params?: undefined;
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    sql: string;
    params: any[];
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    message: string;
    sql?: undefined;
    params?: undefined;
  };
} | {
  status: "no_changes";
  dialect: string | undefined;
} | {
  status: "ok";
  dialect: string | undefined;
  migration_path: string;
} | MissingHintsResponse | {
  status: "ok";
  dialect: string;
}>;
//#endregion
//#region src/cli-sdk/pull.d.ts
declare const pull: (opts: PullOptions) => Promise<{
  status: "error";
  error: {
    cause?: string | undefined;
    code: string;
    sql?: undefined;
    params?: undefined;
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    sql: string;
    params: any[];
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    message: string;
    sql?: undefined;
    params?: undefined;
  };
} | {
  schemaPath: string;
  relationsPath?: string;
  snapshotPath: string;
  migrationPath?: string;
  status: "ok";
  dialect: "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach";
}>;
//#endregion
//#region src/cli-sdk/push.d.ts
declare const push: (opts: PushOptions) => Promise<{
  status: "error";
  error: {
    cause?: string | undefined;
    code: string;
    sql?: undefined;
    params?: undefined;
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    sql: string;
    params: any[];
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    message: string;
    sql?: undefined;
    params?: undefined;
  };
} | MissingHintsResponse | {
  status: "no_changes";
  dialect: string;
} | {
  status: "ok";
  dialect: string;
}>;
//#endregion
//#region src/cli-sdk/up.d.ts
declare const up: (opts: UpOptions) => Promise<{
  status: "error";
  error: {
    cause?: string | undefined;
    code: string;
    sql?: undefined;
    params?: undefined;
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    sql: string;
    params: any[];
    message?: undefined;
  };
} | {
  status: "error";
  error: {
    code: string;
    message: string;
    sql?: undefined;
    params?: undefined;
  };
} | {
  status: "ok";
  dialect: "mssql" | "postgresql" | "mysql" | "sqlite" | "turso" | "singlestore" | "cockroach";
  upgraded: string[];
}>;
//#endregion
export { type CheckOptions, type ExportOptions, type GenerateOptions, type Hint, type MissingHint, type PullOptions, type PushOptions, type UpOptions, check, exportSql, generate, pull, push, up };