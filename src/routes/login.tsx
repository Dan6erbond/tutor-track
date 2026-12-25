import { Alert, Tabs } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";

import {
  CredentialsFieldGroup,
  credentialsFields,
} from "@/components/auth/credentials-fields";
import { FormRoot } from "@/components/form/form";
import { useAppForm } from "@/lib/form";
import { schemaFormOptions } from "@/lib/form-schema";
import { signInSchema, signUpSchema } from "@/lib/schemas/auth";
import { authMutations } from "@/mutations/auth";

export const Route = createFileRoute("/login")({
  beforeLoad: ({ context: { auth } }) => {
    if (auth) throw redirect({ to: "/app" });
  },
  component: LoginPage,
});

function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <header className="text-center">
          <h1 className="title-page">TutorTrack</h1>
          <p className="text-muted">Manage your tutoring workflow</p>
        </header>

        <Tabs variant="secondary">
          <Tabs.ListContainer>
            <Tabs.List aria-label="Sign in or sign up">
              <Tabs.Tab id="login">
                Sign in
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="signup">
                Sign up
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
          {/* Both stay mounted, so switching keeps what was typed. */}
          <Tabs.Panel
            id="login"
            shouldForceMount
            className="pt-6 data-inert:hidden"
          >
            <SignInForm />
          </Tabs.Panel>
          <Tabs.Panel
            id="signup"
            shouldForceMount
            className="pt-6 data-inert:hidden"
          >
            <SignUpForm />
          </Tabs.Panel>
        </Tabs>
      </div>
    </div>
  );
}

function SignInForm() {
  const signIn = useMutation(
    authMutations.signIn(useQueryClient(), useRouter()),
  );
  const form = useAppForm(
    schemaFormOptions({
      schema: signInSchema,
      defaultValues: { email: "", password: "" },
      onSubmit: (values) => signIn.mutateAsync(values),
    }),
  );
  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <AuthError error={signIn.error} />
      <CredentialsFieldGroup
        form={form}
        fields={credentialsFields}
        passwordAutoComplete="current-password"
      />
      <form.SubmitButton fullWidth>Sign in</form.SubmitButton>
    </FormRoot>
  );
}

function SignUpForm() {
  const signUp = useMutation(
    authMutations.signUp(useQueryClient(), useRouter()),
  );
  const form = useAppForm(
    schemaFormOptions({
      schema: signUpSchema,
      defaultValues: { name: "", email: "", password: "" },
      onSubmit: (values) => signUp.mutateAsync(values),
    }),
  );
  return (
    <FormRoot form={form} className="flex flex-col gap-5">
      <AuthError error={signUp.error} />
      <form.AppField name="name">
        {(field) => <field.TextField label="Full name" autoComplete="name" />}
      </form.AppField>
      <CredentialsFieldGroup
        form={form}
        fields={credentialsFields}
        passwordAutoComplete="new-password"
      />
      <form.SubmitButton fullWidth>Create account</form.SubmitButton>
    </FormRoot>
  );
}

function AuthError({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>That did not work</Alert.Title>
        <Alert.Description>{error.message}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
