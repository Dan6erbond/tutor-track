import { createFileRoute } from "@tanstack/react-router";

import { bucketId } from "@/lib/appwrite/const";
import { createSessionClient } from "@/lib/appwrite/index.server";
import { inlineDisposition, pdfFileName } from "@/lib/file-name";
import { createZodParams } from "@/lib/router";
import { fileParamsSchema } from "@/lib/schemas/file";

/** Serves a stored PDF to its owner: the browser cannot send the session with an iframe or link. */
export const Route = createFileRoute("/api/files/$id")({
  params: createZodParams(fileParamsSchema),
  server: {
    handlers: {
      GET: async ({ params: { id }, request }) => {
        const client = createSessionClient();
        if (!client) return new Response("Unauthorized", { status: 401 });

        const name = new URL(request.url).searchParams.get("name") ?? id;
        try {
          const file = await client.storage.getFileView({
            bucketId,
            fileId: id,
          });
          return new Response(file, {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": inlineDisposition(pdfFileName(name)),
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  },
});
