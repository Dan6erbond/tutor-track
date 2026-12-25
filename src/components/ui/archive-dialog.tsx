import { type UseMutationOptions, useMutation } from "@tanstack/react-query";

import { ConfirmDialog } from "./confirm-dialog";

interface ArchiveDialogProps {
  /** What the record is, e.g. "student". */
  noun: string;
  name: string;
  /** What archiving means, shown after the name. */
  note: string;
  archive: UseMutationOptions<void, Error, void>;
  onArchived?: () => void;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Asks before archiving a record, and closes once it is archived. */
export function ArchiveDialog({
  noun,
  name,
  note,
  archive: archiveOptions,
  onArchived,
  isOpen,
  onOpenChange,
}: ArchiveDialogProps) {
  const archive = useMutation(archiveOptions);
  return (
    <ConfirmDialog
      title={`Archive ${noun}`}
      confirmLabel="Archive"
      isPending={archive.isPending}
      onConfirm={() =>
        archive.mutate(undefined, {
          onSuccess: () => {
            onOpenChange(false);
            onArchived?.();
          },
        })
      }
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <strong>{name}</strong> {note}
    </ConfirmDialog>
  );
}
