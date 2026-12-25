import { Button } from "@heroui/react";
import { noop, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { GraduationCap, Plus, UserPlus } from "lucide-react";
import { useState } from "react";

import { StudentCard } from "@/components/students/card";
import { StudentForm } from "@/components/students/form";
import { EmptyCard } from "@/components/ui/empty-card";
import { FormDrawer } from "@/components/ui/form-drawer";
import { PageHeader } from "@/components/ui/page-header";
import { PagedList } from "@/components/ui/paged-list";
import { SearchInput } from "@/components/ui/search-input";
import { useDb } from "@/hooks/use-db";
import { createDb } from "@/lib/appwrite/db";
import { studentSearchSchema } from "@/lib/schemas/student";
import { studentMutations } from "@/mutations/students";
import { studentQueries } from "@/queries/students";

export const Route = createFileRoute("/app/students/")({
  validateSearch: studentSearchSchema,
  search: { middlewares: [stripSearchParams({ search: "" })] },
  loaderDeps: ({ search: { search } }) => ({ search }),
  loader: ({ context: { auth, queryClient }, deps: { search } }) => {
    void queryClient
      .infiniteQuery(studentQueries.list(createDb(auth), search))
      .catch(noop);
  },
  component: StudentsPage,
});

function StudentsPage() {
  const db = useDb();
  const { search } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const students = useInfiniteQuery(studentQueries.list(db, search));
  const { data: count } = useQuery(studentQueries.count(db));
  const create = useMutation(studentMutations.create(db));

  return (
    <div className="space-y-8">
      <PageHeader
        icon={GraduationCap}
        title="Students"
        description="Manage your roster and track student progress."
        count={count}
      >
        <Button
          className="max-md:w-full"
          onPress={() => setIsCreateOpen(true)}
        >
          <Plus className="size-4" /> Register student
        </Button>
      </PageHeader>

      <SearchInput
        label="Search students"
        placeholder="Search by name or email…"
        className="max-w-xl"
        value={search}
        onChange={(value) =>
          navigate({ search: { search: value }, replace: true })
        }
      />

      <PagedList
        query={students}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        empty={
          <EmptyCard
            icon={UserPlus}
            title={search ? `No student matches “${search}”` : "No students yet"}
          >
            <Button variant="secondary" onPress={() => setIsCreateOpen(true)}>
              Register student
            </Button>
          </EmptyCard>
        }
      >
        {(student) => <StudentCard student={student} />}
      </PagedList>

      <FormDrawer
        title="Register student"
        isOpen={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      >
        <StudentForm
          submitLabel="Register student"
          onSubmit={async (values) => {
            await create.mutateAsync(values);
            setIsCreateOpen(false);
          }}
        />
      </FormDrawer>
    </div>
  );
}
