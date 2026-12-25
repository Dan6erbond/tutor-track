import type { Template } from "@pdfme/common";
import { Designer } from "@pdfme/ui";
import { type Ref, useEffect, useImperativeHandle, useRef } from "react";

import { insertVariable } from "@/lib/pdfme/insert";
import { onPdfmeReady } from "@/lib/pdfme/ready";
import { pdfmePlugins } from "@/lib/pdfme/plugins";

export interface TemplateDesignerHandle {
  setBackground: (basePdf: Template["basePdf"]) => void;
  /** Adds the variable to the selected text, or as a new field on the current page. */
  insert: (variable: string) => void;
  /** Takes over what is still being typed. Resolves once `onChange` has reported it. */
  commitEdits: () => Promise<void>;
}

export interface TemplateDesignerProps {
  ref?: Ref<TemplateDesignerHandle>;
  /** Read once: the designer owns the template afterwards and reports changes. */
  initialTemplate: Template;
  onChange: (template: Template) => void;
  /** The type of the selected field, when exactly one is selected. */
  onSelectionChange: (type: string | undefined) => void;
  onReady: () => void;
}

// PDFMe reports a change in its side panel 100 ms after the last input, then validates and draws it.
const REPORT_DELAY = 250;

/**
 * Takes the focus from a field for a moment, because PDFMe reads texts on the page and some
 * fields of its side panel only then. A text on the page stops being edited, but stays selected.
 */
function blurActiveField() {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return;
  if (active.isContentEditable) active.blur();
  else if (active.matches("input, textarea")) {
    active.blur();
    // At once, so that no key pressed meanwhile is lost or deletes the selected field.
    active.focus({ preventScroll: true });
  }
}

/** PDFMe's designer. Load it through `TemplateDesigner`, which keeps PDFMe out of the page's chunk. */
export default function TemplateDesignerClient({
  ref,
  ...props
}: TemplateDesignerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const designerRef = useRef<Designer>(null);
  const initialRef = useRef(props);

  useEffect(() => {
    const domContainer = containerRef.current;
    if (!domContainer) return;
    const { initialTemplate, onChange, onSelectionChange, onReady } =
      initialRef.current;
    const designer = new Designer({
      domContainer,
      plugins: pdfmePlugins,
      template: initialTemplate,
    });
    designer.onChangeTemplate(onChange);
    designer.onChangeSelection(({ schemas }) =>
      onSelectionChange(
        schemas.length === 1 ? schemas[0].schema.type : undefined,
      ),
    );
    designerRef.current = designer;
    const stopWaiting = onPdfmeReady(domContainer, onReady);
    return () => {
      stopWaiting();
      designerRef.current = null;
      designer.destroy();
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      setBackground: (basePdf) => {
        const designer = designerRef.current;
        if (!designer) return;
        // Reports the change through `onChangeTemplate` as well.
        designer.updateTemplate({ ...designer.getTemplate(), basePdf });
      },
      insert: (variable) => {
        const designer = designerRef.current;
        if (!designer) return;
        const page = designer.getPageCursor();
        const selected = designer.getSelectedSchemas();
        const { template, field } = insertVariable(
          designer.getTemplate(),
          variable,
          {
            page,
            selected:
              selected.length === 1 ? selected[0].schema.name : undefined,
          },
        );
        designer.updateTemplate(template, { page });
        // The designer drops the selection with the old template and needs a moment to load the new one.
        setTimeout(() => {
          if (designerRef.current === designer)
            designer.selectSchemas({ name: field });
        }, 100);
      },
      commitEdits: async () => {
        blurActiveField();
        await new Promise((resolve) => setTimeout(resolve, REPORT_DELAY));
      },
    }),
    [],
  );

  return <div ref={containerRef} className="h-full w-full" />;
}
