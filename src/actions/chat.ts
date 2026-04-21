"use server";

import { getDocumentation, getEmbeddingStatus, markEmbedded } from "../lib/fakeDb";
import { generateSchemaChatReply, type SchemaAiHistoryMessage } from "../lib/schemaAi";

export async function checkEmbeddingStatus(connectionId: string) {
  return getEmbeddingStatus(connectionId);
}

export async function embedDocumentationData(connectionId: string) {
  if (!connectionId) return { success: false, error: "Connection ID required." };
  markEmbedded(connectionId);
  const docs = getDocumentation(connectionId);
  return { success: true, message: `Prepared AI schema context for ${docs.length} tables.` };
}

export async function chatWithSchema(
  query: string,
  connectionId: string,
  history: SchemaAiHistoryMessage[] = [],
) {
  try {
    const result = await generateSchemaChatReply({ query, connectionId, history });
    return { success: true, answer: result.answer, citations: result.citations };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : "AI chat failed." };
  }
}
