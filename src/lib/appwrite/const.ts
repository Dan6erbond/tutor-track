export const APPWRITE_SESSION_KEY = "appwrite-session";

export const databaseId = "69d53796001b42b894ba";

export const bucketId = "tutor-track";

export const TABLE_IDS = [
  "students",
  "subjects",
  "tutoring_sessions",
  "documents",
  "document_templates",
] as const;

export type TableId = (typeof TABLE_IDS)[number];
