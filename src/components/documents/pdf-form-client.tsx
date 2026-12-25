import type { Template } from "@pdfme/common";
import { Form, Viewer } from "@pdfme/ui";
import { type Ref, useEffect, useImperativeHandle, useRef } from "react";

import { onPdfmeReady } from "@/lib/pdfme/ready";
import { pdfmePlugins } from "@/lib/pdfme/plugins";
import { keepEdits, type PdfInputs } from "@/lib/pdfme/variables";

export interface PdfFormHandle {
  /** The inputs including what the user filled in, such as a signature. */
  getInputs: () => PdfInputs | undefined;
}

export interface PdfFormClientProps {
  ref?: Ref<PdfFormHandle>;
  /** A new one is drawn into the same form, which keeps what the user filled in. */
  template: Template;
  /** Automatic values; new ones replace the old, except in fields the user edited. */
  inputs: PdfInputs;
  /** Shows the document without letting the user fill anything in. */
  isReadOnly?: boolean;
  onReady: () => void;
}

/** PDFMe's form or viewer. Load it through `PdfForm`, which keeps PDFMe out of the page's chunk. */
export default function PdfFormClient({
  ref,
  template,
  inputs,
  isReadOnly = false,
  onReady,
}: PdfFormClientProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<Form | Viewer>(null);
  const templateRef = useRef(template);
  const automaticRef = useRef(inputs);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    const domContainer = containerRef.current;
    if (!domContainer) return;
    const form = new (isReadOnly ? Viewer : Form)({
      domContainer,
      plugins: pdfmePlugins,
      template: templateRef.current,
      inputs: automaticRef.current,
    });
    formRef.current = form;
    const stopWaiting = onPdfmeReady(domContainer, () => onReadyRef.current());
    return () => {
      stopWaiting();
      formRef.current = null;
      form.destroy();
    };
  }, [isReadOnly]);

  useEffect(() => {
    if (templateRef.current === template) return;
    templateRef.current = template;
    formRef.current?.updateTemplate(template);
  }, [template]);

  useEffect(() => {
    const form = formRef.current;
    if (!form || automaticRef.current === inputs) return;
    form.setInputs(keepEdits(form.getInputs(), automaticRef.current, inputs));
    automaticRef.current = inputs;
  }, [inputs]);

  useImperativeHandle(
    ref,
    () => ({
      // A copy, because PDFMe changes its own object as the user types.
      getInputs: () => structuredClone(formRef.current?.getInputs()),
    }),
    [],
  );

  return <div ref={containerRef} className="h-full w-full" />;
}
