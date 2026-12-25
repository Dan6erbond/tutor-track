import { lazy, Suspense, useState } from "react";

import { PdfLoading } from "@/components/documents/pdf-form";

import type { TemplateDesignerProps } from "./designer-client";

const TemplateDesignerClient = lazy(() => import("./designer-client"));

export type { TemplateDesignerHandle } from "./designer-client";

export function TemplateDesigner(props: Omit<TemplateDesignerProps, "onReady">) {
  const [isReady, setIsReady] = useState(false);
  return (
    <div className="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden rounded-3xl border border-separator">
      <Suspense>
        <TemplateDesignerClient {...props} onReady={() => setIsReady(true)} />
      </Suspense>
      {!isReady && <PdfLoading text="Loading the editor…" />}
    </div>
  );
}
