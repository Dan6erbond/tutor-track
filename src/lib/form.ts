import { createFormHook } from "@tanstack/react-form";

import {
  FormColorField,
  FormDateTimeField,
  FormNumberField,
  FormTextAreaField,
  FormTextField,
} from "@/components/form/fields";
import { FormSubmitButton } from "@/components/form/form";
import {
  FormSessionsField,
  FormStudentField,
  FormSubjectField,
  FormTemplateField,
} from "@/components/form/row-fields";
import { fieldContext, formContext } from "@/lib/form-context";

export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField: FormTextField,
    TextAreaField: FormTextAreaField,
    NumberField: FormNumberField,
    DateTimeField: FormDateTimeField,
    ColorField: FormColorField,
    StudentField: FormStudentField,
    SubjectField: FormSubjectField,
    TemplateField: FormTemplateField,
    SessionsField: FormSessionsField,
  },
  formComponents: { SubmitButton: FormSubmitButton },
});
