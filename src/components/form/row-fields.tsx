import { Chip } from "@heroui/react";
import type { ReactNode } from "react";

import { ColorBadge, InitialBadge } from "@/components/ui/badges";
import { RowSelect } from "@/components/ui/row-select";
import { useDb } from "@/hooks/use-db";
import { formatDate } from "@/lib/format";
import { sessionQueries } from "@/queries/sessions";
import { studentQueries } from "@/queries/students";
import { subjectQueries } from "@/queries/subjects";
import { templateQueries } from "@/queries/templates";

import { type FieldProps, useBoundField } from "./fields";

/** Binds a single-selection `RowSelect` to a field holding one id, "" when empty. */
function useSingleSelection() {
  const { value, onChange, error } = useBoundField<string>();
  return {
    value: value ? [value] : [],
    onChange: ([id = ""]: string[]) => onChange(id),
    error,
  };
}

function RowOption({
  media,
  title,
  detail,
}: {
  media?: ReactNode;
  title: string;
  detail?: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {media}
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-semibold">{title}</span>
        {detail && <span className="truncate text-xs text-muted">{detail}</span>}
      </div>
    </div>
  );
}

export function FormStudentField(props: FieldProps) {
  const db = useDb();
  return (
    <RowSelect
      {...props}
      {...useSingleSelection()}
      options={studentQueries.list(db)}
      selectedOptions={(id) => studentQueries.detail(db, id)}
      getText={({ name }) => name}
      renderSelected={([{ name }]) => name}
      renderOption={({ name, email }) => (
        <RowOption
          media={<InitialBadge name={name} size="sm" />}
          title={name}
          detail={email ?? "No email"}
        />
      )}
    />
  );
}

export function FormSubjectField(props: FieldProps) {
  const db = useDb();
  return (
    <RowSelect
      {...props}
      {...useSingleSelection()}
      options={subjectQueries.list(db)}
      selectedOptions={(id) => subjectQueries.detail(db, id)}
      getText={({ name }) => name}
      renderSelected={([{ name }]) => name}
      renderOption={({ name, color }) => (
        <RowOption
          media={<ColorBadge name={name} color={color} size="sm" />}
          title={name}
        />
      )}
    />
  );
}

export function FormTemplateField(props: FieldProps) {
  const db = useDb();
  return (
    <RowSelect
      {...props}
      {...useSingleSelection()}
      options={templateQueries.list(db)}
      selectedOptions={(id) => templateQueries.summary(db, id)}
      getText={({ name }) => name}
      renderSelected={([{ name }]) => name}
      renderOption={({ name }) => <RowOption title={name} />}
    />
  );
}

/** Sessions of one student; disabled until a student is chosen. */
export function FormSessionsField({
  studentId,
  ...props
}: FieldProps & { studentId: string }) {
  const db = useDb();
  const { value, onChange, error } = useBoundField<string[]>();
  return (
    <RowSelect
      {...props}
      selectionMode="multiple"
      isDisabled={!studentId}
      placeholder={studentId ? "Select sessions…" : "Select a student first"}
      value={value}
      onChange={onChange}
      error={error}
      options={{
        ...sessionQueries.list(db, { filter: "all", studentId }),
        enabled: !!studentId,
      }}
      selectedOptions={(id) => sessionQueries.detail(db, id)}
      getText={({ date }) => formatDate(date)}
      renderSelected={(sessions) => (
        <span className="flex flex-wrap gap-1">
          {sessions.map(({ $id, date }) => (
            <Chip key={$id} size="sm" variant="soft" color="accent">
              {formatDate(date)}
            </Chip>
          ))}
        </span>
      )}
      renderOption={({ date, duration, subject }) => (
        <RowOption
          title={formatDate(date)}
          detail={[duration && `${duration} min`, subject?.name]
            .filter(Boolean)
            .join(" · ")}
        />
      )}
    />
  );
}
