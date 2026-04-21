"use server";

import { getDocumentation, getMetadata } from "../lib/fakeDb";
import { generateSqlAnswer } from "../lib/schemaAi";

export async function syncAIDocumentation(connectionId: string) {
  if (!connectionId) return { success: false, error: "Connection ID required." };
  try {
    const docs = getDocumentation(connectionId);
    return { success: true, message: `Mock documentation refreshed for ${docs.length} tables.` };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : "Documentation sync failed." };
  }
}

export async function indexRemoteDatabase(_connectionId: string, _connectionString: string) {
  try {
    void _connectionId;
    void _connectionString;
    const schema = getMetadata().schema;
    return { success: true, message: `Indexed ${new Set(schema.map((column) => column.table_name)).size} mock tables locally.` };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : "Indexing failed." };
  }
}

export async function getRelevantTables(userQuery: string, connectionId: string) {
  try {
    const docs = getDocumentation(connectionId);
    return {
      success: true,
      data: docs
        .filter((doc) => userQuery.toLowerCase().includes(doc.tableName.replace(/_/g, " ")) || userQuery.toLowerCase().includes(doc.tableName))
        .slice(0, 8)
        .map((doc) => ({ table_name: doc.tableName, content: doc.content })),
    };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : "Table lookup failed." };
  }
}

export async function askAiAction(userQuestion: string, connectionId: string) {
  try {
    const answer = await generateSqlAnswer({ question: userQuestion, connectionId });
    return { success: true, answer };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : "AI query generation failed." };
  }
}
