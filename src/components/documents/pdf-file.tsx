import { Card } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { Download, ExternalLink, FileCheck } from "lucide-react";
import type { ReactNode } from "react";

/**
 * The finished PDF. Phone browsers show no PDF inside a page, or only its first page, so they
 * get buttons to open and download it instead.
 */
export function PdfFile({ url, fileName }: { url: string; fileName: string }) {
  const actions = (
    <div className="flex flex-col gap-3 sm:flex-row">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({ className: "min-h-11" })}
      >
        <ExternalLink className="size-4" /> Open PDF
      </a>
      <a
        href={url}
        download={fileName}
        className={buttonVariants({
          variant: "secondary",
          className: "min-h-11",
        })}
      >
        <Download className="size-4" /> Download PDF
      </a>
    </div>
  );

  // False on Android; iPhones claim to support it, so the width decides there.
  if (!navigator.pdfViewerEnabled) return <PdfCard>{actions}</PdfCard>;
  return (
    <>
      <div className="md:hidden">
        <PdfCard>{actions}</PdfCard>
      </div>
      <div className="hidden flex-col gap-4 md:flex">
        {actions}
        <iframe
          title={fileName}
          src={`${url}#toolbar=0`}
          className="h-[calc(100dvh-var(--app-chrome-height))] min-h-96 w-full rounded-3xl border border-separator"
        />
      </div>
    </>
  );
}

function PdfCard({ children }: { children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-5 p-6">
      <div className="flex items-center gap-3">
        <FileCheck className="size-8 shrink-0 text-accent" />
        <p>The PDF is finished and stored.</p>
      </div>
      {children}
    </Card>
  );
}
