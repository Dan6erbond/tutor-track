import { Button, Drawer } from "@heroui/react";
import type { ReactNode } from "react";

interface FormDrawerProps {
  title: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** Rendered only while open, so a form inside starts fresh every time. */
  children: ReactNode;
}

export function FormDrawer({
  title,
  isOpen,
  onOpenChange,
  children,
}: FormDrawerProps) {
  return (
    <Drawer.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Drawer.Content placement="right">
        <Drawer.Dialog className="max-w-md">
          <Drawer.CloseTrigger />
          <Drawer.Header>
            <Drawer.Heading className="title-section">
              {title}
            </Drawer.Heading>
          </Drawer.Header>
          <Drawer.Body className="py-6">{children}</Drawer.Body>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}

/** Submit button and cancel button at the end of a form in a drawer or modal. */
export function FormActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 pt-2">
      {children}
      <Button slot="close" variant="ghost" fullWidth>
        Cancel
      </Button>
    </div>
  );
}
