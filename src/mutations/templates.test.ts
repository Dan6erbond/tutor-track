import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { AppwriteException } from "appwrite";
import { expect, it, vi } from "vitest";

import type { Db } from "@/lib/appwrite/db";
import type { RowId } from "@/lib/schemas/common";

import { templateMutations } from "./templates";

const id = "template1" as RowId<"document_templates">;
const data = { name: "Receipt", template: "{}" };

function createEditor(isStored: boolean) {
  const db = {
    create: vi.fn().mockResolvedValue(id),
    update: vi.fn().mockResolvedValue(undefined),
  };
  const target = { id, isStored };
  const save = () =>
    new MutationObserver(
      new QueryClient(),
      templateMutations.save(db as unknown as Db, target),
    ).mutate(data);
  return { db, save };
}

it("creates a new template once and updates it afterwards", async () => {
  const { db, save } = createEditor(false);
  await save();
  expect(db.update).not.toHaveBeenCalled();
  await save();
  await save();
  expect(db.create).toHaveBeenCalledExactlyOnceWith(
    "document_templates",
    data,
    id,
  );
  expect(db.update).toHaveBeenCalledTimes(2);
  expect(db.update).toHaveBeenLastCalledWith("document_templates", id, data);
});

it("only updates a template that exists", async () => {
  const { db, save } = createEditor(true);
  await save();
  expect(db.create).not.toHaveBeenCalled();
  expect(db.update).toHaveBeenCalledOnce();
});

it("tries again under the same id, also when the lost attempt had arrived", async () => {
  const { db, save } = createEditor(false);
  db.create.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await expect(save()).rejects.toThrow("Failed to fetch");
  expect(db.update).not.toHaveBeenCalled();

  db.create.mockRejectedValueOnce(new AppwriteException("exists", 409));
  await save();
  expect(db.create).toHaveBeenLastCalledWith("document_templates", data, id);
  expect(db.update).toHaveBeenCalledOnce();
});
