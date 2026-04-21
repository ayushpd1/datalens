import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

// Support both standard PostgreSQL and Neon HTTP (via postgres.js connection anyway)
const connectionString = process.env.DATABASE_URL || 'postgres://ayushprasad@localhost:5432/datalens_db';
const sql = postgres(connectionString);

export const db = drizzle(sql, { schema });