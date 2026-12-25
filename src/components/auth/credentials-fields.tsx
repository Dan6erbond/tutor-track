import { withFieldGroup } from "@/lib/form";

/** Email and password, shared by signing in and signing up. */
export const CredentialsFieldGroup = withFieldGroup({
  defaultValues: { email: "", password: "" },
  props: { passwordAutoComplete: "current-password" },
  render: ({ group, passwordAutoComplete }) => (
    <>
      <group.AppField name="email">
        {(field) => (
          <field.TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="tutor@example.com"
          />
        )}
      </group.AppField>
      <group.AppField name="password">
        {(field) => (
          <field.TextField
            label="Password"
            type="password"
            autoComplete={passwordAutoComplete}
          />
        )}
      </group.AppField>
    </>
  ),
});

export const credentialsFields = {
  email: "email",
  password: "password",
} as const;
