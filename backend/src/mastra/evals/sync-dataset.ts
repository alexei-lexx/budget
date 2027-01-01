import { isDeepStrictEqual } from "node:util";
import type { Mastra } from "@mastra/core";
import { resolveMastra } from "../../dependencies/mastra";
import { createTransactionCases } from "./create-transaction-cases";
import type { EvalCase } from "./eval-case";
import { replaceUndefined } from "./undefined-marker";

// Copies the eval cases to a Mastra dataset.
// Deletes cases from the dataset that are no longer in the code.
export async function syncDataset({
  datasetId,
  evalCases,
  mastra,
}: {
  datasetId: string;
  evalCases: EvalCase[];
  mastra: Mastra;
}) {
  const { datasets } = await mastra.datasets.list({
    filters: { datasetIds: [datasetId] },
  });
  const dataset =
    datasets.length > 0
      ? await mastra.datasets.get({ id: datasetId })
      : await mastra.datasets.create({ id: datasetId, name: datasetId });

  const result = await dataset.listItems({ page: 0, perPage: 1000 });
  // A paginated call never returns a plain array, but its type allows it.
  const currentItems = Array.isArray(result) ? result : result.items;

  const payloads = evalCases.map(({ name, input, groundTruth, scorerIds }) => ({
    input: replaceUndefined(input),
    groundTruth: replaceUndefined(groundTruth),
    scorerIds,
    metadata: { name },
  }));

  const added: string[] = [];
  const updated: string[] = [];

  for (const payload of payloads) {
    const { name } = payload.metadata;

    const currentItem = currentItems.find((item) => getName(item) === name);

    if (!currentItem) {
      await dataset.addItem(payload);
      added.push(name);
    } else {
      const isItemChanged = !isDeepStrictEqual(payload, {
        input: currentItem.input,
        groundTruth: currentItem.groundTruth,
        scorerIds: currentItem.scorerIds,
        metadata: currentItem.metadata,
      });

      if (isItemChanged) {
        await dataset.updateItem({ itemId: currentItem.id, ...payload });
        updated.push(name);
      }
    }
  }

  const obsoleteItems = currentItems.filter(
    (item) => !evalCases.some(({ name }) => name === getName(item)),
  );

  for (const { id: itemId } of obsoleteItems) {
    await dataset.deleteItem({ itemId });
  }

  return { added, updated, deleted: obsoleteItems.map(getName) };
}

function getName(item: { metadata?: Record<string, unknown> | null }) {
  return String(item.metadata?.["name"]);
}

if (import.meta.main) {
  const mastra = resolveMastra();

  const changes = await syncDataset({
    datasetId: "create-transaction",
    evalCases: createTransactionCases,
    mastra,
  });

  for (const [change, names] of Object.entries(changes)) {
    console.log(`${change}: ${names.length}`);
    names.forEach((name) => console.log(`  - ${name}`));
  }
}
