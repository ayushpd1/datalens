# DataLens AI

DataLens AI is a Next.js application for exploring database structure through interactive schema views, AI-assisted documentation, lineage analysis, data quality insights, and a read-only SQL query runner.

The project currently ships with a strong local demo mode so it can run without provisioning production infrastructure first. Demo mode includes:

- Local mock authentication
- Seeded relational datasets
- AI-assisted schema chat and SQL generation when provider keys are configured
- Interactive query runner backed by an in-memory SQLite execution layer over the demo dataset

## Features

- Schema explorer for tables, columns, row counts, and relationships
- AI-generated schema documentation
- AI chat for answering questions about the connected schema
- Query runner with read-only SQL execution and impact analysis
- Data quality metrics and structural analysis
- Lineage and relationship visualization
- Demo datasets for local development and presentations

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Drizzle ORM
- Better Auth client patterns with local demo session fallback
- Groq, Gemini, and Mixedbread SDK integrations
- Qdrant and Neo4j integration hooks
- shadcn/ui and Radix UI

## Local Demo Mode

This repository is configured to be usable out of the box in local demo mode.

Demo mode behavior:

- Authentication uses a local mock session in `src/components/landing/auth.ts`
- Database metadata and row data come from `src/lib/fakeDb.ts`
- AI features use the demo schema as context and call external LLM providers only if keys are present
- The query runner executes read-only SQL against an in-memory SQLite representation of the demo dataset

Included demo datasets:

- `Startup Demo DB`
- `Retail Ops Demo DB`

## Getting Started

### Prerequisites

- Node.js 24 or newer
- npm

Node 24 is recommended because the local query runner uses the built-in `node:sqlite` runtime.

### Installation

```bash
git clone <your-github-repo-url>
cd data-dictionary-main
npm install
cp .env.example .env.local
```

### Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If port `3000` is already in use, run:

```bash
npx next dev --port 3002
```

## Environment Variables

Use `.env.example` as the starting point. The app can boot in demo mode with placeholder values, but the following are required for full AI and infrastructure-backed flows:

- `GROQ_API_KEY`
- `GEMINI_API_KEY`
- `MIXEDBREAD_API_KEY`
- `QDRANT_URL`
- `QDRANT_API_KEY`
- `NEO4J_URI`
- `NEO4J_USER`
- `NEO4J_PASSWORD`

## Available Scripts

- `npm run dev` starts the development server
- `npm run build` creates a production build
- `npm run start` starts the production server
- `npm run lint` runs ESLint

## Repository Structure

```text
src/
  actions/       Server actions for metadata, AI, quality, and query execution
  app/           App Router pages and route segments
  components/    UI, landing page, and dashboard components
  db/            Database schema definitions and adapters
  lib/           Shared infrastructure, fake DB, AI helpers, and utilities
public/          Static assets
docs/            Supplemental project documentation
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Demo Mode](docs/DEMO_MODE.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)

## Development Notes

- The current top-level experience is optimized for demoability and local development.
- Some infrastructure integrations are optional and can be layered back in when moving from demo mode to production-backed mode.
- Query execution is intentionally read-only in demo mode.

## GitHub Publishing Checklist

- Add your GitHub repository URL to this README
- Review `.env.example` and keep secrets out of version control
- Add screenshots or a short demo GIF to `public/` if you want a stronger landing page
- Configure branch protection and repository secrets before deploying

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This project is released under the MIT License. See [LICENSE](LICENSE).
