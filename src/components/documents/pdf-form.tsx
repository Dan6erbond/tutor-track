import { cn, Spinner } from "@heroui/react";
import { lazy, Suspense, useState } from "react";

import type { PdfFormClientProps } from "./pdf-form-client";

const PdfFormClient = lazy(() => import("./pdf-form-client"));

export type { PdfFormHandle } from "./pdf-form-client";

/** The document on screen: to fill in and sign, or only to look at. */
export function PdfForm({
  className,
  ...props
}: Omit<PdfFormClientProps, "onReady"> & { className?: string }) {
  const [isReady, setIsReady] = useState(false);
  return (
    <div
      className={cn(
        "relative isolate w-full overflow-hidden rounded-3xl border border-separator",
        className,
      )}
    >
      <Suspense>
        <PdfFormClient {...props} onReady={() => setIsReady(true)} />
      </Suspense>
      {!isReady && <PdfLoading text="Loading the document…" />}
    </div>
  );
}

/** Covers PDFMe until its pages are drawn. */
export function PdfLoading({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-surface text-sm text-muted"
    >
      <Spinner color="accent" />
      {text}
    </div>
  );
}
