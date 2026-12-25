import { Button, Card } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  retainSearchParams,
  stripSearchParams,
} from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

import { SessionDetailsForm } from "@/components/sessions/details-form";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { createZodParams, loadOrNotFound } from "@/lib/router";
import {
  sessionDetailSearchSchema,
  sessionParamsSchema,
} from "@/lib/schemas/session";
import { SESSION_STATUS, sessionStatus } from "@/lib/session-status";
import { sessionMutations } from "@/mutations/sessions";
import { sessionQueries } from "@/queries/sessions";

export const Route = createFileRoute("/app/sessions/$sessionId")({
  params: createZodParams(sessionParamsSchema),
  validateSearch: sessionDetailSearchSchema,
  search: {
    middlewares: [
      stripSearchParams({ display: "list", filter: "upcoming" }),
      // Taken from the sessions page by every link to a session, and back again on the way back.
      retainSearchParams(["display", "filter", "view", "date"]),
    ],
  },
  loader: async ({ context: { auth, queryClient }, params: { sessionId } }) => {
    await loadOrNotFound(
      queryClient.query(sessionQueries.detail(createDb(auth), sessionId)),
    );
  },
  component: SessionDetailPage,
});

function SessionDetailPage() {
  const db = useDb();
  const { sessionId } = Route.useParams();
  const { data: session } = useSuspenseQuery(
    sessionQueries.detail(db, sessionId),
  );
  const setStatus = useMutation(sessionMutations.setStatus(db, sessionId));
  const status = sessionStatus(session);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/app/sessions"
          aria-label="Back to sessions"
          className={buttonVariants({ variant: "ghost", isIconOnly: true })}
        >
          <ChevronLeft className="size-5" />
        </Link>
        <h1 className="title-page">Session details</h1>
      </div>

      <Card className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:p-6 sm:items-center">
        <div>
          <h2 className="title-section">{SESSION_STATUS[status].label}</h2>
          <p className="text-sm text-muted">
            {SESSION_STATUS[status].description}
          </p>
        </div>
        {/* Completing is the usual next step, so it comes first on a phone. */}
        <div className="flex flex-col-reverse gap-2 *:max-sm:w-full sm:flex-row sm:flex-wrap">
          <Button
            variant={status === "cancelled" ? "secondary" : "danger-soft"}
            isDisabled={setStatus.isPending}
            onPress={() =>
              setStatus.mutate(
                status === "cancelled" ? "scheduled" : "cancelled",
              )
            }
          >
            {status === "cancelled" ? "Reactivate session" : "Cancel session"}
          </Button>
          <Button
            variant="secondary"
            isDisabled={setStatus.isPending}
            onPress={() =>
              setStatus.mutate(
                status === "completed" ? "scheduled" : "completed",
              )
            }
          >
            {status === "completed" ? "Mark incomplete" : "Mark completed"}
          </Button>
        </div>
      </Card>

      {/* A new form per session: navigating between two must not keep the first one's input. */}
      <SessionDetailsForm key={session.$id} session={session} />
    </div>
  );
}
