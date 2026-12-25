import { Button, toast } from "@heroui/react";
import { FileUp } from "lucide-react";
import { DropZone, FileTrigger, Text } from "react-aria-components";

const PDF = "application/pdf";

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** Calls `onUpload` with the chosen PDF as a data URL. */
export function PdfDropzone({
  onUpload,
}: {
  onUpload: (dataUrl: string) => void;
}) {
  const upload = async (file: File | undefined) => {
    if (file?.type !== PDF) {
      toast.danger("Please choose a PDF file");
      return;
    }
    try {
      onUpload(await readAsDataUrl(file));
    } catch {
      toast.danger("The file could not be read");
    }
  };

  return (
    <DropZone
      getDropOperation={(types) => (types.has(PDF) ? "copy" : "cancel")}
      onDrop={async ({ items }) => {
        const item = items.find((entry) => entry.kind === "file");
        await upload(await item?.getFile());
      }}
      className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-border p-8 text-center transition-colors data-drop-target:border-accent data-drop-target:bg-accent-soft"
    >
      <FileUp className="size-8 text-accent" />
      <Text slot="label" className="text-sm font-semibold">
        Drop a PDF here to use it as the background
      </Text>
      <FileTrigger
        acceptedFileTypes={[PDF]}
        onSelect={(files) => files?.[0] && upload(files[0])}
      >
        <Button variant="secondary">Choose a file</Button>
      </FileTrigger>
    </DropZone>
  );
}
