import { Mastra } from "@mastra/core";
import { InMemoryStore } from "@mastra/core/storage";
import { beforeEach, describe, expect, it } from "vitest";
import type { EvalCase } from "./eval-case";
import { syncDataset } from "./sync-dataset";

const appleCase: EvalCase = {
  name: "apple case",
  input: { message: "bought apples for 10 euro" },
  groundTruth: { amount: 10 },
  scorerIds: ["tool-calls-match"],
};
const bikeCase: EvalCase = {
  name: "bike case",
  input: { message: "bought a bike for 200 euro" },
  groundTruth: { amount: 200 },
  scorerIds: ["judge-rating"],
};
const undefinedCase: EvalCase = {
  name: "undefined case",
  input: { description: undefined },
  groundTruth: { categoryId: undefined },
  scorerIds: ["tool-calls-match"],
};

describe("syncDataset", () => {
  const datasetId = "test-dataset";
  const evalCases = [appleCase, bikeCase];
  let mastra: Mastra;

  async function listDatasetItems() {
    const dataset = await mastra.datasets.get({ id: datasetId });
    const result = await dataset.listItems({ page: 0, perPage: 100 });
    // Paginated call never returns plain array, but its type allows it.
    return Array.isArray(result) ? result : result.items;
  }

  beforeEach(() => {
    mastra = new Mastra({ logger: false, storage: new InMemoryStore() });
  });

  // Happy path

  it("creates dataset with all cases in first run", async () => {
    // Act
    const changes = await syncDataset({
      datasetId,
      evalCases,
      mastra,
    });

    // Assert
    expect(changes).toEqual({
      added: ["apple case", "bike case"],
      updated: [],
      deleted: [],
    });

    const datasetItems = await listDatasetItems();
    expect(datasetItems).toHaveLength(2);
    expect(datasetItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          input: appleCase.input,
          groundTruth: appleCase.groundTruth,
          scorerIds: appleCase.scorerIds,
        }),
        expect.objectContaining({
          input: bikeCase.input,
          scorerIds: bikeCase.scorerIds,
        }),
      ]),
    );
  });

  it("changes nothing in second run", async () => {
    // Arrange
    // Dataset already contains both cases.
    await syncDataset({
      datasetId,
      evalCases,
      mastra,
    });
    const datasetItemsBefore = await listDatasetItems();

    // Act
    const changes = await syncDataset({
      datasetId,
      evalCases,
      mastra,
    });

    // Assert
    expect(changes).toEqual({
      added: [],
      updated: [],
      deleted: [],
    });

    const datasetItems = await listDatasetItems();
    expect(datasetItems).toEqual(datasetItemsBefore);
  });

  it("saves marker for undefined", async () => {
    // Act
    await syncDataset({
      datasetId,
      evalCases: [undefinedCase],
      mastra,
    });

    // Assert
    const datasetItems = await listDatasetItems();
    expect(datasetItems).toEqual([
      expect.objectContaining({
        input: { description: { $undefined: true } },
        groundTruth: { categoryId: { $undefined: true } },
      }),
    ]);
  });

  it("changes nothing in second run when case contains undefined", async () => {
    // Arrange
    // Dataset already contains case.
    await syncDataset({
      datasetId,
      evalCases: [undefinedCase],
      mastra,
    });

    // Act
    const changes = await syncDataset({
      datasetId,
      evalCases: [undefinedCase],
      mastra,
    });

    // Assert
    expect(changes).toEqual({
      added: [],
      updated: [],
      deleted: [],
    });
  });

  it("updates changed case and keeps its ID", async () => {
    // Arrange
    // Dataset already contains both cases.
    await syncDataset({
      datasetId,
      evalCases,
      mastra,
    });
    const datasetItemsBefore = await listDatasetItems();
    const appleItemId = datasetItemsBefore.find(
      (item) => item.metadata?.["name"] === appleCase.name,
    )?.id;

    // Act
    const changes = await syncDataset({
      datasetId,
      evalCases: [{ ...appleCase, groundTruth: { amount: 11 } }, bikeCase],
      mastra,
    });

    // Assert
    expect(changes).toEqual({
      added: [],
      updated: ["apple case"],
      deleted: [],
    });

    const datasetItems = await listDatasetItems();
    expect(datasetItems).toHaveLength(2);
    expect(datasetItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: appleItemId,
          input: appleCase.input,
          groundTruth: { amount: 11 },
          scorerIds: appleCase.scorerIds,
        }),
        expect.objectContaining({
          input: bikeCase.input,
          scorerIds: bikeCase.scorerIds,
        }),
      ]),
    );
  });

  it("deletes case that is no longer in code", async () => {
    // Arrange
    // Dataset already contains both cases.
    await syncDataset({
      datasetId,
      evalCases,
      mastra,
    });

    // Act
    const changes = await syncDataset({
      datasetId,
      evalCases: [bikeCase],
      mastra,
    });

    // Assert
    expect(changes).toEqual({
      added: [],
      updated: [],
      deleted: ["apple case"],
    });

    const datasetItems = await listDatasetItems();
    expect(datasetItems).toEqual([
      expect.objectContaining({ input: bikeCase.input }),
    ]);
  });
});
