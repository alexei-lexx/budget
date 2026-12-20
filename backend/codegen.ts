import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  overwrite: true,
  schema: "src/graphql/schema.graphql",
  generates: {
    "src/graphql/__generated__/resolvers-types.ts": {
      plugins: ["typescript", "typescript-resolvers"],
      config: {
        // Provides GraphQL context type with auth, repositories, and services
        contextType: "../context#GraphQLContext",
        // Inputs distinguish null (client wants to clear/overwrite field) from undefined (field not set, leave unchanged)
        // This PATCH semantics difference is essential; TypeScript must type both so code that crashes on null is caught
        inputMaybeValue: "T | null | undefined",
        // Outputs only use undefined. GraphQL doesn't distinguish null vs omitted on responses
        // Server controls what's sent, so null distinction is unnecessary
        maybeValue: "T | undefined",
        // Generates unmapped enums as string unions
        enumsAsTypes: true,
        // Map GraphQL types to model types for field resolvers and computed fields
        mappers: {
          Account: "Account",
          // Transaction account and category are computed by field resolvers via DataLoaders, exclude from parent type
          Transaction: "Omit<Transaction, 'account' | 'category'>",
          // TransactionConnection totalCount is computed by a field resolver.
          // The parent carries the query filters for that resolver.
          TransactionConnection:
            "../resolvers/transaction-connection-parent#TransactionConnectionParent",
        },
      },
    },
  },
};

export default config;
