import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, setCookie } from "@tanstack/react-start/server";
import { AppwriteException, ID, type Models } from "node-appwrite";

import { signInSchema, signUpSchema } from "@/lib/schemas/auth";

import { APPWRITE_SESSION_KEY } from "./const";
import { createAdminClient, createSessionClient } from "./index.server";

const setSessionCookie = ({ secret, expire }: Models.Session) =>
  setCookie(APPWRITE_SESSION_KEY, secret, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: import.meta.env.PROD,
    expires: new Date(expire),
  });

/** The signed-in user with their session secret, or null when signed out. */
export const getAuth = createServerFn().handler(async () => {
  const client = createSessionClient();
  if (!client) return null;

  try {
    const { $id, name, email } = await client.account.get();
    return { session: client.session, user: { $id, name, email } };
  } catch (error) {
    // Only an invalid session means signed out; an outage must surface as an error.
    if (error instanceof AppwriteException && error.code === 401) return null;
    throw error;
  }
});

export type Auth = NonNullable<Awaited<ReturnType<typeof getAuth>>>;

export const signUpWithEmail = createServerFn({ method: "POST" })
  .validator(signUpSchema)
  .handler(async ({ data: { email, password, name } }) => {
    const { account } = createAdminClient();

    await account.create({ userId: ID.unique(), email, password, name });
    setSessionCookie(
      await account.createEmailPasswordSession({ email, password }),
    );
  });

export const signInWithEmail = createServerFn({ method: "POST" })
  .validator(signInSchema)
  .handler(async ({ data }) => {
    const { account } = createAdminClient();
    setSessionCookie(await account.createEmailPasswordSession(data));
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  const client = createSessionClient();
  try {
    await client?.account.deleteSession({ sessionId: "current" });
  } catch (error) {
    // An expired session is already gone.
    if (!(error instanceof AppwriteException && error.code === 401))
      throw error;
  }
  // Last, so a failed attempt can be repeated and no session stays valid unnoticed.
  deleteCookie(APPWRITE_SESSION_KEY, { path: "/" });
});
