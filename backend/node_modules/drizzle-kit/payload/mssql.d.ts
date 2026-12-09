import { n as EntitiesFilterConfig } from "../chunks/common-CNwwifKI.js";
import { n as MissingHint, t as Hint } from "../chunks/hints-BQRI4FvZ.js";
import { t as MissingHintsError } from "../chunks/errors-eS2_X_U0.js";
import { t as MssqlCredentials } from "../chunks/mssql-CSsKF-he.js";
import { MsSqlDatabase } from "drizzle-orm/mssql-core";
//#region src/dialects/mssql/snapshot.d.ts
declare const snapshotValidator: {
  shape: {
    version: "2";
    dialect: "mssql";
    id: string;
    prevIds: string[];
    ddl: ({
      name: string;
      entityType: "schemas";
    } | {
      schema: string;
      name: string;
      entityType: "tables";
    } | {
      schema: string;
      table: string;
      name: string;
      type: string;
      notNull: boolean;
      generated: {
        type: "persisted" | "virtual";
        as: string;
      } | null;
      identity: {
        increment: number;
        seed: number;
      } | null;
      entityType: "columns";
    } | {
      schema: string;
      table: string;
      name: string;
      nameExplicit: boolean;
      columns: string[];
      entityType: "pks";
    } | {
      schema: string;
      table: string;
      name: string;
      columns: string[];
      nameExplicit: boolean;
      schemaTo: string;
      tableTo: string;
      columnsTo: string[];
      onUpdate: "NO ACTION" | "CASCADE" | "SET NULL" | "SET DEFAULT";
      onDelete: "NO ACTION" | "CASCADE" | "SET NULL" | "SET DEFAULT";
      entityType: "fks";
    } | {
      schema: string;
      table: string;
      name: string;
      columns: {
        value: string;
        isExpression: boolean;
      }[];
      isUnique: boolean;
      where: string | null;
      entityType: "indexes";
    } | {
      schema: string;
      table: string;
      name: string;
      nameExplicit: boolean;
      columns: string[];
      entityType: "uniques";
    } | {
      schema: string;
      table: string;
      name: string;
      value: string;
      entityType: "checks";
    } | {
      schema: string;
      table: string;
      name: string;
      column: string;
      nameExplicit: boolean;
      default: string | null;
      entityType: "defaults";
    } | {
      schema: string;
      name: string;
      definition: string;
      encryption: boolean | null;
      schemaBinding: boolean | null;
      viewMetadata: boolean | null;
      checkOption: boolean | null;
      entityType: "views";
    })[];
    renames: string[];
  };
  parse: (obj: unknown) => {
    success: boolean;
    data: {
      version: "2";
      dialect: "mssql";
      id: string;
      prevIds: string[];
      ddl: ({
        name: string;
        entityType: "schemas";
      } | {
        schema: string;
        name: string;
        entityType: "tables";
      } | {
        schema: string;
        table: string;
        name: string;
        type: string;
        notNull: boolean;
        generated: {
          type: "persisted" | "virtual";
          as: string;
        } | null;
        identity: {
          increment: number;
          seed: number;
        } | null;
        entityType: "columns";
      } | {
        schema: string;
        table: string;
        name: string;
        nameExplicit: boolean;
        columns: string[];
        entityType: "pks";
      } | {
        schema: string;
        table: string;
        name: string;
        columns: string[];
        nameExplicit: boolean;
        schemaTo: string;
        tableTo: string;
        columnsTo: string[];
        onUpdate: "NO ACTION" | "CASCADE" | "SET NULL" | "SET DEFAULT";
        onDelete: "NO ACTION" | "CASCADE" | "SET NULL" | "SET DEFAULT";
        entityType: "fks";
      } | {
        schema: string;
        table: string;
        name: string;
        columns: {
          value: string;
          isExpression: boolean;
        }[];
        isUnique: boolean;
        where: string | null;
        entityType: "indexes";
      } | {
        schema: string;
        table: string;
        name: string;
        nameExplicit: boolean;
        columns: string[];
        entityType: "uniques";
      } | {
        schema: string;
        table: string;
        name: string;
        value: string;
        entityType: "checks";
      } | {
        schema: string;
        table: string;
        name: string;
        column: string;
        nameExplicit: boolean;
        default: string | null;
        entityType: "defaults";
      } | {
        schema: string;
        name: string;
        definition: string;
        encryption: boolean | null;
        schemaBinding: boolean | null;
        viewMetadata: boolean | null;
        checkOption: boolean | null;
        entityType: "views";
      })[];
      renames: string[];
    } | null;
    errors?: string[] | undefined;
  };
  strict: (obj: unknown) => {
    version: "2";
    dialect: "mssql";
    id: string;
    prevIds: string[];
    ddl: ({
      name: string;
      entityType: "schemas";
    } | {
      schema: string;
      name: string;
      entityType: "tables";
    } | {
      schema: string;
      table: string;
      name: string;
      type: string;
      notNull: boolean;
      generated: {
        type: "persisted" | "virtual";
        as: string;
      } | null;
      identity: {
        increment: number;
        seed: number;
      } | null;
      entityType: "columns";
    } | {
      schema: string;
      table: string;
      name: string;
      nameExplicit: boolean;
      columns: string[];
      entityType: "pks";
    } | {
      schema: string;
      table: string;
      name: string;
      columns: string[];
      nameExplicit: boolean;
      schemaTo: string;
      tableTo: string;
      columnsTo: string[];
      onUpdate: "NO ACTION" | "CASCADE" | "SET NULL" | "SET DEFAULT";
      onDelete: "NO ACTION" | "CASCADE" | "SET NULL" | "SET DEFAULT";
      entityType: "fks";
    } | {
      schema: string;
      table: string;
      name: string;
      columns: {
        value: string;
        isExpression: boolean;
      }[];
      isUnique: boolean;
      where: string | null;
      entityType: "indexes";
    } | {
      schema: string;
      table: string;
      name: string;
      nameExplicit: boolean;
      columns: string[];
      entityType: "uniques";
    } | {
      schema: string;
      table: string;
      name: string;
      value: string;
      entityType: "checks";
    } | {
      schema: string;
      table: string;
      name: string;
      column: string;
      nameExplicit: boolean;
      default: string | null;
      entityType: "defaults";
    } | {
      schema: string;
      name: string;
      definition: string;
      encryption: boolean | null;
      schemaBinding: boolean | null;
      viewMetadata: boolean | null;
      checkOption: boolean | null;
      entityType: "views";
    })[];
    renames: string[];
  };
};
type MssqlSnapshot = typeof snapshotValidator.shape;
//#endregion
//#region src/dialects/mssql/versions.d.ts
declare const upToV2: (it: Record<string, any>) => {
  snapshot: MssqlSnapshot;
  hints: string[];
};
//#endregion
//#region src/payload/mssql.d.ts
declare const generateDrizzleJson: (imports: Record<string, unknown>, prevId?: string, schemaFilters?: string[]) => Promise<MssqlSnapshot>;
declare const generateMigration: (prev: MssqlSnapshot, cur: MssqlSnapshot, options?: {
  hints?: Hint[];
}) => Promise<string[]>;
declare const pushSchema: (imports: Record<string, unknown>, drizzleInstance: MsSqlDatabase<any, any>, entitiesConfig?: EntitiesFilterConfig, migrationsConfig?: {
  table?: string;
  schema?: string;
}, options?: {
  hints?: Hint[];
}) => Promise<{
  sqlStatements: string[];
  hints: {
    hint: string;
    statement?: string;
  }[];
  apply: () => Promise<void>;
}>;
declare const startStudioServer: (_imports: Record<string, unknown>, _credentials: MssqlCredentials, _options?: {
  host?: string;
  port?: number;
  key?: string;
  cert?: string;
}) => Promise<never>;
//#endregion
export { type Hint, type MissingHint, type MissingHintsError, generateDrizzleJson, generateMigration, pushSchema, startStudioServer, upToV2 as up };