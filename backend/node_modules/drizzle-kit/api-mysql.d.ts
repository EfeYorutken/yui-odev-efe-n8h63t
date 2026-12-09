import { t as MysqlCredentials } from "./chunks/mysql-D761nO1v.js";
//#region src/ext/api-mysql.d.ts
declare const startStudioServer: (imports: Record<string, unknown>, credentials: MysqlCredentials, options?: {
  host?: string;
  port?: number;
  key?: string;
  cert?: string;
}) => Promise<void>;
//#endregion
export { startStudioServer };