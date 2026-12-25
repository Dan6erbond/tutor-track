import { Button } from "@heroui/react";
import type { AnyFormApi } from "@tanstack/react-form";
import { useSelector } from "@tanstack/react-form";
import type { ComponentProps, ComponentType, ReactNode } from "react";

import { useFormContext } from "@/lib/form-context";

interface FormRootProps extends Omit<ComponentProps<"form">, "onSubmit"> {
  form: Pick<AnyFormApi, "handleSubmit" | "state"> & {
    AppForm: ComponentType<{ children?: ReactNode }>;
  };
}

const focusFirstInvalidField = (form: HTMLFormElement) =>
  form
    .querySelector<HTMLElement>(
      // A select marks its wrapper, every other field the input itself.
      '[aria-invalid="true"], [data-invalid="true"] button[aria-haspopup="listbox"]',
    )
    ?.focus();

/** The `<form>` element of a `useAppForm` form, with its submit wiring and context. */
export function FormRoot({ form, children, ...props }: FormRootProps) {
  return (
    <form
      // Submitted before hydration, a GET form would put a password in the URL.
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        // A second press of Enter must not store the same thing twice.
        if (form.state.isSubmitting) return;
        const element = event.currentTarget;
        form
          .handleSubmit()
          .then(() => {
            // After React has marked the invalid fields.
            if (!form.state.isValid)
              setTimeout(() => focusFirstInvalidField(element));
          })
          // Failed mutations already show a toast; this keeps the rejection from going unhandled.
          .catch(console.error);
      }}
      {...props}
    >
      <form.AppForm>{children}</form.AppForm>
    </form>
  );
}

/** Pending while the form's `onSubmit` runs, so callers should return the mutation's promise. */
export function FormSubmitButton(
  props: Omit<ComponentProps<typeof Button>, "type" | "isPending">,
) {
  const form = useFormContext();
  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);
  // Stays enabled when invalid: pressing it leads to the first field to correct.
  return <Button {...props} type="submit" isPending={isSubmitting} />;
}
