import { Button, Card, Dropdown } from "@heroui/react";
import type { UseMutationOptions } from "@tanstack/react-query";
import { Link, type LinkProps } from "@tanstack/react-router";
import { Archive, EllipsisVertical, Pencil } from "lucide-react";
import { type ReactNode, useState } from "react";

import { ArchiveDialog } from "./archive-dialog";
import { FormDrawer } from "./form-drawer";

interface RowCardProps {
  media: ReactNode;
  title: string;
  detail: ReactNode;
  /** What the record is, e.g. "student". */
  noun: string;
  /** Page a click on the card opens; without it, a click opens the edit drawer. */
  link?: LinkProps;
  /** Form shown in the edit drawer; it calls `close` once saved. */
  editForm: (close: () => void) => ReactNode;
  archive: UseMutationOptions<void, Error, void>;
  /** What archiving means, shown after the record's name in the confirmation. */
  archiveNote: string;
}

const TITLE = "stretched-link line-clamp-2 wrap-anywhere text-left title-card";

/** Card of a student or subject: a click opens or edits it, a separate button holds the rest. */
export function RowCard({
  media,
  title,
  detail,
  noun,
  link,
  editForm,
  archive,
  archiveNote,
}: RowCardProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);

  return (
    <>
      <Card className="stretched-card flex flex-row items-center gap-3 p-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
          {media}
          <div className="flex min-w-0 flex-col">
            {link ? (
              <Link {...link} className={TITLE}>
                {title}
              </Link>
            ) : (
              <button
                type="button"
                aria-label={`Edit ${title}`}
                aria-haspopup="dialog"
                className={TITLE}
                onClick={() => setIsEditOpen(true)}
              >
                {title}
              </button>
            )}
            <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
              {detail}
            </span>
          </div>
        </div>

        <div className="stretched-actions">
          {link ? (
            <Dropdown>
              <Button
                variant="ghost"
                isIconOnly
                aria-label={`More actions for ${title}`}
              >
                <EllipsisVertical className="size-5" />
              </Button>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu>
                  <Dropdown.Item
                    id="edit"
                    textValue="Edit"
                    onAction={() => setIsEditOpen(true)}
                  >
                    <Pencil className="size-4 text-muted" /> Edit
                  </Dropdown.Item>
                  <Dropdown.Item
                    id="archive"
                    textValue="Archive"
                    variant="danger"
                    onAction={() => setIsArchiveOpen(true)}
                  >
                    <Archive className="size-4" /> Archive
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          ) : (
            <Button
              variant="danger-soft"
              isIconOnly
              aria-label={`Archive ${title}`}
              onPress={() => setIsArchiveOpen(true)}
            >
              <Archive className="size-4" />
            </Button>
          )}
        </div>
      </Card>

      <FormDrawer
        title={`Edit ${noun}`}
        isOpen={isEditOpen}
        onOpenChange={setIsEditOpen}
      >
        {editForm(() => setIsEditOpen(false))}
      </FormDrawer>

      <ArchiveDialog
        noun={noun}
        name={title}
        note={archiveNote}
        archive={archive}
        isOpen={isArchiveOpen}
        onOpenChange={setIsArchiveOpen}
      />
    </>
  );
}
