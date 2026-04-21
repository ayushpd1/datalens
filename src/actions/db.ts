"use server";

import { revalidatePath } from "next/cache";
import {
  deleteConnection as deleteMockConnection,
  executeMockQuery,
  getColumns,
  getConnectionString,
  getConnections,
  getDefaultConnectionId,
  getDocumentation,
  getMetadata,
  getNumericAverage,
  getRelations,
  getRows,
  getTable,
  getUniqueness,
  saveConnection as saveMockConnection,
} from "../lib/fakeDb";

export async function getDatabaseMetadata(connectionString: string) {
  const uri = connectionString?.trim();
  if (!uri) return { success: false, error: "Connection string is required." };
  return { success: true, data: getMetadata(uri) };
}

export async function getDatabaseRelations(uri: string) {
  try {
    const metadata = await getDatabaseMetadata(uri);
    if (!metadata.success || !metadata.data) return metadata;
    return {
      success: true,
      data: {
        schema: metadata.data.schema,
        relations: getRelations(uri),
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getTableDetails(connectionString: string, tableName: string) {
  try {
    const columns = getColumns(tableName, connectionString).map((column) => ({
      name: column.column_name,
      type: column.data_type,
      is_nullable: column.is_nullable,
      column_default: column.column_default,
    }));
    return { success: true, data: columns };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getSingleTableDetails(connectionString: string, tableName: string) {
  try {
    const columns = getColumns(tableName, connectionString).map((column) => ({
      table_name: tableName,
      name: column.column_name,
      type: column.data_type,
      is_nullable: column.is_nullable,
      column_default: column.column_default,
      is_primary_key: column.is_primary_key,
      is_foreign_key: column.is_foreign_key,
      foreign_table_name: column.foreign_table_name,
      foreign_column_name: column.foreign_column_name,
    }));
    return { success: true, data: columns };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getTableRows(connectionString: string, tableName: string, page = 1, pageSize = 50) {
  try {
    return { success: true, data: getRows(tableName, page, pageSize, connectionString) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export const getDbInventory = async () => {
  try {
    const metadata = getMetadata();
    return {
      tables: metadata.counts.map((count) => ({ table_name: count.table_name })),
      columns: metadata.schema.map((column) => ({
        table_name: column.table_name,
        column_name: column.column_name,
        data_type: column.data_type,
      })),
    };
  } catch (error) {
    throw new Error("Failed to fetch schema");
  }
};

export const getConnectionStringById = async (id: string, userId: string) => {
  try {
    return getConnectionString(id || getDefaultConnectionId(), userId);
  } catch {
    return null;
  }
};

export const getSchemaDocumentation = async (connectionId: string, userId: string) => {
  try {
    const connString = await getConnectionStringById(connectionId, userId);
    if (!connString) return { success: false, error: "Unauthorized or connection not found." };
    return { success: true, data: getDocumentation(connectionId) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

export const saveConnection = async (values: {
  userId: string;
  name: string;
  provider: string;
  uri: string;
}) => {
  try {
    const result = saveMockConnection(values);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/tables");
    return result;
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

export const getUserConnections = async (userId: string) => {
  try {
    return { success: true, data: getConnections(userId) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

export async function getTableQuality(connectionString: string, tableName: string, columns: any[]) {
  try {
    const table = getTable(tableName, connectionString);
    if (!table) return { success: false, error: `Unknown table: ${tableName}` };
    const totalRows = table.rows.length;
    const metrics = columns.map((col) => {
      const name = col.column_name || col.name;
      const type = col.data_type || col.type;
      const nonNullCount = table.rows.filter((row) => row[name] !== null && row[name] !== undefined).length;
      const uniqueCount = getUniqueness(table.rows, name);
      return {
        column: name,
        type,
        completeness: totalRows > 0 ? (nonNullCount / totalRows) * 100 : 0,
        uniqueness: totalRows > 0 ? (uniqueCount / totalRows) * 100 : 0,
        avg: getNumericAverage(table.rows, name),
      };
    });
    return { success: true, data: { totalRows, metrics } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteConnection(connectionId: string, userId: string) {
  try {
    const result = deleteMockConnection(connectionId, userId);
    if (!result.success) return result;
    revalidatePath("/dashboard/connections");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function runCustomQuery(connectionId: string, userId: string | undefined, sqlText: string) {
  try {
    const uri = userId ? getConnectionString(connectionId, userId) : undefined;
    const data = executeMockQuery(sqlText, uri);
    return { success: true, data: JSON.parse(JSON.stringify(data)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function analyzeImpactAction(query: string) {
  try {
    const tables = [...query.matchAll(/\b(from|join)\s+("?[\w_]+"?)/gi)].map((match) => match[2].replace(/"/g, ""));
    const uniqueTables = [...new Set(tables)];
    const depth = Math.max(0, uniqueTables.length - 1);
    const relations = getRelations()
      .filter((relation) => uniqueTables.includes(relation.source_table) && uniqueTables.includes(String(relation.target_table)))
      .map((relation) => `${relation.source_table} -> ${relation.target_table}`);

    return {
      success: true,
      data: {
        depth,
        relations,
        impact: uniqueTables.length > 0
          ? `Query touches ${uniqueTables.length} table(s): ${uniqueTables.join(", ")}. Mock analysis mode is active.`
          : "No table references detected.",
      },
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Impact analysis failed" };
  }
}
