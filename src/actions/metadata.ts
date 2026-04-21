"use server";

import { revalidatePath } from "next/cache";
import { getDocumentation } from "../lib/fakeDb";

export async function syncTableMetadata(connectionId: string, parsedTables: any[]) {
  try {
    getDocumentation(connectionId);
    revalidatePath(`/dashboard/tables/${connectionId}`);
    return { success: true, syncedTables: parsedTables.length };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
