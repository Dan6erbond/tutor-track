import { getCookie } from "@tanstack/react-start/server";
import { Account, Client, Storage } from "node-appwrite";

import { env } from "@/lib/env";

import { APPWRITE_SESSION_KEY } from "./const";

const createBaseClient = () =>
  new Client()
    .setEndpoint(env.VITE_APPWRITE_ENDPOINT)
    .setProject(env.VITE_APPWRITE_PROJECT_ID);

/** Services acting as the user behind the session cookie; null when there is no cookie. */
export function createSessionClient() {
  const session = getCookie(APPWRITE_SESSION_KEY);
  if (!session) return null;

  const client = createBaseClient().setSession(session);
  return {
    session,
    account: new Account(client),
    storage: new Storage(client),
  };
}

/** Services acting with the API key: they bypass row security, so check access first. */
export function createAdminClient() {
  const client = createBaseClient().setKey(env.APPWRITE_API_KEY);
  return { account: new Account(client) };
}
