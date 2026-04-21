"use server";

export async function buildGraphForInference(connectionId: string) {
  if (!connectionId) return { success: false, error: "Connection ID required." };
  try {
    return { success: true, message: `Mock inference graph prepared for ${connectionId}.` };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
