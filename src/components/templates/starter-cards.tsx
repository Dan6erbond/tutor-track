import { Card } from "@heroui/react";
import { Link } from "@tanstack/react-router";

import { TEMPLATE_STARTERS } from "@/lib/pdfme/starters";
import type { TemplateStarter } from "@/lib/schemas/template-route";

import { TemplateThumbnail } from "./thumbnail";

/** Choice of what a new template starts from. */
export function StarterCards() {
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {Object.entries(TEMPLATE_STARTERS).map(
        ([key, { title, description, template }]) => (
          <li key={key}>
            <Card className="stretched-card flex h-full flex-row items-start gap-4 p-4 md:flex-col md:p-5">
              <div className="w-28 shrink-0 md:w-full">
                <TemplateThumbnail template={template} />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="title-card">
                  <Link
                    to="/app/templates/new"
                    search={{ start: key as TemplateStarter }}
                    className="stretched-link"
                  >
                    {title}
                  </Link>
                </h2>
                <p className="text-sm text-muted">{description}</p>
              </div>
            </Card>
          </li>
        ),
      )}
    </ul>
  );
}
