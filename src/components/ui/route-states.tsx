import { Button, Spinner } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router";
import { CircleAlert, SearchX } from "lucide-react";

import { EmptyCard } from "./empty-card";

export function RoutePending() {
  return (
    <div className="flex justify-center py-32">
      <Spinner color="accent" size="lg" />
    </div>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <EmptyCard
      icon={CircleAlert}
      title="Something went wrong"
      description={
        error instanceof Error ? error.message : "An unknown error occurred."
      }
    >
      <Button
        variant="secondary"
        onPress={async () => {
          await router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </EmptyCard>
  );
}

export function NotFound() {
  return (
    <EmptyCard
      icon={SearchX}
      title="Page not found"
      description="It may have been deleted, or the link is wrong."
    >
      <Link to="/app" className={buttonVariants({ variant: "secondary" })}>
        Go to the dashboard
      </Link>
    </EmptyCard>
  );
}
