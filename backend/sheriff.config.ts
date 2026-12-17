import { SheriffConfig, anyTag, sameTag } from "@sheriff-arch/sheriff-core";

/**
 * Minimal configuration for Sheriff
 * Assigns the 'noTag' tag to all modules and
 * allows all modules to depend on each other.
 */

export const config: SheriffConfig = {
  enableBarrelLess: true,
  modules: {
    src: {
      dev: "type:entry-point",
      lambdas: "type:entry-point",
      scripts: "type:entry-point",

      dependencies: "type:composition",

      "graphql/resolvers": "type:inbound-adapter",
      auth: "type:inbound-adapter",
      graphql: "type:inbound-adapter",
      mcp: "type:inbound-adapter",

      providers: "type:outbound-adapter",
      repositories: "type:outbound-adapter",

      langchain: "type:agent-adapter",
      "agent-dtos": "type:presenter",

      ports: "type:port",
      services: "type:service",

      models: "type:domain",

      types: "type:shared",
      utils: "type:shared",

      "migration-runner": "type:tooling",
      migrations: "type:tooling",
    },
  },
  depRules: {
    "type:*": sameTag, // Each module can import modules with the same tag.

    "type:entry-point": [
      "type:composition",
      "type:inbound-adapter",
      "type:port",
      "type:service",
      "type:shared",
      "type:tooling",
    ],

    "type:composition": anyTag,

    "type:inbound-adapter": [
      "type:domain",
      "type:port",
      "type:presenter",
      "type:service",
      "type:shared",
    ],

    "type:outbound-adapter": ["type:domain", "type:port", "type:shared"],

    // TODO: add a comment explaining this type of adapter.
    "type:agent-adapter": [
      "type:domain",
      "type:port",
      "type:presenter",
      "type:service",
      "type:shared",
    ],

    "type:presenter": ["type:domain", "type:shared"],

    "type:service": ["type:domain", "type:port", "type:shared"],
    "type:port": ["type:domain", "type:shared"],
    "type:domain": ["type:shared"],

    "type:tooling": ["type:shared"],
  },
};
