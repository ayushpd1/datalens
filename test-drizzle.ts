import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { db } from './src/db/index';
import { connections } from './src/db/schema';
import { eq, and } from 'drizzle-orm';

async function test() {
  try {
    const res = await db.select({ id: connections.id })
      .from(connections)
      .where(and(eq(connections.userId, 'guest'), eq(connections.tableUri, 'postgres://ayushprasad@localhost:5432/startup_db')))
      .limit(1);
    console.log("SUCCESS:", res);
  } catch (err: any) {
    console.error("ERROR CAUGHT:");
    console.error(err);
  }
  process.exit(0);
}

test();
