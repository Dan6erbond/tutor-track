import { z } from "zod";

import { requiredText } from "./common";

export const signInSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

// Appwrite rejects passwords shorter than 8 characters.
export const signUpSchema = signInSchema.extend({
  name: requiredText("Enter your name"),
  password: z.string().min(8, "Use at least 8 characters"),
});
