import { Alert, Button, Drawer, Kbd, Modal, Tooltip } from "@heroui/react";
import { BLANK_A4_PDF, isBlankPdf } from "@pdfme/common";
import { useSelector } from "@tanstack/react-form";
import { Link, useBlocker, useRouteContext } from "@tanstack/react-router";
import { buttonVariants } from "@heroui/styles";
import { Braces, ChevronLeft, Eye, FileUp, Save } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useEventListener, useMediaQuery } from "usehooks-ts";

import { PdfForm } from "@/components/documents/pdf-form";
import { FormRoot } from "@/components/form/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { RowInput } from "@/lib/appwrite/rows";
import { useAppForm } from "@/lib/form";
import { schemaFormOptions } from "@/lib/form-schema";
import { acceptsVariable } from "@/lib/pdfme/insert";
import {
  documentInputs,
  documentTemplate,
  exampleData,
  unconnectedTables,
} from "@/lib/pdfme/variables";
import {
  templateFormSchema,
  type TemplateFormValues,
} from "@/lib/schemas/template";
import { ariaShortcut, isShortcut, shortcutLabel } from "@/lib/shortcut";

import { TemplateDesigner, type TemplateDesignerHandle } from "./designer";
import { PdfDropzone } from "./pdf-dropzone";
import { hasUnsavedChanges, saveTemplate } from "./save";
import { VariableList } from "./variable-list";

interface TemplateEditorProps {
  title: string;
  /** Read once, so a refetch cannot put form and designer on different versions. */
  defaultValues: TemplateFormValues;
  /** Stores the template. The editor stays open afterwards. */
  onSave: (values: RowInput["document_templates"]) => Promise<unknown>;
}

/** Name and PDFMe layout of a template, for creating and editing. */
export function TemplateEditor({
  title,
  defaultValues,
  onSave,
}: TemplateEditorProps) {
  // PDFMe's designer needs a mouse and about this much width; below, the layout is only shown.
  const canDesign = useMediaQuery("(min-width: 64rem)");
  const hasSidePanel = useMediaQuery("(min-width: 80rem)");
  const designerRef = useRef<TemplateDesignerHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [initialValues] = useState(defaultValues);
  const [saved, setSaved] = useState(initialValues);
  const [selectedType, setSelectedType] = useState<string>();
  const [isBackgroundOpen, setIsBackgroundOpen] = useState(false);
  const [isVariablesOpen, setIsVariablesOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const form = useAppForm(
    schemaFormOptions({
      schema: templateFormSchema,
      defaultValues: initialValues,
      onSubmit: async (_values, formApi) => {
        setSaved(
          await saveTemplate({
            form: formApi,
            commitEdits: async () => designerRef.current?.commitEdits(),
            store: onSave,
          }),
        );
      },
    }),
  );
  const values = useSelector(form.store, (state) => state.values);
  const { template } = values;
  const isChanged = hasUnsavedChanges(values, saved);
  const blocker = useBlocker({
    shouldBlockFn: () => isChanged,
    enableBeforeUnload: () => isChanged,
    withResolver: true,
  });

  useEventListener(
    "keydown",
    (event) => {
      if (!isShortcut(event, "s")) return;
      // The browser would save the page.
      event.preventDefault();
      // PDFMe's own shortcut would put back its template from before the last edit.
      event.stopPropagation();
      if (event.repeat || blocker.status === "blocked") return;
      formRef.current?.requestSubmit();
    },
    undefined,
    // Before the designer sees the key.
    true,
  );

  const variables = (
    <VariableList
      isTextSelected={
        selectedType !== undefined && acceptsVariable({ type: selectedType })
      }
      unconnected={unconnectedTables(template)}
      onInsert={(variable) => {
        designerRef.current?.insert(variable);
        setIsVariablesOpen(false);
      }}
    />
  );

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100dvh-var(--app-chrome-height))] lg:min-h-120">
      <div className="flex items-center gap-2">
        <Link
          to="/app/templates"
          aria-label="Back to templates"
          className={buttonVariants({
            variant: "ghost",
            isIconOnly: true,
            className: "size-11 shrink-0",
          })}
        >
          <ChevronLeft className="size-5" />
        </Link>
        <h1 className="title-page">{title}</h1>
      </div>

      <FormRoot
        ref={formRef}
        form={form}
        className="flex flex-col justify-between gap-3 md:flex-row md:items-end"
      >
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              label="Template name"
              placeholder="e.g. Payment confirmation"
              className="w-full md:max-w-sm"
            />
          )}
        </form.AppField>
        <div className="flex flex-wrap items-center gap-2">
          {canDesign && (
            <>
              {!hasSidePanel && (
                <Button
                  variant="secondary"
                  onPress={() => setIsVariablesOpen(true)}
                >
                  <Braces className="size-4" /> Add a value
                </Button>
              )}
              <Button
                variant="tertiary"
                onPress={() => setIsBackgroundOpen(true)}
              >
                <FileUp className="size-4" /> Background
              </Button>
              <Button variant="tertiary" onPress={() => setIsPreviewOpen(true)}>
                <Eye className="size-4" /> Preview
              </Button>
            </>
          )}
          <Tooltip>
            <form.SubmitButton
              aria-keyshortcuts={ariaShortcut("S")}
              className="max-md:min-h-11 max-md:w-full"
            >
              <Save className="size-4" /> Save template
            </form.SubmitButton>
            <Tooltip.Content className="flex items-center gap-2">
              Save and keep editing
              <Kbd variant="light">{shortcutLabel("S")}</Kbd>
            </Tooltip.Content>
          </Tooltip>
        </div>
      </FormRoot>

      {canDesign ? (
        <div className="flex min-h-0 flex-1 gap-4">
          <form.Field name="template">
            {(field) => (
              <TemplateDesigner
                ref={designerRef}
                // Current value, because the designer starts again after the window was narrow.
                initialTemplate={field.state.value}
                onChange={field.handleChange}
                onSelectionChange={setSelectedType}
              />
            )}
          </form.Field>
          {hasSidePanel && (
            <aside
              aria-label="Values to add"
              className="w-72 shrink-0 overflow-y-auto rounded-3xl border border-separator bg-surface p-4"
            >
              {variables}
            </aside>
          )}
        </div>
      ) : (
        <>
          <Alert>
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Edit the layout on a larger screen</Alert.Title>
              <Alert.Description>
                Moving fields needs a mouse and more space. Here you can rename
                the template, save it, and see how it looks with example data.
              </Alert.Description>
            </Alert.Content>
          </Alert>
          <ExamplePreview template={template} className="h-[75dvh]" />
        </>
      )}

      <Drawer.Backdrop
        isOpen={isVariablesOpen}
        onOpenChange={setIsVariablesOpen}
      >
        <Drawer.Content placement="right">
          <Drawer.Dialog className="max-w-sm">
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Heading className="title-section">Add a value</Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body>{variables}</Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>

      <Modal.Backdrop isOpen={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-4xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Preview with example data</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <ExamplePreview template={template} className="h-[70dvh]" />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <Modal.Backdrop
        isOpen={isBackgroundOpen}
        onOpenChange={setIsBackgroundOpen}
      >
        <Modal.Container>
          <Modal.Dialog className="max-w-lg">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Background</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <p className="text-sm text-muted">
                Your own PDF, such as a letterhead, behind the fields. A list of
                sessions then has to fit on that one page. For long lists, keep
                the blank page.
              </p>
              <PdfDropzone
                onUpload={(dataUrl) => {
                  designerRef.current?.setBackground(dataUrl);
                  setIsBackgroundOpen(false);
                }}
              />
              {!isBlankPdf(template.basePdf) && (
                <Button
                  variant="secondary"
                  onPress={() => {
                    designerRef.current?.setBackground(BLANK_A4_PDF);
                    setIsBackgroundOpen(false);
                  }}
                >
                  Use a blank page instead
                </Button>
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        title="Discard your changes?"
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        isPending={false}
        isOpen={blocker.status === "blocked"}
        onOpenChange={(isOpen) => {
          if (!isOpen) blocker.reset?.();
        }}
        onConfirm={() => blocker.proceed?.()}
      >
        The template has changes that are not saved yet.
      </ConfirmDialog>
    </div>
  );
}

function ExamplePreview({
  template,
  className,
}: {
  template: TemplateFormValues["template"];
  className: string;
}) {
  const tutor = useRouteContext({
    from: "/app",
    select: ({ auth }) => auth.user,
  });
  const example = useMemo(() => {
    const data = exampleData(tutor);
    return {
      template: documentTemplate(template, data),
      inputs: documentInputs(template, data),
    };
  }, [template, tutor]);
  return (
    <PdfForm isReadOnly {...example} className={className} />
  );
}
