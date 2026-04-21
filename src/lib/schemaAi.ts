import { GoogleGenerativeAI } from "@google/generative-ai";
import Groq from "groq-sdk";
import { Mixedbread } from "@mixedbread/sdk";

import { getColumns, getDocumentation, getMetadata, getRelations } from "./fakeDb";

export type SchemaAiHistoryMessage = {
  role?: string;
  content?: string;
};

type Citation = {
  marker: number;
  entity: string;
  images: string[];
  pks: string[];
  fks: { column: string; references: string | null }[];
};

type RankedDoc = {
  tableName: string;
  content: string;
  score: number;
};

const MIXEDBREAD_MODEL = "mixedbread-ai/mxbai-embed-large-v1";
const GROQ_MODEL = "llama-3.3-70b-versatile";
const GEMINI_MODEL = "gemini-2.5-flash";

function hasUsableKey(value?: string) {
  return Boolean(value && !value.startsWith("your_"));
}

function getGroqClient() {
  if (!hasUsableKey(process.env.GROQ_API_KEY)) return null;
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

function getGeminiModel() {
  if (!hasUsableKey(process.env.GEMINI_API_KEY)) return null;
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  return genAI.getGenerativeModel({ model: GEMINI_MODEL });
}

function getMixedbreadClient() {
  if (!hasUsableKey(process.env.MIXEDBREAD_API_KEY)) return null;
  return new Mixedbread({ apiKey: process.env.MIXEDBREAD_API_KEY! });
}

function dotProduct(a: number[], b: number[]) {
  const length = Math.min(a.length, b.length);
  let total = 0;
  for (let index = 0; index < length; index += 1) {
    total += a[index] * b[index];
  }
  return total;
}

function tokenize(text: string) {
  return (text.toLowerCase().match(/[a-z0-9_]+/g) ?? []).filter((token) => token.length > 1);
}

function scoreByKeywords(query: string, connectionId: string) {
  const queryTokens = new Set(tokenize(query));
  const relations = getRelations(connectionId);

  return getDocumentation(connectionId).map((doc) => {
    const docText = `${doc.tableName} ${doc.content}`.toLowerCase();
    let score = 0;

    queryTokens.forEach((token) => {
      if (doc.tableName === token || doc.tableName.replace(/_/g, " ") === token) score += 8;
      if (docText.includes(token)) score += 2;
    });

    relations.forEach((relation) => {
      if (relation.source_table === doc.tableName) {
        if (queryTokens.has(String(relation.target_table ?? "").toLowerCase())) score += 3;
        if (queryTokens.has(relation.source_column.toLowerCase())) score += 2;
      }
      if (relation.target_table === doc.tableName) {
        if (queryTokens.has(relation.source_table.toLowerCase())) score += 3;
        if (queryTokens.has(String(relation.target_column ?? "").toLowerCase())) score += 2;
      }
    });

    return { ...doc, score };
  });
}

async function rankRelevantDocs(query: string, connectionId: string, limit = 5): Promise<RankedDoc[]> {
  const docs = getDocumentation(connectionId);
  if (docs.length === 0) return [];

  const mxbai = getMixedbreadClient();
  if (mxbai) {
    try {
      const payloads = [
        query,
        ...docs.map((doc) => `Table: ${doc.tableName}\n${doc.content}`),
      ];

      const response = await mxbai.embeddings.create({
        model: MIXEDBREAD_MODEL,
        input: payloads,
        normalized: true,
      });

      const [queryEmbedding, ...docEmbeddings] = response.data.map((item) => item.embedding as number[]);
      return docs
        .map((doc, index) => ({
          ...doc,
          score: dotProduct(queryEmbedding, docEmbeddings[index] ?? []),
        }))
        .sort((left, right) => right.score - left.score)
        .slice(0, limit);
    } catch (error) {
      console.warn("[schemaAi] Mixedbread ranking failed, using keyword fallback.", error);
    }
  }

  return scoreByKeywords(query, connectionId)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

function buildCitations(connectionId: string, tableNames: string[]): Citation[] {
  const relations = getRelations(connectionId);

  return tableNames.map((tableName, index) => {
    const columns = getColumns(tableName, connectionId);
    return {
      marker: index + 1,
      entity: tableName,
      images: [],
      pks: columns.filter((column) => column.is_primary_key).map((column) => column.column_name),
      fks: relations
        .filter((relation) => relation.source_table === tableName)
        .map((relation) => ({
          column: relation.source_column,
          references: relation.target_table && relation.target_column
            ? `${relation.target_table}.${relation.target_column}`
            : null,
        })),
    };
  });
}

function normalizeHistory(history: SchemaAiHistoryMessage[]) {
  return history
    .filter((message) => typeof message?.content === "string" && message.content.trim().length > 0)
    .slice(-8)
    .map((message) => ({
      role: message.role === "model" || message.role === "assistant" ? "assistant" : "user",
      content: message.content!.trim(),
    }));
}

function buildSchemaContext(query: string, connectionId: string, rankedDocs: RankedDoc[]) {
  const metadata = getMetadata(connectionId);
  const relations = getRelations(connectionId);
  const selectedTableNames = rankedDocs.map((doc) => doc.tableName);
  const selectedSet = new Set(selectedTableNames);

  const relatedRelations = relations
    .filter(
      (relation) =>
        selectedSet.has(relation.source_table) ||
        selectedSet.has(String(relation.target_table ?? "")),
    )
    .slice(0, 16);

  const tableSummary = metadata.counts
    .map((count) => `- \`${count.table_name}\`: ${count.row_count} rows`)
    .join("\n");

  const docsSection = rankedDocs
    .map(
      (doc, index) =>
        `[${index + 1}] Table \`${doc.tableName}\`\n${doc.content}`,
    )
    .join("\n\n---\n\n");

  const relationSection =
    relatedRelations.length > 0
      ? relatedRelations
          .map(
            (relation) =>
              `- \`${relation.source_table}.${relation.source_column}\` -> \`${relation.target_table}.${relation.target_column}\``,
          )
          .join("\n")
      : "- No foreign-key relationships matched the selected tables.";

  return [
    `User question: ${query}`,
    "",
    "Available tables:",
    tableSummary,
    "",
    "Relevant schema documentation:",
    docsSection,
    "",
    "Relevant relationships:",
    relationSection,
  ].join("\n");
}

function appendSourceList(answer: string, citations: Citation[]) {
  if (citations.length === 0) return answer;

  const referencedMarkers = new Set(
    [...answer.matchAll(/\[(\d+)\]/g)].map((match) => Number.parseInt(match[1], 10)),
  );

  if (citations.every((citation) => referencedMarkers.has(citation.marker))) {
    return answer;
  }

  const sourceList = citations
    .map((citation) => `[${citation.marker}] \`${citation.entity}\``)
    .join("\n");

  return `${answer}\n\nSources:\n${sourceList}`;
}

async function generateWithGroq({
  prompt,
  history,
  system,
}: {
  prompt: string;
  history: SchemaAiHistoryMessage[];
  system: string;
}) {
  const groq = getGroqClient();
  if (!groq) return null;

  const completion = await groq.chat.completions.create({
    model: GROQ_MODEL,
    temperature: 0.2,
    max_tokens: 1400,
    messages: [
      { role: "system", content: system },
      ...normalizeHistory(history),
      { role: "user", content: prompt },
    ] as Array<{ role: "system" | "assistant" | "user"; content: string }>,
  });

  return completion.choices[0]?.message?.content?.trim() ?? null;
}

async function generateWithGemini({
  prompt,
  history,
  system,
}: {
  prompt: string;
  history: SchemaAiHistoryMessage[];
  system: string;
}) {
  const model = getGeminiModel();
  if (!model) return null;

  const historyText = normalizeHistory(history)
    .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
    .join("\n");

  const result = await model.generateContent(
    `${system}\n\nConversation history:\n${historyText || "No prior history."}\n\n${prompt}`,
  );

  return result.response.text().trim();
}

export async function generateSchemaChatReply({
  query,
  connectionId,
  history = [],
}: {
  query: string;
  connectionId: string;
  history?: SchemaAiHistoryMessage[];
}) {
  const rankedDocs = await rankRelevantDocs(query, connectionId, 5);
  if (rankedDocs.length === 0) {
    throw new Error("No schema documentation is available for this connection.");
  }

  const citations = buildCitations(
    connectionId,
    rankedDocs.map((doc) => doc.tableName),
  );

  const prompt = buildSchemaContext(query, connectionId, rankedDocs);
  const system = [
    "You are a database intelligence assistant.",
    "Answer only from the provided schema context.",
    "If the schema does not support a claim, say that directly.",
    "Use concise Markdown.",
    "When you mention a relevant table, cite it inline with its marker like [1].",
    "If helpful, include a short SQL example in a fenced code block.",
  ].join(" ");

  const answer =
    (await generateWithGroq({ prompt, history, system })) ??
    (await generateWithGemini({ prompt, history, system }));

  if (!answer) {
    throw new Error(
      "No AI provider is configured. Add `GROQ_API_KEY` or `GEMINI_API_KEY` to `.env.local`.",
    );
  }

  return {
    answer: appendSourceList(answer, citations),
    citations,
    tableNames: rankedDocs.map((doc) => doc.tableName),
  };
}

export async function generateSqlAnswer({
  question,
  connectionId,
}: {
  question: string;
  connectionId: string;
}) {
  const rankedDocs = await rankRelevantDocs(question, connectionId, 6);
  if (rankedDocs.length === 0) {
    throw new Error("No schema documentation is available for this connection.");
  }

  const prompt = [
    buildSchemaContext(question, connectionId, rankedDocs),
    "",
    "Task:",
    "Write a PostgreSQL query that answers the user question using only the available schema.",
    "Return a fenced ```sql code block.",
    "Add LIMIT 100 to SELECT queries unless the user asked for a different limit or an aggregate result.",
    "If the question is ambiguous, make the safest reasonable assumption and state it in one short sentence after the SQL.",
  ].join("\n");

  const system = [
    "You are a senior PostgreSQL engineer.",
    "Use only the provided schema context.",
    "Prefer explicit joins on foreign keys when relevant.",
    "Do not invent columns or tables.",
  ].join(" ");

  const answer =
    (await generateWithGroq({ prompt, history: [], system })) ??
    (await generateWithGemini({ prompt, history: [], system }));

  if (!answer) {
    throw new Error(
      "No AI provider is configured. Add `GROQ_API_KEY` or `GEMINI_API_KEY` to `.env.local`.",
    );
  }

  return answer;
}
