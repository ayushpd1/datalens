# Architecture

## Overview

DataLens AI is a Next.js App Router application organized around a dashboard workflow for schema discovery, AI documentation, quality analysis, lineage, and SQL exploration.

## Main Layers

### UI Layer

- `src/app`
- `src/components`

Responsibilities:

- Route composition
- Dashboard views
- Landing page
- Client-side state and interactions

### Action Layer

- `src/actions`

Responsibilities:

- Querying metadata
- Running demo SQL
- Coordinating AI prompts
- Calculating quality metrics
- Returning serializable results to the UI

### Domain and Infrastructure Layer

- `src/lib`
- `src/db`

Responsibilities:

- Demo database generation
- Shared AI prompt construction
- Optional infrastructure clients for Neo4j, Qdrant, and external providers
- Schema and utility helpers

## Demo Execution Path

In local demo mode:

1. A user connects to a seeded demo data source.
2. Metadata is served from `src/lib/fakeDb.ts`.
3. Chat and SQL features build prompts from schema documentation and relation maps.
4. The query runner executes read-only SQL against an in-memory SQLite projection of the seeded dataset.

## Important Files

- `src/lib/fakeDb.ts`
  Core demo dataset generation, metadata access, and query execution
- `src/lib/schemaAi.ts`
  Shared AI context building for schema chat and SQL generation
- `src/actions/chat.ts`
  AI-assisted schema chat action
- `src/actions/rag.ts`
  AI-assisted SQL generation and documentation helpers
- `src/actions/db.ts`
  Connection, metadata, and query runner actions

## Integration Boundaries

The application is structured so demo mode can work without full production infrastructure, while the interfaces for external systems remain available:

- Groq and Gemini for inference
- Mixedbread for embeddings
- Qdrant for vector search
- Neo4j for graph enrichment

## Recommended Next Steps for Production Hardening

- Replace demo auth with full production authentication
- Move seeded demo state behind explicit environment flags
- Add automated tests for action-layer behavior
- Add CI checks for linting and type safety
- Restore a stable production CSS/tooling pipeline if the environment changes
