import { BLANK_A4_PDF, checkTemplate, type Template } from "@pdfme/common";
import { z } from "zod";

import { requiredText } from "./common";

const pdfmeTemplateSchema = z.custom<Template>((value) => {
  try {
    checkTemplate(value);
    return true;
  } catch {
    return false;
  }
}, "This is not a valid PDFMe template");

/** PDFMe Designer template ⇄ the JSON text in the template column. */
export const pdfmeTemplateCodec = z.codec(pdfmeTemplateSchema, z.string(), {
  decode: (template) => JSON.stringify(template),
  encode: (json, ctx) => {
    try {
      return JSON.parse(json) as Template;
    } catch {
      ctx.issues.push({
        code: "invalid_format",
        format: "json",
        input: json,
        message: "The stored template is not valid JSON",
      });
      return z.NEVER;
    }
  },
});

export const templateFormSchema = z.object({
  name: requiredText("Enter a name"),
  template: pdfmeTemplateCodec,
});

export type TemplateFormValues = z.input<typeof templateFormSchema>;

export const defaultTemplateValues: TemplateFormValues = {
  name: "",
  template: { schemas: [[]], basePdf: BLANK_A4_PDF },
};
