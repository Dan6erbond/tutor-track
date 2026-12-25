import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import type { AnyRouter } from "@tanstack/react-router";
import type { z } from "zod";

import {
  signInWithEmail,
  signOut,
  signUpWithEmail,
} from "@/lib/appwrite/functions";
import type { signInSchema, signUpSchema } from "@/lib/schemas/auth";

// Drops every cached row of the previous user; the route guards then redirect.
const resetSession = async (queryClient: QueryClient, router: AnyRouter) => {
  queryClient.clear();
  await router.invalidate();
};

export const authMutations = {
  signIn: (queryClient: QueryClient, router: AnyRouter) =>
    mutationOptions({
      mutationFn: (data: z.output<typeof signInSchema>) =>
        signInWithEmail({ data }),
      onSuccess: () => resetSession(queryClient, router),
      meta: { hideErrorToast: true },
    }),

  signUp: (queryClient: QueryClient, router: AnyRouter) =>
    mutationOptions({
      mutationFn: (data: z.output<typeof signUpSchema>) =>
        signUpWithEmail({ data }),
      onSuccess: () => resetSession(queryClient, router),
      meta: { hideErrorToast: true },
    }),

  signOut: (queryClient: QueryClient, router: AnyRouter) =>
    mutationOptions({
      mutationFn: () => signOut(),
      onSuccess: () => resetSession(queryClient, router),
      meta: { failure: "Could not log out" },
    }),
};
