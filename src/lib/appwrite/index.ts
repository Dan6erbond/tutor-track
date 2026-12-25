import { Client, Storage, TablesDB } from "appwrite";

import { env } from "@/lib/env";

/** Appwrite services acting as the signed-in user, so row security applies. */
export function createClient(session: string) {
  const client = new Client()
    .setEndpoint(env.VITE_APPWRITE_ENDPOINT)
    .setProject(env.VITE_APPWRITE_PROJECT_ID)
    .setSession(session);

  return { tables: new TablesDB(client), storage: new Storage(client) };
}
