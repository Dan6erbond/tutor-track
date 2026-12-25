import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  clientPrefix: "VITE_",
  client: {
    VITE_APPWRITE_ENDPOINT: z.url(),
    VITE_APPWRITE_PROJECT_ID: z.string().min(1),
  },
  server: {
    APPWRITE_API_KEY: z.string().min(1),
  },
  // Vite exposes only VITE_ variables on import.meta.env; server secrets come from process.env.
  runtimeEnv: {
    ...import.meta.env,
    ...(typeof process === "undefined" ? {} : process.env),
  },
  emptyStringAsUndefined: true,
});
