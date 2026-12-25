import { Alert } from "@heroui/react";
import { useRouteContext } from "@tanstack/react-router";
import { Plus, Table2 } from "lucide-react";
import { useMemo } from "react";

import {
  documentVariables,
  exampleData,
  TABLE_VARIABLES,
  VARIABLE_GROUPS,
} from "@/lib/pdfme/variables";

interface VariableListProps {
  onInsert: (name: string) => void;
  /** A text is selected, so a value is added to it instead of the page. */
  isTextSelected: boolean;
  /** Tables that no variable fills. */
  unconnected: string[];
}

/** Everything a template can show, by a plain name and an example. A tap puts it into the template. */
export function VariableList({
  onInsert,
  isTextSelected,
  unconnected,
}: VariableListProps) {
  const tutor = useRouteContext({
    from: "/app",
    select: ({ auth }) => auth.user,
  });
  const examples = useMemo(
    () => documentVariables(exampleData(tutor)),
    [tutor],
  );

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted">
        {isTextSelected
          ? "Choose a value to add it to the selected text."
          : "Choose a value to add it to the page. To put it into a sentence, select the text first."}{" "}
        It is filled in automatically in every document.
      </p>
      {unconnected.length > 0 && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>A table shows only its sample rows</Alert.Title>
            <Alert.Description>
              The table “{unconnected.join("”, “")}” is not connected to your
              sessions. Delete it and add a list from here.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {VARIABLE_GROUPS.map(({ label, variables }) => (
        <section key={label} className="flex flex-col gap-1">
          <h3 className="title-card">{label}</h3>
          <ul className="flex flex-col">
            {variables.map(({ name, label }) => {
              const isTable = name in TABLE_VARIABLES;
              const Icon = isTable ? Table2 : Plus;
              return (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => onInsert(name)}
                    className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-surface-hover active:bg-surface-hover"
                  >
                    <Icon className="size-4 shrink-0 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm">{label}</span>
                      <span className="block truncate text-xs text-muted">
                        {isTable
                          ? TABLE_VARIABLES[name].columns
                              .map(({ head }) => head)
                              .join(", ")
                          : examples[name]}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
