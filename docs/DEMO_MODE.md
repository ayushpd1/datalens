# Demo Mode

## Purpose

Demo mode allows the application to be run and showcased locally without requiring a live production database, authentication provider, vector database, or graph database.

## What Demo Mode Includes

- Local mock session for authentication
- Seeded demo connections
- Generated schema documentation
- AI-assisted responses using the demo schema as context
- Read-only SQL execution over an in-memory SQLite representation of the seeded tables

## Included Demo Databases

### Startup Demo DB

- Larger seeded dataset
- Built for broad schema exploration and dashboard demos
- Includes 1000 rows per table

### Retail Ops Demo DB

- More relational demo for query runner and lineage demos
- Includes foreign keys across operational tables
- Includes 100 rows per table

## Limitations

- Demo auth is not production auth
- Query execution is read-only
- External infrastructure features are optional and may fall back to local behavior
- AI answers are only as good as the schema context and configured provider keys

## When to Use Demo Mode

- Local onboarding
- Product walkthroughs
- UI development
- Feature prototyping
- Repository demos on GitHub
