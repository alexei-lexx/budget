import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  overwrite: true,
  schema: "src/schema.graphql", // Local schema file copied from backend
  documents: "src/graphql/**/*.ts", // GraphQL operations
  generates: {
    // The "typescript" and "typescript-operations" plugins both declare input and enum types.
    // In one file, this gives duplicate names.
    // Thus, schema types go to their own file.
    // Operation types import them with importSchemaTypesFrom.
    "src/__generated__/graphql-types.ts": {
      plugins: ["typescript"],
      config: {
        maybeValue: "T | null | undefined",
        enumsAsTypes: true,
      },
    },
    "src/__generated__/vue-apollo.ts": {
      plugins: [
        { add: { content: 'export * from "./graphql-types";' } },
        "typescript-operations",
        "typescript-vue-apollo",
      ],
      config: {
        maybeValue: "T | null | undefined",
        vueCompositionApiImportFrom: "vue",
        apolloClientInstanceImport: "@/apollo#apolloClient",
        importSchemaTypesFrom: "src/__generated__/graphql-types.ts",
        // Match Apollo Client, which adds __typename to all non-root selections
        nonOptionalTypename: true,
        skipTypeNameForRoot: true,
      },
    },
  },
};

export default config;
