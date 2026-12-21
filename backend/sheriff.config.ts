import { SheriffConfig, sameTag } from "@sheriff-arch/sheriff-core";

export const config: SheriffConfig = {
  enableBarrelLess: true,
  modules: {
    src: {
      dev: "type:entry-point",
      lambdas: "type:entry-point",
      scripts: "type:entry-point",

      dependencies: "type:composition",

      "graphql/resolvers": "type:inbound-adapter",
      "job-router": "type:inbound-adapter",
      auth: "type:inbound-adapter",
      graphql: "type:inbound-adapter",
      mcp: "type:inbound-adapter",
      webhooks: "type:inbound-adapter",

      providers: "type:outbound-adapter",
      repositories: "type:outbound-adapter",

      langchain: "type:agent-adapter",
      "agent-dtos": "type:presenter",

      "ports/agents": "type:agent-port",
      "ports/crosscut": "type:crosscut-port",
      "ports/jobs": "type:job-port",
      "ports/providers": "type:outbound-port",
      "ports/repositories": "type:outbound-port",
      "ports/services": "type:inbound-port",
      services: "type:service",

      models: "type:domain",

      types: "type:shared",
      utils: "type:shared",

      "migration-runner": "type:tool",
      migrations: "type:tool",
    },
  },
  depRules: {
    "type:*": [sameTag, "type:shared"], // Each module can import modules with the same tag.

    "type:entry-point": ["type:composition", "type:tool"],

    "type:composition": [
      "type:agent-adapter",
      "type:agent-port",
      "type:crosscut-port",
      "type:inbound-adapter",
      "type:inbound-port",
      "type:outbound-adapter",
      "type:outbound-port",
      "type:service",
    ],

    "type:inbound-adapter": [
      "type:agent-port",
      "type:crosscut-port",
      "type:domain",
      "type:inbound-port",
      "type:job-port",
      "type:presenter",
    ],

    "type:outbound-adapter": [
      "type:crosscut-port",
      "type:domain",
      "type:job-port",
      "type:outbound-port",
    ],

    // TODO: add a comment explaining this type of adapter.
    "type:agent-adapter": [
      "type:agent-port",
      "type:crosscut-port",
      "type:domain",
      "type:inbound-port",
      "type:presenter",
      "type:service",
    ],

    "type:presenter": ["type:domain"],

    "type:service": [
      "type:agent-port",
      "type:crosscut-port",
      "type:domain",
      "type:inbound-port",
      "type:outbound-port",
    ],

    "type:inbound-port": [
      "type:agent-port", // TODO:Service port imports agent types.
      "type:domain",
      "type:outbound-port", // TODO:Service port imports repository port.
    ],

    "type:outbound-port": ["type:domain", "type:job-port"],
  },
};
