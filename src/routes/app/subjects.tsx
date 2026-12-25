import { Button } from "@heroui/react";
import { noop, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Palette, Plus } from "lucide-react";
import { useState } from "react";

import { SubjectCard } from "@/components/subjects/card";
import { SubjectForm } from "@/components/subjects/form";
import { EmptyCard } from "@/components/ui/empty-card";
import { FormDrawer } from "@/components/ui/form-drawer";
import { PageHeader } from "@/components/ui/page-header";
import { PagedList } from "@/components/ui/paged-list";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { subjectMutations } from "@/mutations/subjects";
import { subjectQueries } from "@/queries/subjects";

export const Route = createFileRoute("/app/subjects")({
  loader: ({ context: { auth, queryClient } }) => {
    void queryClient
      .infiniteQuery(subjectQueries.list(createDb(auth)))
      .catch(noop);
  },
  component: SubjectsPage,
});

function SubjectsPage() {
  const db = useDb();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const subjects = useInfiniteQuery(subjectQueries.list(db));
  const { data: count } = useQuery(subjectQueries.count(db));
  const create = useMutation(subjectMutations.create(db));

  return (
    <div className="space-y-8">
      <PageHeader
        icon={BookOpen}
        title="Subjects"
        description="Define your teaching topics and categorise your sessions."
        count={count}
      >
        <Button
          className="max-md:w-full"
          onPress={() => setIsCreateOpen(true)}
        >
          <Plus className="size-4" /> New subject
        </Button>
      </PageHeader>

      <PagedList
        query={subjects}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        empty={
          <EmptyCard icon={Palette} title="No subjects yet">
            <Button variant="secondary" onPress={() => setIsCreateOpen(true)}>
              Add your first subject
            </Button>
          </EmptyCard>
        }
      >
        {(subject) => <SubjectCard subject={subject} />}
      </PagedList>

      <FormDrawer
        title="New subject"
        isOpen={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      >
        <SubjectForm
          submitLabel="Create subject"
          onSubmit={async (values) => {
            await create.mutateAsync(values);
            setIsCreateOpen(false);
          }}
        />
      </FormDrawer>
    </div>
  );
}
