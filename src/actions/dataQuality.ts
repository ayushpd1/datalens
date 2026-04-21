"use server";

import { getColumns, getMetadata, getRelations, getTable } from "../lib/fakeDb";

export interface QualityMetric {
  type: string;
  count: number;
  affected_table: string;
  column?: string;
}

export interface HealthScore {
  table: string;
  score: number;
  status: "GOOD" | "WARNING" | "CRITICAL";
}

async function getSchemaFromMock(tableName: string, connectionId: string) {
  return getColumns(tableName, connectionId).map((column) => ({
    name: column.column_name,
    type: column.data_type,
    isNullable: column.is_nullable === "YES",
    isPrimaryKey: column.is_primary_key,
    isForeignKey: column.is_foreign_key,
    referencesTable: column.foreign_table_name,
    referencesColumn: column.foreign_column_name,
  }));
}

export async function getDataQualityMetrics(tableName: string, connectionId: string, userId: string) {
  const queries: { type: string; query: string }[] = [{ type: "Schema Discovery", query: "Derived from local mock metadata" }];
  const schema = await getSchemaFromMock(tableName, connectionId);
  const table = getTable(tableName, connectionId);
  if (!table) return { success: false, error: `Unknown table: ${tableName}` };

  try {
    const results: any = {
      orphans: [],
      duplicates: [],
      nullViolations: [],
      freshness: null,
      health: null,
    };

    for (const col of schema) {
      if (col.isForeignKey && col.referencesTable && col.referencesColumn) {
        const referenceColumn = col.referencesColumn;
        const parent = getTable(col.referencesTable, connectionId);
        const parentIds = new Set(parent?.rows.map((row) => row[referenceColumn]) ?? []);
        const orphanCount = table.rows.filter((row) => row[col.name] !== null && !parentIds.has(row[col.name])).length;
        results.orphans.push({ type: "integrity_check", orphan_count: orphanCount, affected_table: tableName, fk_column: col.name });
        queries.push({ type: `Orphan Check (${col.name})`, query: `Checked ${tableName}.${col.name} against ${col.referencesTable}.${referenceColumn}` });
      }
    }

    const pk = schema.find((column) => column.isPrimaryKey);
    if (pk) {
      const duplicateCount = table.rows.length - new Set(table.rows.map((row) => row[pk.name])).size;
      results.duplicates.push({ type: "duplicate_check", count: duplicateCount, column: pk.name });
      queries.push({ type: `PK Duplicate Check (${pk.name})`, query: `Checked duplicate values for ${tableName}.${pk.name}` });
    }

    for (const col of schema) {
      if (!col.isNullable) {
        const nullCount = table.rows.filter((row) => row[col.name] === null).length;
        const ratio = table.rows.length > 0 ? nullCount / table.rows.length : 0;
        if (nullCount > 0 || ratio > 0.2) {
          results.nullViolations.push({ column: col.name, count: nullCount, ratio });
        }
        queries.push({ type: `Null Violation Check (${col.name})`, query: `Checked nulls for ${tableName}.${col.name}` });
      }
    }

    const timeCol = schema.find((column) => column.name.toLowerCase() === "updated_at" || column.name.toLowerCase() === "created_at");
    if (timeCol) {
      const maxValue = table.rows.reduce<string | null>((latest, row) => {
        const value = row[timeCol.name];
        if (typeof value !== "string") return latest;
        if (!latest) return value;
        return value > latest ? value : latest;
      }, null);
      if (maxValue) {
        const diffDays = Math.floor((Date.now() - new Date(maxValue).getTime()) / (1000 * 60 * 60 * 24));
        results.freshness = { freshness_days: diffDays };
      }
      queries.push({ type: `Freshness Check (${timeCol.name})`, query: `Checked max timestamp for ${tableName}.${timeCol.name}` });
    }

    let score = 100;
    score -= results.orphans.reduce((acc: number, orphan: any) => acc + (orphan.orphan_count > 0 ? 10 : 0), 0);
    score -= results.duplicates.reduce((acc: number, duplicate: any) => acc + (duplicate.count > 0 ? 20 : 0), 0);
    score -= results.nullViolations.length * 5;
    score -= (results.freshness?.freshness_days || 0) > 30 ? 10 : 0;
    score = Math.max(0, score);

    results.health = {
      table: tableName,
      score,
      status: score > 80 ? "GOOD" : score > 50 ? "WARNING" : "CRITICAL",
    };

    return { success: true, data: { ...results, executedQueries: queries } };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function getStructuralAnalysis(connectionId: string) {
  try {
    const relations = getRelations(connectionId);
    const degreeMap = new Map<string, number>();
    const adjacency = new Map<string, Set<string>>();

    for (const relation of relations) {
      const source = relation.source_table;
      const target = String(relation.target_table);
      degreeMap.set(source, (degreeMap.get(source) ?? 0) + 1);
      degreeMap.set(target, (degreeMap.get(target) ?? 0) + 1);
      if (!adjacency.has(source)) adjacency.set(source, new Set());
      adjacency.get(source)!.add(target);
    }

    const tableNames = getMetadata().counts.map((count) => count.table_name);
    const isolated = tableNames.filter((tableName) => !degreeMap.has(tableName));
    const hubs = [...degreeMap.entries()]
      .filter(([, degree]) => degree > 1)
      .map(([name, connections]) => ({ name, connections }));

    const visitDepth = (start: string, seen = new Set<string>()): number => {
      seen.add(start);
      const neighbors = adjacency.get(start);
      if (!neighbors || neighbors.size === 0) return 0;
      return Math.max(
        ...[...neighbors]
          .filter((neighbor) => !seen.has(neighbor))
          .map((neighbor) => 1 + visitDepth(neighbor, new Set(seen))),
        0,
      );
    };

    return {
      success: true,
      data: {
        isolated,
        maxDepth: tableNames.reduce((max, tableName) => Math.max(max, visitDepth(tableName)), 0),
        hubs,
        executedQueries: [{ type: "Graph", query: "Computed from local mock foreign-key graph" }],
      },
    };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
