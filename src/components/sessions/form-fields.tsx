import { withFieldGroup } from "@/lib/form";
import {
  defaultSessionValues,
  type SessionFormValues,
} from "@/lib/schemas/session";

/** Fields shared by logging a session and editing one. */
export const SessionFieldGroup = withFieldGroup({
  defaultValues: defaultSessionValues() as SessionFormValues,
  render: ({ group }) => (
    <div className="@container flex flex-col gap-5">
      <div className="grid gap-5 @md:grid-cols-2">
        <group.AppField name="student">
          {(field) => <field.StudentField label="Student" />}
        </group.AppField>
        <group.AppField name="subject">
          {(field) => <field.SubjectField label="Subject" />}
        </group.AppField>
        <group.AppField name="date">
          {(field) => <field.DateTimeField label="Date and time" />}
        </group.AppField>
        <group.AppField name="duration">
          {(field) => (
            <field.NumberField
              label="Duration (minutes)"
              minValue={0}
              step={5}
            />
          )}
        </group.AppField>
      </div>
      <group.AppField name="notes">
        {(field) => (
          <field.TextAreaField
            label="Notes"
            placeholder="Topics, homework, progress…"
          />
        )}
      </group.AppField>
    </div>
  ),
});

/** Field paths of the group in a form that has the session fields at its top level. */
export const sessionFields = {
  student: "student",
  subject: "subject",
  date: "date",
  duration: "duration",
  notes: "notes",
} as const;
