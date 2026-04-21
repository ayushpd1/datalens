"use server";

import { getColumns, getRelations } from "../lib/fakeDb";

export async function findShortestPathBetweenEntities(sourceTableName: string, targetTableName: string, connectionId: string) {
  const relations = getRelations(connectionId);
  const graph = new Map<string, Set<string>>();

  for (const relation of relations) {
    const source = relation.source_table;
    const target = String(relation.target_table);
    if (!graph.has(source)) graph.set(source, new Set());
    if (!graph.has(target)) graph.set(target, new Set());
    graph.get(source)!.add(target);
    graph.get(target)!.add(source);
  }

  const queue: string[][] = [[sourceTableName]];
  const seen = new Set<string>([sourceTableName]);
  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    if (current === targetTableName) return path;
    for (const neighbor of graph.get(current) ?? []) {
      if (!seen.has(neighbor)) {
        seen.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }

  return null;
}

export async function getRelatedTables(entityName: string, connectionId: string): Promise<string[]> {
  return getRelations(connectionId)
    .filter((relation) => relation.source_table === entityName || relation.target_table === entityName)
    .map((relation) => relation.source_table === entityName ? String(relation.target_table) : relation.source_table)
    .filter((value, index, array) => array.indexOf(value) === index);
}

export async function getEntitySchemaContext(entityName: string, connectionId: string) {
  const columns = getColumns(entityName, connectionId).map((column) => ({
    name: column.column_name,
    type: column.data_type,
    isNullable: column.is_nullable === "YES",
    isPrimaryKey: column.is_primary_key,
    isForeignKey: column.is_foreign_key,
    references: column.foreign_table_name ? `${column.foreign_table_name}.${column.foreign_column_name}` : null,
  }));
  return { tableName: entityName, columns };
}
